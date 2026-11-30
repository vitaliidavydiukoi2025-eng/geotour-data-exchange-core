from fastapi import APIRouter
from src.models.health import HealthResponse

router = APIRouter(tags=["Health"])


@router.get(
    "/health",
    response_model=HealthResponse,
    summary="Health check",
    description="Check whether the GeoTour Data Exchange Core service is alive and healthy.",
)
async def get_health() -> HealthResponse:
    """Return the health status, service name, and current version."""
    return HealthResponse(
        status="ok",
        service="GeoTour Data Exchange",
        version="0.1.0",
    )
