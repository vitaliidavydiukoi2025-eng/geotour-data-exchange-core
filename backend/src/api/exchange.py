"""GeoTour Data Exchange API (Section 6 Data Contract):
- POST /api/v1/tours/search (Haversine + Data Governance Consent Guard + Fallback City)
- GET  /api/v1/tours/{tour_id} (Public tour card without restricted meeting point)
- POST /api/v1/tours (RBAC: guide only)
- POST /api/v1/bookings (Create confirmed booking)
- GET  /api/v1/bookings/{booking_id}/details (RBAC: owner tourist reveals exact address & guide phone)
- POST /api/v1/consent/grant & POST /api/v1/consent/revoke
- GET  /api/v1/admin/audit-logs (RBAC: governance_admin / admin only)
"""

import secrets
import time
from datetime import datetime, timezone
from typing import Any, Optional

import jwt
from fastapi import APIRouter, Depends, HTTPException, Query, Request, status
from fastapi.responses import JSONResponse
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from src.api.auth import get_current_user
from src.db.session import get_db
from src.models.db_models import (
    AuditLog,
    Booking,
    BookingStatus,
    ConsentType,
    Tour,
    User,
    UserConsent,
    UserRole,
)
from src.services.auth_service import anonymize_ip, decode_access_token
from src.services.geo_service import calculate_haversine_distance

router = APIRouter(prefix="/api/v1", tags=["Data Exchange"])
optional_bearer = HTTPBearer(auto_error=False)

PRIVACY_NOTICE_TEXT = (
    "Точну адресу точки зустрічі та контакт гіда буде надано після підтвердження бронювання"
)


# ---------------------------------------------------------------------------
# Pydantic Schemas (API Data Contract)
# ---------------------------------------------------------------------------


class UserLocationPayload(BaseModel):
    latitude: float = Field(..., ge=-90.0, le=90.0)
    longitude: float = Field(..., ge=-180.0, le=180.0)


class ConsentPayload(BaseModel):
    is_granted: bool = False
    consent_token: Optional[str] = None
    policy_version: str = "v1.0"


class SearchFiltersPayload(BaseModel):
    category: Optional[str] = None
    max_price: Optional[float] = Field(default=None, ge=0.0)
    language: Optional[str] = None
    min_rating: Optional[float] = Field(default=None, ge=0.0, le=5.0)


class TourSearchRequest(BaseModel):
    user_location: Optional[UserLocationPayload] = None
    radius_km: float = Field(default=10.0, gt=0.0, le=500.0)
    consent: ConsentPayload = Field(default_factory=ConsentPayload)
    fallback_city: Optional[str] = None
    filters: Optional[SearchFiltersPayload] = None


class PublicTourItem(BaseModel):
    id: str
    title: str
    description: str
    category: str
    language: str
    city: str
    duration_hours: float
    max_group_size: int
    price: float
    currency: str
    rating: float
    reviews_count: int
    image_url: Optional[str] = None
    approx_area_name: str
    approx_lat: float
    approx_lon: float
    distance_km: Optional[float] = None
    guide_name: Optional[str] = None
    privacy_notice: str = PRIVACY_NOTICE_TEXT


class TourSearchMeta(BaseModel):
    total_found: int
    applied_radius_km: Optional[float] = None
    fallback_city: Optional[str] = None
    query_execution_time_ms: int
    nearby_in_25km: Optional[int] = None


class TourSearchResponse(BaseModel):
    meta: TourSearchMeta
    tours: list[PublicTourItem]


