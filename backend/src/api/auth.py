"""Authentication, profile, consent management, and GDPR account/data deletion endpoints."""

import uuid
from datetime import datetime, timezone
from typing import Optional

import jwt
from fastapi import APIRouter, Depends, HTTPException, Request, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy import delete, select
from sqlalchemy.ext.asyncio import AsyncSession

from src.db.session import get_db
from src.models.auth import (
    AuthResponse,
    ConsentUpdateRequest,
    DeleteResultResponse,
    LoginRequest,
    ProfileUpdateRequest,
    RegisterRequest,
    UserResponse,
)
from src.models.db_models import (
    AuditLog,
    Booking,
    ConsentType,
    Tour,
    User,
    UserConsent,
    UserRole,
)
from src.services.auth_service import (
    anonymize_ip,
    create_access_token,
    decode_access_token,
    hash_password,
    verify_password,
)

router = APIRouter(prefix="/api/v1/auth", tags=["Authentication & Privacy"])
bearer_scheme = HTTPBearer(auto_error=False)


async def _get_latest_consent(
    db: AsyncSession, user_id: str, consent_type: ConsentType
) -> bool:
    result = await db.execute(
        select(UserConsent)
        .where(
            UserConsent.user_id == user_id,
            UserConsent.consent_type == consent_type,
        )
        .order_by(UserConsent.created_at.desc())
        .limit(1)
    )
    consent = result.scalar_one_or_none()
    return bool(consent.is_granted) if consent else False


async def _build_user_response(db: AsyncSession, user: User) -> UserResponse:
    privacy_accepted = await _get_latest_consent(
        db, user.id, ConsentType.DATA_PROCESSING
    )
    geo_consent = await _get_latest_consent(db, user.id, ConsentType.GEOLOCATION)
    return UserResponse(
        id=str(user.id),
        email=user.email,
        full_name=user.full_name,
        nickname=user.nickname,
        role=user.role.value,
        privacy_policy_accepted=privacy_accepted,
        geolocation_consent=geo_consent,
        created_at=user.created_at,
    )


async def _record_consent(
    db: AsyncSession,
    user_id: str,
    consent_type: ConsentType,
    is_granted: bool,
) -> None:
    now = datetime.now(timezone.utc)
    db.add(
        UserConsent(
            user_id=user_id,
            consent_type=consent_type,
            is_granted=is_granted,
            granted_at=now if is_granted else None,
            revoked_at=None if is_granted else now,
        )
    )


async def _log_audit(
    db: AsyncSession,
    event_type: str,
    user_id: Optional[str],
    request: Request,
    details: Optional[dict] = None,
) -> None:
    client_ip = request.client.host if request.client else None
    db.add(
        AuditLog(
            event_type=event_type,
            user_id=user_id,
            action_details=details or {},
            ip_anonymized=anonymize_ip(client_ip),
        )
    )


async def get_current_user(
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(bearer_scheme),
    db: AsyncSession = Depends(get_db),
) -> User:
    """Validate Bearer JWT token and return the authenticated User."""
    if not credentials or credentials.scheme.lower() != "bearer":
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Потрібна авторизація",
        )
    try:
        payload = decode_access_token(credentials.credentials)
        user_id = str(payload["sub"])
        if not user_id:
            raise ValueError("Missing sub")
    except (jwt.PyJWTError, KeyError, ValueError):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Недійсний або прострочений токен авторизації",
        )

    result = await db.execute(select(User).where(User.id == user_id))
    user = result.scalar_one_or_none()
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Акаунт не знайдено або його було видалено",
        )
    return user


def _clean_nickname(nickname: Optional[str]) -> Optional[str]:
    if not nickname:
        return None
    cleaned = nickname.strip()
    if not cleaned:
        return None
    return cleaned if cleaned.startswith("@") else f"@{cleaned}"


@router.post(
    "/register",
    response_model=AuthResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Register a new user account",
)
async def register(
    payload: RegisterRequest,
    request: Request,
    db: AsyncSession = Depends(get_db),
) -> AuthResponse:
    existing = await db.execute(select(User).where(User.email == payload.email))
    if existing.scalar_one_or_none():
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Користувач з таким email вже зареєстрований",
        )

    nickname = _clean_nickname(payload.nickname)
    if nickname:
        nick_check = await db.execute(select(User).where(User.nickname == nickname))
        if nick_check.scalar_one_or_none():
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="Цей @нікнейм вже зайнятий",
            )

    default_name = payload.full_name.strip() if payload.full_name else payload.email.split("@")[0]
    user = User(
        email=payload.email,
        password_hash=hash_password(payload.password),
        full_name=default_name or payload.email.split("@")[0],
        nickname=nickname,
        role=UserRole(payload.role),
    )
    db.add(user)
    await db.flush()

    await _record_consent(db, user.id, ConsentType.DATA_PROCESSING, True)
    await _log_audit(
        db,
        event_type="USER_REGISTERED",
        user_id=user.id,
        request=request,
        details={"privacy_policy_accepted": True, "role": user.role.value},
    )
    await db.commit()
    await db.refresh(user)

    token = create_access_token(str(user.id), user.email, user.role.value)
    return AuthResponse(
        access_token=token,
        user=await _build_user_response(db, user),
    )


