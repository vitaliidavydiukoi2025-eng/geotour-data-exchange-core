"""Tests for health check endpoint."""

import unittest

try:
    from src.api.health import get_health

    FASTAPI_AVAILABLE = True
except ImportError:  # pragma: no cover
    FASTAPI_AVAILABLE = False


@unittest.skipUnless(
    FASTAPI_AVAILABLE, "FastAPI is not installed in this Python environment"
)
class TestHealthEndpoint(unittest.IsolatedAsyncioTestCase):
    """Unit test for health check endpoint."""

    async def test_health_check_payload(self):
        res = await get_health()
        self.assertEqual(res.status, "ok")
        self.assertEqual(res.service, "GeoTour Data Exchange")
        self.assertEqual(res.version, "0.1.0")


try:
    import pytest
    from httpx import ASGITransport, AsyncClient
    from src.main import app

    @pytest.mark.asyncio
    async def test_health_check_http_status():
        async with AsyncClient(
            transport=ASGITransport(app=app), base_url="http://test"
        ) as client:
            response = await client.get("/health")
            assert response.status_code == 200
            assert response.json() == {
                "status": "ok",
                "service": "GeoTour Data Exchange",
                "version": "0.1.0",
            }
except ImportError:  # pragma: no cover
    pass