class CreateTourRequest(BaseModel):
    title: str = Field(..., min_length=3, max_length=255)
    description: str = Field(..., min_length=5)
    category: str = Field(default="historical", max_length=64)
    language: str = Field(default="uk", max_length=16)
    city: str = Field(default="Львів", max_length=120)
    duration_hours: float = Field(default=2.0, gt=0.0, le=72.0)
    max_group_size: int = Field(default=12, ge=1, le=100)
    price: float = Field(..., ge=0.0)
    currency: str = Field(default="UAH", max_length=8)
    image_url: Optional[str] = Field(default=None, max_length=500)
    approx_area_name: str = Field(..., min_length=2, max_length=255)
    approx_lat: float = Field(..., ge=-90.0, le=90.0)
    approx_lon: float = Field(..., ge=-180.0, le=180.0)
    exact_address: str = Field(..., min_length=3, max_length=255)
    exact_lat: float = Field(..., ge=-90.0, le=90.0)
    exact_lon: float = Field(..., ge=-180.0, le=180.0)
    instructions: Optional[str] = None


class CreateBookingRequest(BaseModel):
    tour_id: str
    participants_count: int = Field(default=1, ge=1, le=20)


class BookingCreatedResponse(BaseModel):
    id: str
    tour_id: str
    tourist_id: str
    status: str
    participants_count: int
    created_at: datetime


class BookingRestrictedDetailsResponse(BaseModel):
    booking_id: str
    tour_id: str
    tour_title: str
    status: str
    participants_count: int
    exact_address: str
    exact_lat: float
    exact_lon: float
    guide_name: str
    guide_phone: Optional[str] = None
    instructions: Optional[str] = None


class ConsentGrantRequest(BaseModel):
    policy_version: str = "v1.0"
    consent_type: str = "GEOLOCATION"


class ConsentRevokeRequest(BaseModel):
    consent_token: Optional[str] = None


class ConsentTokenResponse(BaseModel):
    consent_token: str
    consent_type: str
    policy_version: str
    is_granted: bool
    granted_at: Optional[datetime] = None
    revoked_at: Optional[datetime] = None


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------


async def _get_optional_user(
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(optional_bearer),
    db: AsyncSession = Depends(get_db),
) -> Optional[User]:
    if not credentials or credentials.scheme.lower() != "bearer":
        return None
    try:
        payload = decode_access_token(credentials.credentials)
        user_id = str(payload["sub"])
    except (jwt.PyJWTError, KeyError, ValueError):
        return None
    res = await db.execute(select(User).where(User.id == user_id))
    return res.scalar_one_or_none()


async def _write_audit(
    db: AsyncSession,
    event_type: str,
    request: Request,
    user_id: Optional[str] = None,
    status_label: str = "SUCCESS",
    details: Optional[dict[str, Any]] = None,
) -> None:
    client_ip = request.client.host if request.client else None
    db.add(
        AuditLog(
            event_type=event_type,
            user_id=user_id,
            action_details=details or {},
            ip_anonymized=anonymize_ip(client_ip),
            status=status_label,
        )
    )


def _tour_to_public(
    tour: Tour,
    guide_name: Optional[str] = None,
    distance_km: Optional[float] = None,
) -> PublicTourItem:
    return PublicTourItem(
        id=tour.id,
        title=tour.title,
        description=tour.description or "",
        category=tour.category,
        language=tour.language,
        city=tour.city,
        duration_hours=float(tour.duration_hours),
        max_group_size=tour.max_group_size,
        price=float(tour.price),
        currency=tour.currency,
        rating=float(tour.rating),
        reviews_count=tour.reviews_count,
        image_url=tour.image_url,
        approx_area_name=tour.approx_area_name,
        approx_lat=float(tour.approx_lat),
        approx_lon=float(tour.approx_lon),
        distance_km=distance_km,
        guide_name=guide_name,
        privacy_notice=PRIVACY_NOTICE_TEXT,
    )


# ---------------------------------------------------------------------------
# 1. Search Tours (Geo Haversine + Consent Guard + Fallback City)
# ---------------------------------------------------------------------------


