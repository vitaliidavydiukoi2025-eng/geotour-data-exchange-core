"""Integration tests for authentication, privacy policy consent, and GDPR deletion."""

import pytest
import pytest_asyncio
from httpx import ASGITransport, AsyncClient
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine

from src.db.session import Base, get_db
from src.main import app


@pytest_asyncio.fixture
async def client():
    """Provide an HTTP test client backed by an isolated in-memory SQLite database."""
    test_engine = create_async_engine("sqlite+aiosqlite:///:memory:", future=True)
    TestSessionLocal = async_sessionmaker(
        bind=test_engine, class_=AsyncSession, expire_on_commit=False
    )

    async with test_engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)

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


@pytest.mark.asyncio
async def test_register_requires_privacy_policy_consent(client: AsyncClient):
    res = await client.post(
        "/api/v1/auth/register",
        json={
            "email": "test@example.com",
            "password": "password123",
            "full_name": "Тест Юзер",
            "privacy_policy_accepted": False,
        },
    )
    assert res.status_code == 422


@pytest.mark.asyncio
async def test_login_requires_privacy_policy_consent(client: AsyncClient):
    # Register first with consent
    reg = await client.post(
        "/api/v1/auth/register",
        json={
            "email": "user@example.com",
            "password": "password123",
            "privacy_policy_accepted": True,
        },
    )
    assert reg.status_code == 201

    # Login without privacy policy consent must fail
    res = await client.post(
        "/api/v1/auth/login",
        json={
            "email": "user@example.com",
            "password": "password123",
            "privacy_policy_accepted": False,
        },
    )
    assert res.status_code == 422


@pytest.mark.asyncio
async def test_full_auth_profile_data_and_account_deletion_flow(client: AsyncClient):
    # 1. Register
    reg = await client.post(
        "/api/v1/auth/register",
        json={
            "email": "oleksandr@example.com",
            "password": "secret123",
            "full_name": "Олександр Кравченко",
            "role": "tourist",
            "privacy_policy_accepted": True,
        },
    )
    assert reg.status_code == 201
    data = reg.json()
    assert data["token_type"] == "bearer"
    assert data["user"]["email"] == "oleksandr@example.com"
    assert data["user"]["privacy_policy_accepted"] is True
    token = data["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    # 2. Duplicate email rejected
    dup = await client.post(
        "/api/v1/auth/register",
        json={
            "email": "oleksandr@example.com",
            "password": "secret123",
            "privacy_policy_accepted": True,
        },
    )
    assert dup.status_code == 409

    # 3. Login with wrong password fails
    bad_login = await client.post(
        "/api/v1/auth/login",
        json={
            "email": "oleksandr@example.com",
            "password": "wrong",
            "privacy_policy_accepted": True,
        },
    )
    assert bad_login.status_code == 401

    # 4. Login with valid credentials works
    good_login = await client.post(
        "/api/v1/auth/login",
        json={
            "email": "oleksandr@example.com",
            "password": "secret123",
            "privacy_policy_accepted": True,
        },
    )
    assert good_login.status_code == 200
    assert good_login.json()["access_token"]

    # 5. Update profile & geolocation consent
    patch = await client.patch(
        "/api/v1/auth/me",
        headers=headers,
        json={"nickname": "oleksandr_lviv", "role": "guide"},
    )
    assert patch.status_code == 200
    assert patch.json()["nickname"] == "@oleksandr_lviv"
    assert patch.json()["role"] == "guide"

    consent = await client.post(
        "/api/v1/auth/me/consent",
        headers=headers,
        json={"consent_type": "GEOLOCATION", "is_granted": True},
    )
    assert consent.status_code == 200
    assert consent.json()["geolocation_consent"] is True

    # 6. Delete ALL user data (account stays active, consents & audit logs wiped)
    del_data = await client.delete("/api/v1/auth/me/data", headers=headers)
    assert del_data.status_code == 200
    counts = del_data.json()["deleted_counts"]
    assert counts["consents"] >= 2
    assert counts["audit_logs"] >= 2

    # Account still exists, but consents were wiped
    me_after_wipe = await client.get("/api/v1/auth/me", headers=headers)
    assert me_after_wipe.status_code == 200
    assert me_after_wipe.json()["geolocation_consent"] is False

    # 7. Delete account & all data permanently
    del_acc = await client.delete("/api/v1/auth/me", headers=headers)
    assert del_acc.status_code == 200
    assert del_acc.json()["deleted_counts"]["account"] == 1

    # 8. Token is now invalid and login fails
    me_after_delete = await client.get("/api/v1/auth/me", headers=headers)
    assert me_after_delete.status_code == 401

    login_after_delete = await client.post(
        "/api/v1/auth/login",
        json={
            "email": "oleksandr@example.com",
            "password": "secret123",
            "privacy_policy_accepted": True,
        },
    )
    assert login_after_delete.status_code == 401
