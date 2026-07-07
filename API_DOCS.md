# API Docs — GAF Operational Awareness Platform (Demo)

Interactive, auto-generated docs (Swagger UI) are always available at
`http://localhost:8000/docs` while the backend container is running —
that's the source of truth for request/response shapes. This file tracks
what exists and why, at a level the auto-generated docs don't cover.

## Endpoints

### `GET /`
Basic liveness/identity check — returns the API name and a pointer to `/docs`.

### `GET /health`
Confirms the API process is up *and* can reach the database (runs
`SELECT 1` through the same connection pool every other endpoint uses).
Intended for Docker healthchecks and quick manual checks, not for clients.

### `POST /auth/login`
Standard OAuth2 password flow (form-encoded `username`/`password`, not
JSON) — this is what makes Swagger UI's built-in "Authorize" button work
out of the box at `/docs`. Returns a JWT bearer token on success. All demo
accounts (see Lesson 3 seed data) share the password `gaf-demo-2026`. Both
successful and failed attempts are audited (`LOGIN_SUCCESS`/
`LOGIN_FAILURE`, the latter added Lesson 16) — see `SECURITY_NOTES.md`.

### `GET /auth/me`
Returns the current user, resolved from the bearer token. Requires
`Authorization: Bearer <token>`.

## Authentication & RBAC (Lesson 5)

- Passwords are verified with Postgres's `pgcrypto` `crypt()` function
  directly in SQL (`app/api/auth.py`) rather than a second Python bcrypt
  implementation — reuses the exact hashing already used to seed demo
  users in Lesson 3, so there's only one hashing scheme to keep in sync.
- `app/security.py` issues/decodes HS256 JWTs (8-hour expiry for a demo
  session) signed with `SECRET_KEY`.
- `app/dependencies.py` exposes `get_current_user` (resolves the bearer
  token to a live DB row, not just the token's claims — so a deactivated
  or role-changed user is rejected immediately) and `require_role(*roles)`,
  a dependency factory later CRUD endpoints (Lessons 6-8) will use to
  restrict actions by role (`admin`, `army_hq`, `brigade`, `battalion`,
  `observer`).

### `GET /incidents`
List incidents, newest `occurred_at` first. Query filters: `region_id`,
`incident_type`, `priority`, `status`, `verification_status` (all optional,
combined with AND), plus `limit`/`offset` pagination. Returns
`{"total": <int>, "items": [...]}`. Requires any authenticated role,
including `observer` (read-only).

### `GET /incidents/{id}`
Single incident by ID, or `404`. Same role requirement as the list endpoint.

### `POST /incidents`
Creates an incident. `incident_code` (e.g. `INC-2026-0021`) is generated
server-side, never client-supplied. Restricted to `admin`, `army_hq`,
`brigade`, `battalion` — `observer` cannot create.

### `PATCH /incidents/{id}`
Partial update — only send the fields you're changing. Same write-role
restriction as create. `latitude`/`longitude` must be supplied together if
either is present (enforced by the schema, not just convention).

### `DELETE /incidents/{id}`
Hard delete. Restricted to `admin` only — this is the one incident action
even `brigade`/`battalion` roles can't do.

### `GET /patrols`
List patrols, newest `start_time` first. Filters: `region_id`,
`patrol_type`, `status`; `limit`/`offset` pagination. List items omit
`waypoints` (returned as `[]`) to avoid an N+1 query per row — fetch the
detail endpoint for the actual route.

### `GET /patrols/{id}`
Single patrol with its full ordered `waypoints` array, or `404`.

### `POST /patrols`
Creates a patrol. `patrol_code` (e.g. `PTL-2026-0009`) is server-generated.
Accepts an optional embedded `waypoints` array to create the route in the
same call. Restricted to `admin`, `army_hq`, `brigade`, `battalion`.

### `PATCH /patrols/{id}`
Partial update of patrol fields only — waypoints are managed through their
own endpoints below, not through this one.

### `DELETE /patrols/{id}`
Hard delete, `admin` only. Waypoints cascade-delete automatically (`ON
DELETE CASCADE` in the schema) — no separate cleanup call needed.

### `POST /patrols/{id}/waypoints`
Adds a single waypoint to an existing patrol. `sequence` must be unique
per patrol (`400` on collision).

### `DELETE /patrols/{id}/waypoints/{waypoint_id}`
Removes a single waypoint.

### `GET /facilities`
List facilities. Filters: `region_id`, `facility_type`; `limit`/`offset`
pagination, ordered by name.

### `GET /facilities/{id}`
Single facility, or `404`.