@router.post(
    "/tours/search",
    response_model=TourSearchResponse,
    summary="Search tours by GPS radius (with Data Governance consent guard) or fallback city",
)
async def search_tours(
    payload: TourSearchRequest,
    request: Request,
    db: AsyncSession = Depends(get_db),
    current_user: Optional[User] = Depends(_get_optional_user),
):
    started = time.perf_counter()
    user_id = current_user.id if current_user else None

    # Data Governance Guard: if user_location is provided, explicit active consent is mandatory
    if payload.user_location is not None:
        token_valid = False
        if payload.consent.is_granted and payload.consent.consent_token:
            consent_q = await db.execute(
                select(UserConsent).where(
                    UserConsent.consent_token == payload.consent.consent_token,
                    UserConsent.is_granted.is_(True),
                    UserConsent.revoked_at.is_(None),
                )
            )
            token_valid = consent_q.scalar_one_or_none() is not None

        if not payload.consent.is_granted or not token_valid:
            await _write_audit(
                db,
                event_type="CONSENT_DENIED",
                request=request,
                user_id=user_id,
                status_label="BLOCKED",
                details={
                    "reason": "CONSENT_REQUIRED",
                    "radius_km": payload.radius_km,
                },
            )
            await db.commit()
            return JSONResponse(
                status_code=status.HTTP_403_FORBIDDEN,
                content={
                    "error_code": "CONSENT_REQUIRED",
                    "message": (
                        "Обробка персональних геоданих неможлива без активної згоди "
                        "користувача (Data Governance Policy)"
                    ),
                    "timestamp": datetime.now(timezone.utc).isoformat(),
                },
            )

    # Fetch active tours + guide names
    query = select(Tour, User.full_name).join(User, Tour.guide_id == User.id).where(
        Tour.is_active.is_(True)
    )
    rows = (await db.execute(query)).all()

    filters = payload.filters
    matched: list[PublicTourItem] = []
    nearby_in_25km = 0

    for tour, guide_name in rows:
        if filters:
            if filters.category and tour.category.lower() != filters.category.lower():
                continue
            if filters.max_price is not None and float(tour.price) > filters.max_price:
                continue
            if filters.language and tour.language.lower() != filters.language.lower():
                continue
            if filters.min_rating is not None and float(tour.rating) < filters.min_rating:
                continue

        if payload.user_location is not None:
            dist = calculate_haversine_distance(
                payload.user_location.latitude,
                payload.user_location.longitude,
                float(tour.approx_lat),
                float(tour.approx_lon),
            )
            if dist <= 25.0:
                nearby_in_25km += 1
            if dist <= payload.radius_km:
                matched.append(_tour_to_public(tour, guide_name=guide_name, distance_km=dist))
        else:
            if payload.fallback_city:
                city_needle = payload.fallback_city.strip().lower()
                if city_needle and city_needle not in tour.city.lower():
                    continue
            matched.append(_tour_to_public(tour, guide_name=guide_name, distance_km=None))

    if payload.user_location is not None:
        matched.sort(key=lambda item: item.distance_km if item.distance_km is not None else 999999.0)

    elapsed_ms = max(1, int((time.perf_counter() - started) * 1000))

    # Audit log NEVER stores raw GPS coordinates!
    await _write_audit(
        db,
        event_type="GEO_TOUR_QUERY" if payload.user_location else "CITY_TOUR_QUERY",
        request=request,
        user_id=user_id,
        status_label="SUCCESS",
        details={
            "mode": "gps" if payload.user_location else "fallback_city",
            "radius_km": payload.radius_km if payload.user_location else None,
            "fallback_city": payload.fallback_city,
            "total_found": len(matched),
        },
    )
    await db.commit()

    return TourSearchResponse(
        meta=TourSearchMeta(
            total_found=len(matched),
            applied_radius_km=payload.radius_km if payload.user_location else None,
            fallback_city=payload.fallback_city,
            query_execution_time_ms=elapsed_ms,
            nearby_in_25km=nearby_in_25km if payload.user_location else None,
        ),
        tours=matched,
    )


# ---------------------------------------------------------------------------
# 2. Public Tour Details (never reveals exact meeting address or guide phone)
# ---------------------------------------------------------------------------


