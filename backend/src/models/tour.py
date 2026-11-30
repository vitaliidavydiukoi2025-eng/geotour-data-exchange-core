from typing import Any, Optional

try:
    from pydantic import BaseModel, Field
except ImportError:  # pragma: no cover
    # Lightweight fallback when running tests in environments without pydantic
    class BaseModel:  # type: ignore[no-redef]
        def __init__(self, **kwargs: Any) -> None:
            for key, value in kwargs.items():
                setattr(self, key, value)

        def dict(self) -> dict[str, Any]:
            return self.__dict__.copy()

    def Field(default: Any = ..., **kwargs: Any) -> Any:  # type: ignore[no-redef]
        return default


class Coordinates(BaseModel):
    """Geographic coordinates (WGS84)."""

    latitude: float = Field(..., ge=-90.0, le=90.0, description="Latitude in degrees (-90 to 90)")
    longitude: float = Field(..., ge=-180.0, le=180.0, description="Longitude in degrees (-180 to 180)")


class TourBase(BaseModel):
    """Base tour representation."""

    id: str = Field(..., description="Unique tour identifier")
    title: str = Field(..., description="Tour name / title")
    latitude: float = Field(..., ge=-90.0, le=90.0, description="Latitude of tour starting/central point")
    longitude: float = Field(..., ge=-180.0, le=180.0, description="Longitude of tour starting/central point")
    description: Optional[str] = Field(default=None, description="Optional brief tour description")
    category: Optional[str] = Field(default=None, description="Tour category, e.g. historical, nature, architecture")


class TourWithDistance(TourBase):
    """Tour model with calculated orthodromic distance from user."""

    distance_km: float = Field(
        ...,
        ge=0.0,
        description="Calculated Haversine distance in kilometers from the requested user coordinates",
    )


class TourFilterRequest(BaseModel):
    """Payload for filtering tours by user location and radius."""

    user_latitude: float = Field(..., ge=-90.0, le=90.0, description="Current user latitude")
    user_longitude: float = Field(..., ge=-180.0, le=180.0, description="Current user longitude")
    radius_km: float = Field(..., gt=0.0, description="Search radius in kilometers (e.g. 5, 10, 25)")
    tours: list[TourBase] = Field(default_factory=list, description="List of candidate tours to filter")


class TourFilterResponse(BaseModel):
    """Response containing filtered and sorted tours."""

    total_found: int = Field(..., description="Number of tours within radius")
    radius_km: float = Field(..., description="Search radius used for filtering")
    tours: list[TourWithDistance] = Field(..., description="Filtered tours ordered from nearest to farthest")
