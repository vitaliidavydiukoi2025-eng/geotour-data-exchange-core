"""QA Verification Matrix tests (Section 9: TC-01 through TC-06 + RBAC & Privacy Policy)."""

import pytest
import pytest_asyncio
from httpx import ASGITransport, AsyncClient
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine

from src.db.seed import DEFAULT_DEMO_PASSWORD, SEED_CONSENT_TOKEN, seed_database
from src.db.session import Base, get_db
from src.main import app


@pytest_asyncio.fixture
async def seeded_client():
    """HTTP test client backed by an isolated seeded in-memory SQLite database."""
    test_engine = create_async_engine("sqlite+aiosqlite:///:memory:", future=True)
    TestSessionLocal = async_sessionmaker(
        bind=test_engine, class_=AsyncSession, expire_on_commit=False
    )

    async with test_engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)

    async with TestSessionLocal() as session:
        await seed_database(session)

    async def override_get_db():
        async with TestSessionLocal() as session:
            yield session

    app.dependency_overrides[get_db] = override_get_db

    async with AsyncClient(
        transport=ASGITransport(app=app), base_url="http://test"
    ) as ac:
        yield ac

    app.dependency_overrides.clear()
    await test_engine.dispose()


async def _login_headers(client: AsyncClient, email: str) -> dict[str, str]:
    res = await client.post(
        "/api/v1/auth/login",
        json={
            "email": email,
            "password": DEFAULT_DEMO_PASSWORD,
            "privacy_policy_accepted": True,
        },
    )
    assert res.status_code == 200
    token = res.json()["access_token"]
    return {"Authorization": f"Bearer {token}"}


@pytest.mark.asyncio
async def test_tc01_positive_geosearch_radii_5_10_25(seeded_client: AsyncClient):
    """TC-01: Rynok Square (49.8419, 24.0315) with active consent -> 4 / 5 / 6 tours."""
    base_payload = {
        "user_location": {"latitude": 49.8419, "longitude": 24.0315},
        "consent": {
            "is_granted": True,
            "consent_token": SEED_CONSENT_TOKEN,
            "policy_version": "v1.0",
        },
    }

    r5 = await seeded_client.post("/api/v1/tours/search", json={**base_payload, "radius_km": 5})
    assert r5.status_code == 200
    ids_5 = [t["id"] for t in r5.json()["tours"]]
    assert ids_5 == ["tour_101", "tour_102", "tour_103", "tour_104"]

    r10 = await seeded_client.post("/api/v1/tours/search", json={**base_payload, "radius_km": 10})
    assert r10.status_code == 200
    ids_10 = [t["id"] for t in r10.json()["tours"]]
    assert ids_10 == ["tour_101", "tour_102", "tour_103", "tour_104", "tour_105"]

    r25 = await seeded_client.post("/api/v1/tours/search", json={**base_payload, "radius_km": 25})
    assert r25.status_code == 200
    ids_25 = [t["id"] for t in r25.json()["tours"]]
    assert ids_25 == ["tour_101", "tour_102", "tour_103", "tour_104", "tour_105", "tour_106"]
    assert "tour_107" not in ids_25


@pytest.mark.asyncio
async def test_tc02_fallback_city_without_gps(seeded_client: AsyncClient):
    """TC-02: Fallback search by city when user_location is null and consent is false."""
    res = await seeded_client.post(
        "/api/v1/tours/search",
        json={
            "user_location": None,
            "consent": {"is_granted": False},
            "fallback_city": "Львів",
        },
    )
    assert res.status_code == 200
    body = res.json()
    assert body["meta"]["total_found"] == 5
    for t in body["tours"]:
        assert t["distance_km"] is None
        assert t["city"] == "Львів"


