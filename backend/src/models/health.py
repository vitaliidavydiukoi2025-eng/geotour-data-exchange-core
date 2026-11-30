from typing import Any

try:
    from pydantic import BaseModel, Field
except ImportError:  # pragma: no cover
    class BaseModel:  # type: ignore[no-redef]
        def __init__(self, **kwargs: Any) -> None:
            for key, value in kwargs.items():
                setattr(self, key, value)

        def dict(self) -> dict[str, Any]:
            return self.__dict__.copy()

    def Field(default: Any = ..., **kwargs: Any) -> Any:  # type: ignore[no-redef]
        return default


class HealthResponse(BaseModel):
    """Schema for service health check response."""

    status: str = Field(default="ok", description="Operational status of the service")
    service: str = Field(
        default="GeoTour Data Exchange", description="Service identifier"
    )
    version: str = Field(default="0.1.0", description="Current service release version")