@router.get(
    "/tours/{tour_id}",
    response_model=PublicTourItem,
    summary="Get public tour card (without restricted meeting point)",
)
async def get_tour_public(
    tour_id: str,
    db: AsyncSession = Depends(get_db),
) -> PublicTourItem:
    res = await db.execute(
        select(Tour, User.full_name)
        .join(User, Tour.guide_id == User.id)
        .where(Tour.id == tour_id, Tour.is_active.is_(True))
    )
    row = res.first()
    if not row:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Тур не знайдено")
    tour, guide_name = row
    return _tour_to_public(tour, guide_name=guide_name, distance_km=None)


# ---------------------------------------------------------------------------
# 3. Create Tour (RBAC: guide only)
# ---------------------------------------------------------------------------


@router.post(
    "/tours",
    response_model=PublicTourItem,
    status_code=status.HTTP_201_CREATED,
    summary="Publish a new tour with dual coordinates (RBAC: guide only)",
)
async def create_tour(
    payload: CreateTourRequest,
    request: Request,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> PublicTourItem:
    if current_user.role != UserRole.GUIDE:
        await _write_audit(
            db,
            event_type="UNAUTHORIZED_ACCESS_ATTEMPT",
            request=request,
            user_id=current_user.id,
            status_label="BLOCKED",
            details={"action": "POST /api/v1/tours", "role": current_user.role.value},
        )
        await db.commit()
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Публікувати нові тури можуть лише користувачі з роллю Гіда (guide)",
        )

    tour = Tour(
        id=f"tour_{secrets.token_hex(4)}",
        guide_id=current_user.id,
        title=payload.title.strip(),
        description=payload.description.strip(),
        category=payload.category,
        language=payload.language,
        city=payload.city.strip(),
        duration_hours=payload.duration_hours,
        max_group_size=payload.max_group_size,
        price=payload.price,
        currency=payload.currency,
        image_url=payload.image_url
        or "https://images.unsplash.com/photo-1555992336-03a23c7b20ee?auto=format&fit=crop&w=900&q=80",
        approx_area_name=payload.approx_area_name.strip(),
        approx_lat=payload.approx_lat,
        approx_lon=payload.approx_lon,
        exact_address=payload.exact_address.strip(),
        exact_lat=payload.exact_lat,
        exact_lon=payload.exact_lon,
        instructions=payload.instructions,
    )
    db.add(tour)
    await db.flush()

    await _write_audit(
        db,
        event_type="TOUR_CREATED",
        request=request,
        user_id=current_user.id,
        status_label="SUCCESS",
        details={"tour_id": tour.id, "city": tour.city},
    )
    await db.commit()
    await db.refresh(tour)
    return _tour_to_public(tour, guide_name=current_user.full_name, distance_km=None)


# ---------------------------------------------------------------------------
# 4. Bookings & Restricted Details Reveal (RBAC: owner tourist only)
# ---------------------------------------------------------------------------


