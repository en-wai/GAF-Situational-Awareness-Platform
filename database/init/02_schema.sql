-- GAF Operational Awareness Platform (Demo) — core schema.
-- All data in this system is simulated/fictional. See ARCHITECTURE.md.

-- ---------------------------------------------------------------------
-- Reference data: Ghana's 16 administrative regions (public, factual,
-- non-operational geography — safe to define at schema time).
-- ---------------------------------------------------------------------
CREATE TABLE regions (
    id      SERIAL PRIMARY KEY,
    name    VARCHAR(50) UNIQUE NOT NULL,
    capital VARCHAR(50) NOT NULL
);

-- ---------------------------------------------------------------------
-- Users & roles (demo authentication — see SECURITY_NOTES.md, Lesson 16,
-- for why this is NOT sufficient for a real deployment).
-- ---------------------------------------------------------------------
CREATE TABLE users (
    id            SERIAL PRIMARY KEY,
    username      VARCHAR(50) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    full_name     VARCHAR(150) NOT NULL,
    role          VARCHAR(20) NOT NULL
                  CHECK (role IN ('admin', 'army_hq', 'brigade', 'battalion', 'observer')),
    unit          VARCHAR(100),
    is_active     BOOLEAN NOT NULL DEFAULT TRUE,
    created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ---------------------------------------------------------------------
-- Incidents
-- ---------------------------------------------------------------------
CREATE TABLE incidents (
    id                   SERIAL PRIMARY KEY,
    incident_code        VARCHAR(20) UNIQUE NOT NULL,   -- e.g. INC-2026-0001
    title                VARCHAR(200) NOT NULL,
    incident_type        VARCHAR(30) NOT NULL
                         CHECK (incident_type IN (
                             'ambush', 'ied', 'armed_robbery', 'civil_unrest',
                             'smuggling', 'piracy', 'arms_cache',
                             'communal_conflict', 'other'
                         )),
    priority             VARCHAR(10) NOT NULL
                         CHECK (priority IN ('low', 'medium', 'high', 'critical')),
    occurred_at          TIMESTAMPTZ NOT NULL,
    region_id            INTEGER NOT NULL REFERENCES regions(id),
    district             VARCHAR(100),
    location             GEOMETRY(Point, 4326) NOT NULL,
    reporting_unit       VARCHAR(100) NOT NULL,
    narrative            TEXT,
    status               VARCHAR(20) NOT NULL DEFAULT 'open'
                         CHECK (status IN ('open', 'under_review', 'closed')),
    verification_status  VARCHAR(20) NOT NULL DEFAULT 'unverified'
                         CHECK (verification_status IN ('unverified', 'verified', 'false_report')),
    source_reliability   VARCHAR(1) NOT NULL DEFAULT 'C'
                         CHECK (source_reliability IN ('A', 'B', 'C', 'D', 'E', 'F')),
    has_attachments      BOOLEAN NOT NULL DEFAULT FALSE,
    created_by           INTEGER REFERENCES users(id),
    created_at           TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at           TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_incidents_location    ON incidents USING GIST (location);
CREATE INDEX idx_incidents_region      ON incidents (region_id);
CREATE INDEX idx_incidents_type        ON incidents (incident_type);
CREATE INDEX idx_incidents_priority    ON incidents (priority);
CREATE INDEX idx_incidents_occurred_at ON incidents (occurred_at);

-- ---------------------------------------------------------------------
-- Patrols
-- ---------------------------------------------------------------------
CREATE TABLE patrols (
    id             SERIAL PRIMARY KEY,
    patrol_code    VARCHAR(20) UNIQUE NOT NULL,   -- e.g. PTL-2026-0001
    patrol_type    VARCHAR(20) NOT NULL
                   CHECK (patrol_type IN ('foot', 'mobile', 'riverine', 'air')),
    objective      TEXT NOT NULL,
    team_unit      VARCHAR(100) NOT NULL,
    region_id      INTEGER REFERENCES regions(id),
    vehicle        VARCHAR(100),
    status         VARCHAR(20) NOT NULL DEFAULT 'planned'
                   CHECK (status IN ('planned', 'active', 'completed', 'cancelled')),
    start_time     TIMESTAMPTZ NOT NULL,
    end_time       TIMESTAMPTZ,
    report_summary TEXT,
    created_by     INTEGER REFERENCES users(id),
    created_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_patrols_region ON patrols (region_id);
CREATE INDEX idx_patrols_status ON patrols (status);
CREATE INDEX idx_patrols_start_time ON patrols (start_time);

-- Ordered waypoints per patrol. The route line is derived at query time
-- with ST_MakeLine() rather than also stored, to avoid two copies of the
-- same information drifting out of sync.
CREATE TABLE patrol_waypoints (
    id         SERIAL PRIMARY KEY,
    patrol_id  INTEGER NOT NULL REFERENCES patrols(id) ON DELETE CASCADE,
    sequence   INTEGER NOT NULL,
    label      VARCHAR(100),
    location   GEOMETRY(Point, 4326) NOT NULL,
    UNIQUE (patrol_id, sequence)
);

CREATE INDEX idx_patrol_waypoints_location ON patrol_waypoints USING GIST (location);
CREATE INDEX idx_patrol_waypoints_patrol   ON patrol_waypoints (patrol_id);

-- ---------------------------------------------------------------------
-- Facilities & assets (fictional demo locations only)
-- ---------------------------------------------------------------------
CREATE TABLE facilities (
    id            SERIAL PRIMARY KEY,
    name          VARCHAR(150) NOT NULL,
    facility_type VARCHAR(30) NOT NULL
                  CHECK (facility_type IN (
                      'military', 'police', 'hospital', 'bridge',
                      'airstrip', 'district_capital'
                  )),
    region_id     INTEGER REFERENCES regions(id),
    location      GEOMETRY(Point, 4326) NOT NULL,
    description   TEXT
);

CREATE INDEX idx_facilities_location ON facilities USING GIST (location);
CREATE INDEX idx_facilities_type     ON facilities (facility_type);

-- ---------------------------------------------------------------------
-- Audit log — "who did what, when". Populated starting in the auth
-- lesson. See SECURITY_NOTES.md for why this matters.
-- ---------------------------------------------------------------------
CREATE TABLE audit_log (
    id          SERIAL PRIMARY KEY,
    user_id     INTEGER REFERENCES users(id),
    action      VARCHAR(50) NOT NULL,
    entity_type VARCHAR(50),
    entity_id   INTEGER,
    details     JSONB,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_audit_log_user       ON audit_log (user_id);
CREATE INDEX idx_audit_log_created_at ON audit_log (created_at);

-- ---------------------------------------------------------------------
-- Auto-maintain updated_at on change, enforced by the database itself
-- rather than relying on every API code path to remember.
-- ---------------------------------------------------------------------
CREATE OR REPLACE FUNCTION set_updated_at() RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_incidents_updated_at
    BEFORE UPDATE ON incidents
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TRIGGER trg_patrols_updated_at
    BEFORE UPDATE ON patrols
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
