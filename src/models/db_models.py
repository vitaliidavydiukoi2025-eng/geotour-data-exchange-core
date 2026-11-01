"""SQLAlchemy ORM models representing the GeoTour database schema.

Includes RBAC, dual-coordinates tour model, bookings, and Data Governance entities (Consent, Audit).
"""

import enum
import uuid
from datetime import datetime
from typing import Any, Optional
from sqlalchemy import (
    Boolean,
    DateTime,
    Enum,
    Float,
    ForeignKey,
    Numeric,
    String,
    Text,
    func,
)
from sqlalchemy.dialects.postgresql import JSONB, UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship
from src.db.session import Base


class UserRole(str, enum.Enum):
    """User RBAC roles."""

    TOURIST = "tourist"
    GUIDE = "guide"
    ADMIN = "admin"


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

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, default=uuid.uuid4
    )
    email: Mapped[str] = mapped_column(String(255), unique=True, nullable=False, index=True)
    password_hash: Mapped[str] = mapped_column(String(255), nullable=False)
    full_name: Mapped[str] = mapped_column(String(255), nullable=False)
    role: Mapped[UserRole] = mapped_column(
        Enum(UserRole, name="user_role_enum"), default=UserRole.TOURIST, nullable=False
    )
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

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, default=uuid.uuid4
    )
    guide_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("users.id", ondelete="RESTRICT"), nullable=False, index=True
    )
    title: Mapped[str] = mapped_column(String(255), nullable=False)
    description: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    price: Mapped[float] = mapped_column(Numeric(10, 2), nullable=False)
    duration_hours: Mapped[float] = mapped_column(Numeric(4, 1), nullable=False)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)

    # Public approximate coordinates (for initial radius filtering / Haversine)
    approx_area_name: Mapped[str] = mapped_column(String(255), nullable=False)
    approx_lat: Mapped[float] = mapped_column(Float, nullable=False, index=True)
    approx_lon: Mapped[float] = mapped_column(Float, nullable=False, index=True)

    # Private exact coordinates (revealed only upon confirmed booking or to tour guide)
    exact_address: Mapped[str] = mapped_column(String(255), nullable=False)
    exact_lat: Mapped[float] = mapped_column(Float, nullable=False)
    exact_lon: Mapped[float] = mapped_column(Float, nullable=False)

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )

    # Relationships
    guide: Mapped["User"] = relationship("User", back_populates="guided_tours")
    bookings: Mapped[list["Booking"]] = relationship("Booking", back_populates="tour")


class Booking(Base):
    """Booking entity linking tourists to tours."""

    __tablename__ = "bookings"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, default=uuid.uuid4
    )
    tour_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("tours.id", ondelete="RESTRICT"), nullable=False, index=True
    )
    tourist_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("users.id", ondelete="RESTRICT"), nullable=False, index=True
    )
    status: Mapped[BookingStatus] = mapped_column(
        Enum(BookingStatus, name="booking_status_enum"), default=BookingStatus.PENDING, nullable=False
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )

    # Relationships
    tour: Mapped["Tour"] = relationship("Tour", back_populates="bookings")
    tourist: Mapped["User"] = relationship("User", back_populates="bookings")


class UserConsent(Base):
    """Data Governance: explicit user consent log (e.g. for Geolocation processing)."""

    __tablename__ = "user_consents"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, default=uuid.uuid4
    )
    user_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    consent_type: Mapped[ConsentType] = mapped_column(
        Enum(ConsentType, name="consent_type_enum"), default=ConsentType.GEOLOCATION, nullable=False
    )
    is_granted: Mapped[bool] = mapped_column(Boolean, nullable=False)
    granted_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    revoked_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )

    # Relationships
    user: Mapped["User"] = relationship("User", back_populates="consents")


class AuditLog(Base):
    """Data Governance: tamper-evident immutable audit log of security and data access events."""

    __tablename__ = "audit_logs"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, default=uuid.uuid4
    )
    timestamp: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False, index=True
    )
    event_type: Mapped[str] = mapped_column(String(100), nullable=False, index=True)
    user_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        UUID(as_uuid=True), ForeignKey("users.id", ondelete="SET NULL"), nullable=True, index=True
    )
    action_details: Mapped[dict[str, Any]] = mapped_column(
        JSONB, default=dict, nullable=False
    )
    ip_anonymized: Mapped[str] = mapped_column(String(45), nullable=False)

    # Relationships
    user: Mapped[Optional["User"]] = relationship("User", back_populates="audit_logs")
