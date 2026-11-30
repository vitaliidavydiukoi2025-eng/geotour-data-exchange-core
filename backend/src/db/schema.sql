-- =============================================================================
-- GeoTour Data Exchange Core: Database Schema DDL
-- Project: GEOTOUR (Course: PIS, Dept: ASU, Lviv Polytechnic)
-- Tasks: GEOTOUR-16 / GEOTOUR-23 (Data Governance, Dual Coordinates, Audit)
-- =============================================================================

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "postgis";

-- -----------------------------------------------------------------------------
-- 1. ENUMS
-- -----------------------------------------------------------------------------
CREATE TYPE user_role_enum AS ENUM ('tourist', 'guide', 'admin');
CREATE TYPE booking_status_enum AS ENUM ('pending', 'confirmed', 'cancelled', 'completed');
CREATE TYPE consent_type_enum AS ENUM ('GEOLOCATION', 'MARKETING', 'DATA_PROCESSING');

-- -----------------------------------------------------------------------------
-- 2. TABLE: users
-- Core identity and RBAC entity
-- -----------------------------------------------------------------------------
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    email VARCHAR(255) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    full_name VARCHAR(255) NOT NULL,
    nickname VARCHAR(100) UNIQUE,
    role user_role_enum NOT NULL DEFAULT 'tourist',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE users IS 'User accounts with Role-Based Access Control (RBAC).';
COMMENT ON COLUMN users.role IS 'Role of the user: tourist, guide, or admin.';

-- -----------------------------------------------------------------------------
-- 3. TABLE: tours
-- Dual coordinate system: Public approximate coordinates for safe search,
-- and private exact coordinates accessible only after confirmed booking.
-- -----------------------------------------------------------------------------
CREATE TABLE tours (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    guide_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    price NUMERIC(10, 2) NOT NULL CHECK (price >= 0),
    duration_hours NUMERIC(4, 1) NOT NULL CHECK (duration_hours > 0),
    is_active BOOLEAN NOT NULL DEFAULT TRUE,

    -- Public approximate coordinates (visible to all users for radius search/Haversine)
    approx_area_name VARCHAR(255) NOT NULL,
    approx_lat DOUBLE PRECISION NOT NULL CHECK (approx_lat >= -90.0 AND approx_lat <= 90.0),
    approx_lon DOUBLE PRECISION NOT NULL CHECK (approx_lon >= -180.0 AND approx_lon <= 180.0),

    -- Private exact coordinates (confidential, disclosed only to booked tourists)
    exact_address VARCHAR(255) NOT NULL,
    exact_lat DOUBLE PRECISION NOT NULL CHECK (exact_lat >= -90.0 AND exact_lat <= 90.0),
    exact_lon DOUBLE PRECISION NOT NULL CHECK (exact_lon >= -180.0 AND exact_lon <= 180.0),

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
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tour_id UUID NOT NULL REFERENCES tours(id) ON DELETE RESTRICT,
    tourist_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    status booking_status_enum NOT NULL DEFAULT 'pending',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE bookings IS 'Bookings linking tourists to tours; grants access to exact tour coordinates when confirmed.';

-- -----------------------------------------------------------------------------
-- 5. TABLE: user_consents
-- Data Governance: GDPR User Consent validation and tracking
-- -----------------------------------------------------------------------------
CREATE TABLE user_consents (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    consent_type consent_type_enum NOT NULL DEFAULT 'GEOLOCATION',
    is_granted BOOLEAN NOT NULL,
    granted_at TIMESTAMPTZ,
    revoked_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE user_consents IS 'Data Governance entity tracking explicit consent grants and revocations.';
COMMENT ON COLUMN user_consents.consent_type IS 'Type of consent (e.g. GEOLOCATION, MARKETING).';
COMMENT ON COLUMN user_consents.is_granted IS 'Current state of consent validity.';

-- -----------------------------------------------------------------------------
-- 6. TABLE: audit_logs
-- Data Governance: Tamper-evident activity audit trail with IP anonymization
-- -----------------------------------------------------------------------------
CREATE TABLE audit_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    timestamp TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    event_type VARCHAR(100) NOT NULL,
    user_id UUID REFERENCES users(id) ON DELETE SET NULL,
    action_details JSONB NOT NULL DEFAULT '{}'::jsonb,
    ip_anonymized VARCHAR(45) NOT NULL
);

COMMENT ON TABLE audit_logs IS 'Audit trail logging all security, consent, and exact-location access events.';
COMMENT ON COLUMN audit_logs.ip_anonymized IS 'GDPR-compliant anonymized client IP (e.g., 192.168.1.xxx).';

-- -----------------------------------------------------------------------------
-- 7. INDEXES
-- Performance optimizations for geosearch, foreign keys, and audit queries
-- -----------------------------------------------------------------------------
CREATE INDEX idx_tours_approx_coords ON tours(approx_lat, approx_lon);
CREATE INDEX idx_tours_guide ON tours(guide_id);
CREATE INDEX idx_bookings_tour_tourist ON bookings(tour_id, tourist_id);
CREATE INDEX idx_bookings_status ON bookings(status);
CREATE INDEX idx_user_consents_lookup ON user_consents(user_id, consent_type, is_granted);
CREATE INDEX idx_audit_logs_event_ts ON audit_logs(event_type, timestamp DESC);
CREATE INDEX idx_audit_logs_details_gin ON audit_logs USING GIN (action_details);
