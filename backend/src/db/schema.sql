-- =============================================================================
-- GeoTour Data Exchange Core: Database Schema DDL (PostgreSQL + PostGIS)
-- Project: GEOTOUR (Course: PIS, Dept: ASU, Lviv Polytechnic)
-- Synced with SQLAlchemy ORM models (backend/src/models/db_models.py)
-- =============================================================================

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "postgis";

-- -----------------------------------------------------------------------------
-- 1. ENUMS
-- -----------------------------------------------------------------------------
CREATE TYPE user_role_enum AS ENUM ('TOURIST', 'GUIDE', 'ADMIN', 'GOVERNANCE_ADMIN', 'tourist', 'guide', 'admin', 'governance_admin');
CREATE TYPE booking_status_enum AS ENUM ('PENDING', 'CONFIRMED', 'CANCELLED', 'COMPLETED', 'pending', 'confirmed', 'cancelled', 'completed');
CREATE TYPE consent_type_enum AS ENUM ('GEOLOCATION', 'MARKETING', 'DATA_PROCESSING');

-- -----------------------------------------------------------------------------
-- 2. TABLE: users
-- Core identity and RBAC entity
-- -----------------------------------------------------------------------------
CREATE TABLE users (
    id VARCHAR(64) PRIMARY KEY DEFAULT uuid_generate_v4()::text,
    email VARCHAR(255) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    full_name VARCHAR(255) NOT NULL,
    nickname VARCHAR(100) UNIQUE,
    phone VARCHAR(40),
    role user_role_enum NOT NULL DEFAULT 'TOURIST',
    verified BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE users IS 'User accounts with Role-Based Access Control (RBAC).';
COMMENT ON COLUMN users.role IS 'Role of the user: tourist, guide, admin, or governance_admin.';

-- -----------------------------------------------------------------------------
-- 3. TABLE: tours
-- Dual coordinate system: Public approximate coordinates for safe search,
-- and private exact coordinates accessible only after confirmed booking.
-- -----------------------------------------------------------------------------
CREATE TABLE tours (
    id VARCHAR(64) PRIMARY KEY DEFAULT uuid_generate_v4()::text,
    guide_id VARCHAR(64) NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    category VARCHAR(64) NOT NULL DEFAULT 'historical',
    language VARCHAR(16) NOT NULL DEFAULT 'uk',
    city VARCHAR(120) NOT NULL DEFAULT 'Львів',
    price NUMERIC(10, 2) NOT NULL CHECK (price >= 0),
    currency VARCHAR(8) NOT NULL DEFAULT 'UAH',
    duration_hours NUMERIC(4, 1) NOT NULL CHECK (duration_hours > 0),
    max_group_size INTEGER NOT NULL DEFAULT 12 CHECK (max_group_size > 0),
    rating DOUBLE PRECISION NOT NULL DEFAULT 5.0,
    reviews_count INTEGER NOT NULL DEFAULT 0,
    image_url VARCHAR(500),
    is_active BOOLEAN NOT NULL DEFAULT TRUE,

    -- Public approximate coordinates (visible to all users for radius search/Haversine)
    approx_area_name VARCHAR(255) NOT NULL,
    approx_lat DOUBLE PRECISION NOT NULL CHECK (approx_lat >= -90.0 AND approx_lat <= 90.0),
    approx_lon DOUBLE PRECISION NOT NULL CHECK (approx_lon >= -180.0 AND approx_lon <= 180.0),

    -- Private exact coordinates (confidential, disclosed only to booked tourists)
    exact_address VARCHAR(255) NOT NULL,
    exact_lat DOUBLE PRECISION NOT NULL CHECK (exact_lat >= -90.0 AND exact_lat <= 90.0),
    exact_lon DOUBLE PRECISION NOT NULL CHECK (exact_lon >= -180.0 AND exact_lon <= 180.0),
    instructions TEXT,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE tours IS 'Tours with dual-coordinate architecture for privacy-preserving geolocation.';
COMMENT ON COLUMN tours.approx_lat IS 'Public approximate latitude for radius filtering (Haversine).';
COMMENT ON COLUMN tours.exact_lat IS 'Confidential precise latitude revealed only upon confirmed booking.';

-- -----------------------------------------------------------------------------
-- 4. TABLE: bookings
-- Tour reservation lifecycle
-- -----------------------------------------------------------------------------
CREATE TABLE bookings (
    id VARCHAR(64) PRIMARY KEY DEFAULT uuid_generate_v4()::text,
    tour_id VARCHAR(64) NOT NULL REFERENCES tours(id) ON DELETE RESTRICT,
    tourist_id VARCHAR(64) NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    status booking_status_enum NOT NULL DEFAULT 'CONFIRMED',
    participants_count INTEGER NOT NULL DEFAULT 1 CHECK (participants_count > 0),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE bookings IS 'Bookings linking tourists to tours; grants access to exact tour coordinates when confirmed.';

-- -----------------------------------------------------------------------------
-- 5. TABLE: user_consents
-- Data Governance: GDPR User Consent validation and tracking
-- -----------------------------------------------------------------------------
CREATE TABLE user_consents (
    id VARCHAR(64) PRIMARY KEY DEFAULT uuid_generate_v4()::text,
    user_id VARCHAR(64) REFERENCES users(id) ON DELETE CASCADE,
    consent_type consent_type_enum NOT NULL DEFAULT 'GEOLOCATION',
    consent_token VARCHAR(128) UNIQUE,
    policy_version VARCHAR(32) NOT NULL DEFAULT 'v1.0',
    is_granted BOOLEAN NOT NULL,
    granted_at TIMESTAMPTZ,
    revoked_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE user_consents IS 'Data Governance entity tracking explicit consent grants, tokens, and revocations.';

-- -----------------------------------------------------------------------------
-- 6. TABLE: audit_logs
-- Data Governance: Tamper-evident activity audit trail with IP anonymization
-- -----------------------------------------------------------------------------
CREATE TABLE audit_logs (
    id VARCHAR(64) PRIMARY KEY DEFAULT uuid_generate_v4()::text,
    timestamp TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    event_type VARCHAR(100) NOT NULL,
    user_id VARCHAR(64) REFERENCES users(id) ON DELETE SET NULL,
    action_details JSONB NOT NULL DEFAULT '{}'::jsonb,
    ip_anonymized VARCHAR(45) NOT NULL,
    status VARCHAR(24) NOT NULL DEFAULT 'SUCCESS'
);

COMMENT ON TABLE audit_logs IS 'Audit trail logging all security, consent, and exact-location access events.';
COMMENT ON COLUMN audit_logs.ip_anonymized IS 'GDPR-compliant anonymized client IP (e.g., 192.168.1.xxx).';

-- -----------------------------------------------------------------------------
-- 7. INDEXES
-- Performance optimizations for geosearch, foreign keys, and audit queries
-- -----------------------------------------------------------------------------
CREATE INDEX idx_tours_approx_coords ON tours(approx_lat, approx_lon);
CREATE INDEX idx_tours_city ON tours(city);
CREATE INDEX idx_tours_guide ON tours(guide_id);
CREATE INDEX idx_bookings_tour_tourist ON bookings(tour_id, tourist_id);
CREATE INDEX idx_bookings_status ON bookings(status);
CREATE INDEX idx_user_consents_lookup ON user_consents(user_id, consent_type, is_granted);
CREATE INDEX idx_user_consents_token ON user_consents(consent_token);
CREATE INDEX idx_audit_logs_event_ts ON audit_logs(event_type, timestamp DESC);
CREATE INDEX idx_audit_logs_status ON audit_logs(status);
CREATE INDEX idx_audit_logs_details_gin ON audit_logs USING GIN (action_details);