@router.post(
    "/bookings",
    response_model=BookingCreatedResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Book a tour to unlock restricted meeting point details",
)
async def create_booking(
    payload: CreateBookingRequest,
    request: Request,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> BookingCreatedResponse:
    tour_res = await db.execute(
        select(Tour).where(Tour.id == payload.tour_id, Tour.is_active.is_(True))
    )
    tour = tour_res.scalar_one_or_none()
    if not tour:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Тур не знайдено")

    booking = Booking(
        id=f"bkg_{secrets.token_hex(4)}",
        tour_id=tour.id,
        tourist_id=current_user.id,
        status=BookingStatus.CONFIRMED,
        participants_count=payload.participants_count,
    )
    db.add(booking)
    await db.flush()

    await _write_audit(
        db,
        event_type="BOOKING_CREATED",
        request=request,
        user_id=current_user.id,
        status_label="SUCCESS",
        details={"booking_id": booking.id, "tour_id": tour.id},
    )
    await db.commit()
    await db.refresh(booking)

    return BookingCreatedResponse(
        id=booking.id,
        tour_id=booking.tour_id,
        tourist_id=booking.tourist_id,
        status=booking.status.value.upper(),
        participants_count=booking.participants_count,
        created_at=booking.created_at,
    )


@router.get(
    "/bookings/me",
    summary="List current user's booking history and created tours",
)
async def list_my_bookings_and_tours(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    bookings_res = await db.execute(
        select(Booking, Tour, User.full_name)
        .join(Tour, Booking.tour_id == Tour.id)
        .join(User, Tour.guide_id == User.id)
        .where(Booking.tourist_id == current_user.id)
        .order_by(Booking.created_at.desc())
    )
    bookings_list = [
        {
            "booking_id": booking.id,
            "tour_id": tour.id,
            "tour_title": tour.title,
            "image_url": tour.image_url,
            "approx_area_name": tour.approx_area_name,
            "city": tour.city,
            "guide_name": guide_name,
            "price": float(tour.price),
            "currency": tour.currency,
            "participants_count": booking.participants_count,
            "status": booking.status.value.upper(),
            "created_at": booking.created_at.isoformat(),
        }
        for booking, tour, guide_name in bookings_res.all()
    ]

    created_res = await db.execute(
        select(Tour)
        .where(Tour.guide_id == current_user.id, Tour.is_active.is_(True))
        .order_by(Tour.created_at.desc())
    )
    created_tours = [
        _tour_to_public(t, guide_name=current_user.full_name, distance_km=None).model_dump()
        for t in created_res.scalars().all()
    ]

    return {
        "bookings": bookings_list,
        "created_tours": created_tours,
    }


@router.get(
    "/bookings/{booking_id}/details",
    response_model=BookingRestrictedDetailsResponse,
    summary="Reveal exact meeting address & guide phone (RBAC: booking owner only)",
)
async def get_booking_restricted_details(
    booking_id: str,
    request: Request,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> BookingRestrictedDetailsResponse:
    res = await db.execute(
        select(Booking, Tour, User)
        .join(Tour, Booking.tour_id == Tour.id)
        .join(User, Tour.guide_id == User.id)
        .where(Booking.id == booking_id)
    )
    row = res.first()
    if not row:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Бронювання не знайдено")

    booking, tour, guide = row

    if booking.tourist_id != current_user.id:
        await _write_audit(
            db,
            event_type="UNAUTHORIZED_ACCESS_ATTEMPT",
            request=request,
            user_id=current_user.id,
            status_label="BLOCKED",
            details={"booking_id": booking_id, "owner_id": booking.tourist_id},
        )
        await db.commit()
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Доступ заборонено: точна адреса зустрічі доступна лише власнику бронювання",
        )

    await _write_audit(
        db,
        event_type="BOOKING_DETAILS_ACCESSED",
        request=request,
        user_id=current_user.id,
        status_label="SUCCESS",
        details={"booking_id": booking.id, "tour_id": tour.id},
    )
    await db.commit()

    return BookingRestrictedDetailsResponse(
        booking_id=booking.id,
        tour_id=tour.id,
        tour_title=tour.title,
        status=booking.status.value.upper(),
        participants_count=booking.participants_count,
        exact_address=tour.exact_address,
        exact_lat=float(tour.exact_lat),
        exact_lon=float(tour.exact_lon),
        guide_name=guide.full_name,
        guide_phone=guide.phone,
        instructions=tour.instructions,
    )


# ---------------------------------------------------------------------------
# 5. Geolocation Consent Grant & Revoke (works for both Guests & Users)
# ---------------------------------------------------------------------------


@router.post(
    "/consent/grant",
    response_model=ConsentTokenResponse,
    summary="Grant explicit geolocation consent and issue a consent_token",
)
async def grant_consent(
    payload: ConsentGrantRequest,
    request: Request,
    db: AsyncSession = Depends(get_db),
    current_user: Optional[User] = Depends(_get_optional_user),
) -> ConsentTokenResponse:
    now = datetime.now(timezone.utc)
    token = f"cns_geo_{secrets.token_hex(8)}"
    consent_type = ConsentType(payload.consent_type)
    user_id = current_user.id if current_user else None

    consent = UserConsent(
        user_id=user_id,
        consent_type=consent_type,
        consent_token=token,
        policy_version=payload.policy_version,
        is_granted=True,
        granted_at=now,
    )
    db.add(consent)
    await _write_audit(
        db,
        event_type="CONSENT_GRANTED",
        request=request,
        user_id=user_id,
        status_label="SUCCESS",
        details={"consent_type": consent_type.value, "policy_version": payload.policy_version},
    )
    await db.commit()

    return ConsentTokenResponse(
        consent_token=token,
        consent_type=consent_type.value,
        policy_version=payload.policy_version,
        is_granted=True,
        granted_at=now,
    )


@router.post(
    "/consent/revoke",
    summary="Revoke geolocation consent token immediately",
)
async def revoke_consent(
    payload: ConsentRevokeRequest,
    request: Request,
    db: AsyncSession = Depends(get_db),
    current_user: Optional[User] = Depends(_get_optional_user),
):
    now = datetime.now(timezone.utc)
    user_id = current_user.id if current_user else None
    revoked = 0

    if payload.consent_token:
        res = await db.execute(
            select(UserConsent).where(UserConsent.consent_token == payload.consent_token)
        )
        consent = res.scalar_one_or_none()
        if consent:
            consent.is_granted = False
            consent.revoked_at = now
            revoked = 1
    elif user_id:
        res = await db.execute(
            select(UserConsent).where(
                UserConsent.user_id == user_id,
                UserConsent.consent_type == ConsentType.GEOLOCATION,
                UserConsent.is_granted.is_(True),
            )
        )
        for consent in res.scalars().all():
            consent.is_granted = False
            consent.revoked_at = now
            revoked += 1

    await _write_audit(
        db,
        event_type="CONSENT_REVOKED",
        request=request,
        user_id=user_id,
        status_label="SUCCESS",
        details={"revoked_count": revoked},
    )
    await db.commit()
    return {"status": "ok", "revoked_count": revoked, "revoked_at": now.isoformat()}


# ---------------------------------------------------------------------------
# 6. Admin Audit Log Viewer Endpoint (RBAC: governance_admin / admin only)
# ---------------------------------------------------------------------------


@router.get(
    "/admin/audit-logs",
    summary="View immutable Data Governance audit logs (RBAC: governance_admin only)",
)
async def get_audit_logs(
    request: Request,
    event_type: Optional[str] = Query(default=None),
    status_filter: Optional[str] = Query(default=None, alias="status"),
    limit: int = Query(default=50, ge=1, le=500),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    if current_user.role not in (UserRole.GOVERNANCE_ADMIN, UserRole.ADMIN):
        await _write_audit(
            db,
            event_type="UNAUTHORIZED_ACCESS_ATTEMPT",
            request=request,
            user_id=current_user.id,
            status_label="BLOCKED",
            details={"action": "GET /api/v1/admin/audit-logs", "role": current_user.role.value},
        )
        await db.commit()
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Доступ до журналу аудиту дозволено лише адміністратору (governance_admin)",
        )

    stmt = select(AuditLog).order_by(AuditLog.timestamp.desc()).limit(limit)
    if event_type:
        stmt = stmt.where(AuditLog.event_type == event_type)
    if status_filter:
        stmt = stmt.where(AuditLog.status == status_filter.upper())

    logs = (await db.execute(stmt)).scalars().all()
    return {
        "total": len(logs),
        "logs": [
            {
                "event_id": log.id,
                "timestamp": log.timestamp.isoformat(),
                "event_type": log.event_type,
                "user_id": log.user_id,
                "anonymized_ip": log.ip_anonymized,
                "details": log.action_details,
                "status": log.status,
            }
            for log in logs
        ],
    }
