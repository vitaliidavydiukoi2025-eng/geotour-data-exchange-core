from src.models.health import HealthResponse
from src.models.tour import (
    Coordinates,
    TourBase,
    TourFilterRequest,
    TourFilterResponse,
    TourWithDistance,
)

__all__ = [
    "HealthResponse",
    "Coordinates",
    "TourBase",
    "TourWithDistance",
    "TourFilterRequest",
    "TourFilterResponse",
]

try:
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

    __all__.extend(
        [
            "User",
            "Tour",
            "Booking",
            "UserConsent",
            "AuditLog",
            "UserRole",
            "BookingStatus",
            "ConsentType",
        ]
    )
except ImportError:  # pragma: no cover
    pass