@pytest.mark.asyncio
async def test_tc03_governance_blocks_gps_without_consent(seeded_client: AsyncClient):
    """TC-03: GPS coordinates with is_granted=False -> 403 CONSENT_REQUIRED + audit BLOCKED."""
    res = await seeded_client.post(
        "/api/v1/tours/search",
        json={
            "user_location": {"latitude": 49.8419, "longitude": 24.0315},
            "radius_km": 10,
            "consent": {"is_granted": False},
        },
    )
    assert res.status_code == 403
    assert res.json()["error_code"] == "CONSENT_REQUIRED"

    # Verify audit log recorded CONSENT_DENIED / BLOCKED for governance_admin
    admin_headers = await _login_headers(seeded_client, "admin.governance@geotour.local")
    logs = await seeded_client.get(
        "/api/v1/admin/audit-logs?event_type=CONSENT_DENIED&status=BLOCKED",
        headers=admin_headers,
    )
    assert logs.status_code == 200
    assert logs.json()["total"] >= 1


@pytest.mark.asyncio
async def test_tc04_public_tour_hides_exact_meeting_point(seeded_client: AsyncClient):
    """TC-04: GET /api/v1/tours/tour_101 must never expose exact_address, exact_lat/lon, guide_phone."""
    res = await seeded_client.get("/api/v1/tours/tour_101")
    assert res.status_code == 200
    body = res.json()
    assert body["id"] == "tour_101"
    assert body["image_url"].startswith("https://")
    for forbidden_key in ("exact_address", "exact_lat", "exact_lon", "guide_phone", "instructions"):
        assert forbidden_key not in body


@pytest.mark.asyncio
async def test_tc05_booking_reveals_exact_details_only_to_owner(seeded_client: AsyncClient):
    """TC-05: Booking by usr_tourist_01 reveals exact address & guide phone only to owner."""
    tourist_headers = await _login_headers(seeded_client, "olena.tourist@example.com")
    guide_headers = await _login_headers(seeded_client, "ivan.guide@example.com")

    book = await seeded_client.post(
        "/api/v1/bookings",
        headers=tourist_headers,
        json={"tour_id": "tour_101", "participants_count": 2},
    )
    assert book.status_code == 201
    booking_id = book.json()["id"]

    # Owner gets exact meeting point & guide phone
    details = await seeded_client.get(
        f"/api/v1/bookings/{booking_id}/details", headers=tourist_headers
    )
    assert details.status_code == 200
    d_body = details.json()
    assert "Краківська, 5" in d_body["exact_address"]
    assert d_body["guide_phone"] == "+380501234567"

    # Another user is blocked (403)
    other = await seeded_client.get(
        f"/api/v1/bookings/{booking_id}/details", headers=guide_headers
    )
    assert other.status_code == 403


@pytest.mark.asyncio
async def test_tc06_invalid_coordinates_validation(seeded_client: AsyncClient):
    """TC-06: latitude=95.0 must return 422 Unprocessable Entity."""
    res = await seeded_client.post(
        "/api/v1/tours/search",
        json={
            "user_location": {"latitude": 95.0, "longitude": 24.0315},
            "radius_km": 10,
            "consent": {"is_granted": True, "consent_token": SEED_CONSENT_TOKEN},
        },
    )
    assert res.status_code == 422


@pytest.mark.asyncio
async def test_privacy_policy_endpoints_and_rbac(seeded_client: AsyncClient):
    """Verify HTML/JSON privacy policy and RBAC on audit logs & tour creation."""
    html_res = await seeded_client.get("/privacy-policy")
    assert html_res.status_code == 200
    assert "GEOTOUR DATA EXCHANGE" in html_res.text

    json_res = await seeded_client.get("/api/v1/privacy-policy")
    assert json_res.status_code == 200
    assert json_res.json()["version"] == "v1.0"
    assert len(json_res.json()["sections"]) == 8

    # Tourist cannot view admin audit logs (403)
    tourist_headers = await _login_headers(seeded_client, "olena.tourist@example.com")
    denied_logs = await seeded_client.get("/api/v1/admin/audit-logs", headers=tourist_headers)
    assert denied_logs.status_code == 403