### `POST /facilities`
Creates a facility. Restricted to `admin`, `army_hq`, `brigade`, `battalion`.
Unlike incidents/patrols, facilities have no code, no `created_by`, and no
timestamps — the schema treats them as reference/asset data, not
event/activity data (see `DATABASE_SCHEMA.md`).

### `PATCH /facilities/{id}`
Partial update; same rules as incidents/patrols for updating `latitude`/
`longitude` together.

### `DELETE /facilities/{id}`
Hard delete, `admin` only.

## Auditing (Lesson 6)

Every login, and every incident/patrol/waypoint/facility create/update/
delete, writes a row to `audit_log` (`LOGIN_SUCCESS`, `CREATE_INCIDENT`,
`UPDATE_INCIDENT`, `DELETE_INCIDENT`, `CREATE_PATROL`, `UPDATE_PATROL`,
`DELETE_PATROL`, `ADD_WAYPOINT`, `DELETE_WAYPOINT`, `CREATE_FACILITY`,
`UPDATE_FACILITY`, `DELETE_FACILITY`) in the same DB transaction as the
action itself, via `app/audit.py`'s `log_audit()`. Update actions record
exactly which fields changed in the `details` JSONB column.

### `GET /dashboard/summary`
Aggregate counts for the dashboard: incident totals by status/priority,
patrol totals by status, facility total, and the 10 most recent
`audit_log` entries (joined with username). Read-only — same role set as
list endpoints, including `observer`. This is a purpose-built aggregate
endpoint rather than the frontend pulling full incident/patrol lists and
counting client-side, so the dashboard doesn't need to fetch and hold
every row just to show a count.

### `GET /map/data`
Bundles everything the map plots — all incidents (with lat/lon), all
patrols (with their full ordered waypoint list), all facilities — in one
call. Same read-role set as the list endpoints. Unlike the incidents/
patrols/facilities list endpoints, this has **no server-side filters**:
the dataset is small enough to load in full and filter/toggle client-side
against data already in memory, trading a slightly larger one-time payload
for zero network round-trips per filter change.

### `GET /regions`
All 16 regions (id, name, capital). Any authenticated role. Static
reference data (Lesson 2/3) — added in Lesson 12 because every write form
(incidents, and later patrols/facilities) needs it for a region dropdown,
and nothing had exposed it via the API until then.

### `GET /reports/sitrep`, `/reports/weekly-summary`, `/reports/patrol-summary`, `/reports/hotspots`
Four read-only report endpoints (Lesson 14), same role set as the list
endpoints. All accept optional date-range query params (`report_date` for
SITREP; `start_date`/`end_date` for the other three). **When omitted, the
default range is the actual span of the data** (`MIN`/`MAX` of the
relevant date column), not a literal "last 7 days from today" — this
demo's seed data is dated months before the environment's wall-clock date,
so a naive rolling-window default would render an empty report on first
load. See `LEARNING_GUIDE.md` Lesson 14.

- `sitrep`: incidents on one day + currently active patrols (regardless of date).
- `weekly-summary`: incident/patrol counts and breakdowns over a range.
- `patrol-summary`: full patrol list (incl. `report_summary`) over a range.
- `hotspots`: incident counts by region over a range, ranked descending, with a per-region priority breakdown.

## CORS (Lesson 9)

The frontend (`http://localhost:5173`) and API (`http://localhost:8000`)
are different origins as far as the browser is concerned, since they're
different ports. `CORSMiddleware` in `app/main.py` allows the origin(s)
listed in the `CORS_ORIGINS` env var (comma-separated; defaults to
`http://localhost:5173`). Without this, every fetch from the frontend to
the API fails silently in the browser with `TypeError: Failed to fetch`
and — easy to miss when debugging — **no corresponding line in the
backend's logs at all**, since the browser blocks the request before it
would otherwise be sent/read. If a future frontend is served from a
different origin, add it to `CORS_ORIGINS`.

## Conventions (established Lesson 4, applies to every future endpoint)

- All request/response bodies are validated Pydantic schemas — no raw dicts.
- The API is the only thing that talks to Postgres (see `ARCHITECTURE.md`
  §4); no endpoint will ever proxy raw SQL from a client.
- Config (`DATABASE_URL`, `SECRET_KEY`) comes from environment variables
  assembled by Docker Compose from `.env` — see `app/config.py`.
- Endpoints that mutate data must depend on `require_role(...)`, not just
  `get_current_user` — being logged in and being *authorized* are different
  checks (see `SECURITY_NOTES.md`, added in the security lesson).
