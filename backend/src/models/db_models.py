"""SQLAlchemy ORM models representing the GeoTour Data Exchange database schema.

Includes RBAC, dual-coordinates tour model, bookings, and Data Governance entities (Consent, Audit).
Compatible with both PostgreSQL/PostGIS and SQLite (for local dev & testing).
"""

import enum
import uuid
from datetime import datetime
from typing import Any, Optional

from sqlalchemy import (
    JSON,
    Boolean,
    DateTime,
    Enum,
    Float,
    ForeignKey,
    Integer,
    Numeric,
    String,
    Text,
    func,
)
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column, relationship
from src.db.session import Base

JSONType = JSON().with_variant(JSONB(), "postgresql")


def _new_id() -> str:
    return str(uuid.uuid4())


class UserRole(str, enum.Enum):
    """User RBAC roles."""

    TOURIST = "tourist"
    GUIDE = "guide"
    ADMIN = "admin"
    GOVERNANCE_ADMIN = "governance_admin"


class BookingStatus(str, enum.Enum):
    """Tour booking lifecycle status."""

    PENDING = "pending"
    CONFIRMED = "confirmed"
    CANCELLED = "cancelled"
    COMPLETED = "completed"


class ConsentType(str, enum.Enum):
    """Types of data processing consent under GDPR."""

    GEOLOCATION = "GEOLOCATION"
    MARKETING = "MARKETING"
    DATA_PROCESSING = "DATA_PROCESSING"


class User(Base):
    """Users table with RBAC role."""

    __tablename__ = "users"

    id: Mapped[str] = mapped_column(String(64), primary_key=True, default=_new_id)
    email: Mapped[str] = mapped_column(String(255), unique=True, nullable=False, index=True)
    password_hash: Mapped[str] = mapped_column(String(255), nullable=False)
    full_name: Mapped[str] = mapped_column(String(255), nullable=False)
    nickname: Mapped[Optional[str]] = mapped_column(
        String(100), unique=True, nullable=True, index=True
    )
    phone: Mapped[Optional[str]] = mapped_column(String(40), nullable=True)
    role: Mapped[UserRole] = mapped_column(
        Enum(UserRole, name="user_role_enum"), default=UserRole.TOURIST, nullable=False
    )
    verified: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )

    # Relationships
    guided_tours: Mapped[list["Tour"]] = relationship("Tour", back_populates="guide")
    bookings: Mapped[list["Booking"]] = relationship("Booking", back_populates="tourist")
    consents: Mapped[list["UserConsent"]] = relationship("UserConsent", back_populates="user")
    audit_logs: Mapped[list["AuditLog"]] = relationship("AuditLog", back_populates="user")


class Tour(Base):
    """Tours table featuring a dual-coordinate architecture for privacy-preserving geosearch."""

    __tablename__ = "tours"

    id: Mapped[str] = mapped_column(String(64), primary_key=True, default=_new_id)
    guide_id: Mapped[str] = mapped_column(
        String(64), ForeignKey("users.id", ondelete="RESTRICT"), nullable=False, index=True
    )
    title: Mapped[str] = mapped_column(String(255), nullable=False)
    description: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    category: Mapped[str] = mapped_column(String(64), default="historical", nullable=False)
    language: Mapped[str] = mapped_column(String(16), default="uk", nullable=False)
    city: Mapped[str] = mapped_column(String(120), default="Львів", nullable=False, index=True)
    price: Mapped[float] = mapped_column(Numeric(10, 2), nullable=False)
    currency: Mapped[str] = mapped_column(String(8), default="UAH", nullable=False)
    duration_hours: Mapped[float] = mapped_column(Numeric(4, 1), nullable=False)
    max_group_size: Mapped[int] = mapped_column(Integer, default=12, nullable=False)
    rating: Mapped[float] = mapped_column(Float, default=5.0, nullable=False)
    reviews_count: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    image_url: Mapped[Optional[str]] = mapped_column(String(500), nullable=True)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)

    # Public approximate coordinates (for initial radius filtering / Haversine)
    approx_area_name: Mapped[str] = mapped_column(String(255), nullable=False)
    approx_lat: Mapped[float] = mapped_column(Float, nullable=False, index=True)
    approx_lon: Mapped[float] = mapped_column(Float, nullable=False, index=True)

    # Private exact coordinates (revealed only upon confirmed booking or to tour guide)
    exact_address: Mapped[str] = mapped_column(String(255), nullable=False)
    exact_lat: Mapped[float] = mapped_column(Float, nullable=False)
    exact_lon: Mapped[float] = mapped_column(Float, nullable=False)
    instructions: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )

    # Relationships
    guide: Mapped["User"] = relationship("User", back_populates="guided_tours")
    bookings: Mapped[list["Booking"]] = relationship("Booking", back_populates="tour")


