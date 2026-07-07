# Database Schema — GAF Operational Awareness Platform (Demo)

All data described here is simulated/fictional demo data (except the
`regions` reference table, which is public Ghanaian administrative
geography). See `ARCHITECTURE.md` for how this fits the wider system and
`SECURITY_NOTES.md` for data-classification and risk notes.

Schema source of truth: `database/init/02_schema.sql`
Seed reference data: `database/init/03_reference_data.sql`
Demo incident/patrol/facility/user data: `database/init/04_demo_data.sql` (Lesson 3).

## Entity overview

```
regions ──┬──< incidents
          ├──< patrols
          └──< facilities

users ──< incidents (created_by)
users ──< patrols (created_by)
users ──< audit_log

patrols ──< patrol_waypoints
```

## Tables

### `regions`
Lookup table for Ghana's 16 administrative regions. Referenced by
incidents, patrols, and facilities so region names are consistent and
groupable (e.g. the dashboard's "incidents by region" chart is a `GROUP BY
region_id`, not a fuzzy text match).

| Column | Type | Notes |
|---|---|---|
| id | SERIAL PK | |
| name | VARCHAR(50) UNIQUE | e.g. "Ashanti" |
| capital | VARCHAR(50) | e.g. "Kumasi" |

### `users`
Demo accounts only. See `SECURITY_NOTES.md` for why this table's design is
appropriate for a demo but not for production authentication.

| Column | Type | Notes |
|---|---|---|
| id | SERIAL PK | |
| username | VARCHAR(50) UNIQUE | |
| password_hash | VARCHAR(255) | Hashed, never plaintext. Demo seed data uses `pgcrypto`'s `crypt()`/bcrypt; the API's own login flow is built in Lesson 5 |
| full_name | VARCHAR(150) | |
| role | VARCHAR(20) | `admin`, `army_hq`, `brigade`, `battalion`, `observer` |
| unit | VARCHAR(100) | Free text for MVP (see note below) |
| is_active | BOOLEAN | |
| created_at | TIMESTAMPTZ | |

### `incidents`

| Column | Type | Notes |
|---|---|---|
| id | SERIAL PK | Internal numeric key |
| incident_code | VARCHAR(20) UNIQUE | Human-readable ID, e.g. `INC-2026-0001` |
| title | VARCHAR(200) | |
| incident_type | VARCHAR(30) | ambush, ied, armed_robbery, civil_unrest, smuggling, piracy, arms_cache, communal_conflict, other |
| priority | VARCHAR(10) | low, medium, high, critical |
| occurred_at | TIMESTAMPTZ | When the incident happened |
| region_id | INTEGER FK → regions | |
| district | VARCHAR(100) | Free text (Ghana districts number 260+; not worth a full lookup table for an MVP) |
| location | GEOMETRY(Point,4326) | Lat/long, WGS84 |
| reporting_unit | VARCHAR(100) | Free text for MVP |
| narrative | TEXT | |
| status | VARCHAR(20) | open, under_review, closed |
| verification_status | VARCHAR(20) | unverified, verified, false_report |
| source_reliability | VARCHAR(1) | A–F, modeled on the NATO Admiralty reliability scale |
| has_attachments | BOOLEAN | Placeholder flag — no real file storage in the MVP |
| created_by | INTEGER FK → users | |
| created_at / updated_at | TIMESTAMPTZ | `updated_at` auto-maintained by trigger |

### `patrols`

| Column | Type | Notes |
|---|---|---|
| id | SERIAL PK | |
| patrol_code | VARCHAR(20) UNIQUE | e.g. `PTL-2026-0001` |
| patrol_type | VARCHAR(20) | foot, mobile, riverine, air |
| objective | TEXT | |
| team_unit | VARCHAR(100) | Free text for MVP |
| region_id | INTEGER FK → regions | |
| vehicle | VARCHAR(100) | |
| status | VARCHAR(20) | planned, active, completed, cancelled |
| start_time / end_time | TIMESTAMPTZ | |
| report_summary | TEXT | Filled in after completion |
| created_by | INTEGER FK → users | |
| created_at / updated_at | TIMESTAMPTZ | |

### `patrol_waypoints`
One row per waypoint, ordered by `sequence`. The full route line for the
map is *derived* at query time with PostGIS's `ST_MakeLine`, not stored
separately — storing it twice would risk the two copies disagreeing.

| Column | Type | Notes |
|---|---|---|
| id | SERIAL PK | |
| patrol_id | INTEGER FK → patrols (CASCADE) | |
| sequence | INTEGER | Order along the route |
| label | VARCHAR(100) | Optional waypoint name |
| location | GEOMETRY(Point,4326) | |

### `facilities`

| Column | Type | Notes |
|---|---|---|
| id | SERIAL PK | |
| name | VARCHAR(150) | Fictional demo name |
| facility_type | VARCHAR(30) | military, police, hospital, bridge, airstrip, district_capital |
| region_id | INTEGER FK → regions | |
| location | GEOMETRY(Point,4326) | |
| description | TEXT | |

### `audit_log`
Populated starting in the authentication lesson. Exists in the schema now
because audit trails should be designed in from the start, not bolted on.

| Column | Type | Notes |
|---|---|---|
| id | SERIAL PK | |
| user_id | INTEGER FK → users | Who performed the action |
| action | VARCHAR(50) | e.g. `CREATE_INCIDENT`, `LOGIN_SUCCESS` |
| entity_type | VARCHAR(50) | e.g. `incident` |
| entity_id | INTEGER | |
| details | JSONB | Free-form context |
| created_at | TIMESTAMPTZ | |

## Design decisions worth remembering

- **`CHECK` constraints over native Postgres `ENUM` types** — easier to
  extend later (e.g. adding a new incident type) without a schema
  migration headache.
- **`geometry(Point,4326)` over `geography`** — cheaper planar math,
  standard for a country-sized area of interest; would need
  `ST_Transform` for precise meter-based distance math.
- **Free-text `unit`/`reporting_unit`/`team_unit` fields instead of a
  normalized `units` table** — a deliberate MVP simplification. A real
  system would normalize this into its own table with a proper unit
  hierarchy (battalion → brigade → HQ) for referential integrity and
  org-chart-aware permissions.
- **GiST indexes on every geometry column** — without these, any
  "what's near this point" map query would scan the whole table.