@router.post(
    "/login",
    response_model=AuthResponse,
    summary="Log in with email and password",
)
async def login(
    payload: LoginRequest,
    request: Request,
    db: AsyncSession = Depends(get_db),
) -> AuthResponse:
    result = await db.execute(select(User).where(User.email == payload.email))
    user = result.scalar_one_or_none()

    if not user or not verify_password(payload.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Невірний email або пароль",
        )

    await _record_consent(db, user.id, ConsentType.DATA_PROCESSING, True)
    await _log_audit(
        db,
        event_type="USER_LOGIN",
        user_id=user.id,
        request=request,
        details={"privacy_policy_accepted": True},
    )
    await db.commit()

    token = create_access_token(str(user.id), user.email, user.role.value)
    return AuthResponse(
        access_token=token,
        user=await _build_user_response(db, user),
    )


@router.get(
    "/me",
    response_model=UserResponse,
    summary="Get current authenticated user profile",
)
async def get_me(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> UserResponse:
    return await _build_user_response(db, current_user)


@router.patch(
    "/me",
    response_model=UserResponse,
    summary="Update current user profile (name, nickname, role)",
)
async def update_me(
    payload: ProfileUpdateRequest,
    request: Request,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> UserResponse:
    if payload.full_name is not None:
        current_user.full_name = payload.full_name.strip()

    if payload.nickname is not None:
        cleaned = _clean_nickname(payload.nickname)
        if cleaned and cleaned != current_user.nickname:
            nick_check = await db.execute(select(User).where(User.nickname == cleaned))
            if nick_check.scalar_one_or_none():
                raise HTTPException(
                    status_code=status.HTTP_409_CONFLICT,
                    detail="Цей @нікнейм вже зайнятий",
                )
        current_user.nickname = cleaned

    if payload.role is not None:
        current_user.role = UserRole(payload.role)

    await _log_audit(
        db,
        event_type="PROFILE_UPDATED",
        user_id=current_user.id,
        request=request,
        details={"role": current_user.role.value},
    )
    await db.commit()
    await db.refresh(current_user)
    return await _build_user_response(db, current_user)


@router.post(
    "/me/consent",
    response_model=UserResponse,
    summary="Grant or revoke a user consent (e.g. GEOLOCATION)",
)
async def update_consent(
    payload: ConsentUpdateRequest,
    request: Request,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> UserResponse:
    consent_type = ConsentType(payload.consent_type)
    await _record_consent(db, current_user.id, consent_type, payload.is_granted)
    await _log_audit(
        db,
        event_type="CONSENT_UPDATED",
        user_id=current_user.id,
        request=request,
        details={"consent_type": consent_type.value, "is_granted": payload.is_granted},
    )
    await db.commit()
    return await _build_user_response(db, current_user)


async def _delete_user_associated_data(
    db: AsyncSession, user_id: str
) -> dict[str, int]:
    """Delete all personal & activity data associated with a user."""
    # Find tours created by this user so their bookings are removed before deleting tours
    tours_result = await db.execute(select(Tour.id).where(Tour.guide_id == user_id))
    guided_tour_ids = list(tours_result.scalars().all())

    tour_bookings_deleted = 0
    if guided_tour_ids:
        res = await db.execute(delete(Booking).where(Booking.tour_id.in_(guided_tour_ids)))
        tour_bookings_deleted = res.rowcount or 0

    res_bookings = await db.execute(delete(Booking).where(Booking.tourist_id == user_id))
    res_tours = await db.execute(delete(Tour).where(Tour.guide_id == user_id))
    res_consents = await db.execute(delete(UserConsent).where(UserConsent.user_id == user_id))
    res_audit = await db.execute(delete(AuditLog).where(AuditLog.user_id == user_id))

    return {
        "bookings": (res_bookings.rowcount or 0) + tour_bookings_deleted,
        "tours": res_tours.rowcount or 0,
        "consents": res_consents.rowcount or 0,
        "audit_logs": res_audit.rowcount or 0,
    }


@router.delete(
    "/me/data",
    response_model=DeleteResultResponse,
    summary="Delete all user personal and activity data (GDPR Right to Erasure)",
)
async def delete_all_my_data(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> DeleteResultResponse:
    """Erase all consents, bookings, created tours, and audit logs while keeping the account."""
    counts = await _delete_user_associated_data(db, current_user.id)
    await db.commit()
    return DeleteResultResponse(
        status="ok",
        message="Усі ваші дані (згоди, бронювання, маршрути та історію активності) видалено",
        deleted_counts=counts,
    )


@router.delete(
    "/me",
    response_model=DeleteResultResponse,
    summary="Permanently delete user account and all associated data",
)
async def delete_my_account(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> DeleteResultResponse:
    """Permanently delete the user account and every associated record in the database."""
    counts = await _delete_user_associated_data(db, current_user.id)
    res_user = await db.execute(delete(User).where(User.id == current_user.id))
    counts["account"] = res_user.rowcount or 0
    await db.commit()
    return DeleteResultResponse(
        status="ok",
        message="Ваш акаунт та всі пов'язані дані назавжди видалено",
        deleted_counts=counts,
    )
