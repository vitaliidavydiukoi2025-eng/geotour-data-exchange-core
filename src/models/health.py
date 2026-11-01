from pydantic import BaseModel, Field


class HealthResponse(BaseModel):
    """Schema for service health check response."""

    status: str = Field(default="ok", description="Operational status of the service")
    service: str = Field(
        default="GeoTour Data Exchange", description="Service identifier"
    )
    version: str = Field(default="0.1.0", description="Current service release version")