class Booking(Base):
    """Booking entity linking tourists to tours."""

    __tablename__ = "bookings"

    id: Mapped[str] = mapped_column(String(64), primary_key=True, default=_new_id)
    tour_id: Mapped[str] = mapped_column(
        String(64), ForeignKey("tours.id", ondelete="RESTRICT"), nullable=False, index=True
    )
    tourist_id: Mapped[str] = mapped_column(
        String(64), ForeignKey("users.id", ondelete="RESTRICT"), nullable=False, index=True
    )
    status: Mapped[BookingStatus] = mapped_column(
        Enum(BookingStatus, name="booking_status_enum"),
        default=BookingStatus.CONFIRMED,
        nullable=False,
    )
    participants_count: Mapped[int] = mapped_column(Integer, default=1, nullable=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )

    # Relationships
    tour: Mapped["Tour"] = relationship("Tour", back_populates="bookings")
    tourist: Mapped["User"] = relationship("User", back_populates="bookings")


class UserConsent(Base):
    """Data Governance: explicit user consent log (e.g. for Geolocation processing)."""

    __tablename__ = "user_consents"

    id: Mapped[str] = mapped_column(String(64), primary_key=True, default=_new_id)
    user_id: Mapped[Optional[str]] = mapped_column(
        String(64), ForeignKey("users.id", ondelete="CASCADE"), nullable=True, index=True
    )
    consent_type: Mapped[ConsentType] = mapped_column(
        Enum(ConsentType, name="consent_type_enum"),
        default=ConsentType.GEOLOCATION,
        nullable=False,
    )
    consent_token: Mapped[Optional[str]] = mapped_column(
        String(128), unique=True, nullable=True, index=True
    )
    policy_version: Mapped[str] = mapped_column(String(32), default="v1.0", nullable=False)
    is_granted: Mapped[bool] = mapped_column(Boolean, nullable=False)
    granted_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    revoked_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )

    # Relationships
    user: Mapped[Optional["User"]] = relationship("User", back_populates="consents")


class AuditLog(Base):
    """Data Governance: tamper-evident immutable audit log of security and data access events."""

    __tablename__ = "audit_logs"

    id: Mapped[str] = mapped_column(String(64), primary_key=True, default=_new_id)
    timestamp: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False, index=True
    )
    event_type: Mapped[str] = mapped_column(String(100), nullable=False, index=True)
    user_id: Mapped[Optional[str]] = mapped_column(
        String(64), ForeignKey("users.id", ondelete="SET NULL"), nullable=True, index=True
    )
    action_details: Mapped[dict[str, Any]] = mapped_column(
        JSONType, default=dict, nullable=False
    )
    ip_anonymized: Mapped[str] = mapped_column(String(45), nullable=False)
    status: Mapped[str] = mapped_column(String(24), default="SUCCESS", nullable=False, index=True)

    # Relationships
    user: Mapped[Optional["User"]] = relationship("User", back_populates="audit_logs")
