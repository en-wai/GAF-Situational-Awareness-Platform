# Learning Guide — GAF Operational Awareness Platform

This document is a running course. Each lesson gets an entry here summarizing
what you learned, what you built, and what questions you should be able to
answer afterward. Treat it as your revision notes.

---

## Lesson 1 — Architecture & Tech Stack

**Objective:** Understand the overall shape of the system and why each piece
of the stack was chosen over its alternatives.

**Key concepts:**
- Three-tier architecture: browser (React) → API (FastAPI) → database
  (PostgreSQL/PostGIS).
- The API is the *only* thing allowed to talk to the database — this is the
  core security boundary of the whole system.
- Every technology choice was driven by: fit for a GIS-heavy, data-integrity-
  sensitive application, and an honest security posture for a "no external
  dependency / no data leaves the network" demo.

**What we built:** Top-level project folders (`backend/`, `frontend/`,
`database/init/`), initial documentation (`ARCHITECTURE.md`, `README.md`,
`ROADMAP.md`), and a Docker Compose skeleton with the database service.

**You should be able to answer:**
1. Why can't the browser talk to the database directly?
2. Why was PostGIS chosen over MongoDB or plain MySQL?
3. Why is Leaflet a better fit than Google Maps for this specific demo's
   security posture?

**Checkpoint questions:** see the end of the Lesson 1 chat message.

---

## Lesson 2 — PostgreSQL + PostGIS Schema & Docker Compose

**Objective:** Design a normalized, spatially-aware schema for incidents,
patrols, and facilities, and stand it up as a Dockerized Postgres/PostGIS
service.

**Key concepts:**
- PostGIS extends Postgres with `geometry`/`geography` types and spatial
  functions (`ST_MakeLine`, GiST indexes) so location data can be queried
  efficiently instead of stored as plain lat/long floats.
- `geometry(Point,4326)` was chosen over `geography` for cheaper planar
  math at country scale — the tradeoff is needing `ST_Transform` if precise
  meter-based distance math is ever required.
- `CHECK` constraints instead of native Postgres `ENUM` types, so adding a
  new incident type later doesn't require a schema migration.
- A shared `regions` lookup table keeps incidents/patrols/facilities
  groupable by exact foreign key rather than fuzzy text matching.
- Docker Compose service startup order: extensions → schema → reference
  data, applied automatically via `database/init/*.sql` on first container
  boot.

**What we built:** `docker-compose.yml` (db service only — backend/frontend
stay commented out until Lessons 4/9), `database/init/01_extensions.sql`,
`02_schema.sql`, `03_reference_data.sql`, `DATABASE_SCHEMA.md`, and a `.env`
with demo-only placeholder credentials. Verified by running
`docker compose up -d db` and confirming: the `gaf_oap_db` container reports
healthy, the `postgis` extension (3.4.3) is installed, all 8 tables
(`regions`, `users`, `incidents`, `patrols`, `patrol_waypoints`,
`facilities`, `audit_log`, `spatial_ref_sys`) exist, and all 16 Ghana
regions loaded correctly into the `regions` table.

**You should be able to answer:**
1. Why use `CHECK` constraints instead of native `ENUM` types here?
2. Why is the patrol route line derived at query time instead of stored as
   its own geometry column?
3. Why does `regions` exist as its own table instead of a free-text column
   on `incidents`?

**Checkpoint questions:** see the end of the Lesson 2 chat message.

---

## Lesson 3 — Seed Data

**Objective:** Populate the schema with a realistic, internally-consistent
set of fictional demo data so every later lesson (API, dashboard, map,
reports) has something real to work against.

**Key concepts:**
- Seed data should exercise *every* value of every `CHECK`-constrained
  column at least once (every incident type, priority, status,
  verification status, patrol type/status, facility type) — otherwise a UI
  bug in handling one enum value won't surface until real data hits it.
- Referencing other seeded rows by natural key (`(SELECT id FROM regions
  WHERE name = 'Ashanti')`, `(SELECT id FROM users WHERE username =
  'a.boateng')`) instead of hardcoded IDs keeps the seed file readable and
  resilient to insert-order changes.
- `pgcrypto`'s `crypt()`/`gen_salt('bf')` hashes demo passwords with real
  bcrypt at seed time, so Lesson 5's login flow will work against this data
  immediately instead of needing a re-seed later.
- Docker's `docker-entrypoint-initdb.d` scripts only run once, against an
  *empty* data volume, on first container creation. Adding a new numbered
  script (`04_demo_data.sql`) after the volume already exists doesn't
  re-trigger it — it has to be applied manually (`docker cp` + `psql -f`)
  against the running container, or the volume has to be recreated from
  scratch.

**What we built:** `database/init/04_demo_data.sql` — 8 demo users (one per
role except two each for brigade/battalion/observer), 20 incidents spread
across all 16 regions and all 8 incident types, 8 patrols (mix of
completed/active/planned, covering foot/mobile/riverine/air), 22 ordered
patrol waypoints, and 12 facilities across all 6 facility types. Added
`pgcrypto` to `01_extensions.sql`. Verified by applying the script to the
running `gaf_oap_db` container and confirming row counts, enum coverage,
and that every seeded password hash verifies against the shared demo
password.

**You should be able to answer:**
1. Why seed data by natural key subquery instead of hardcoded numeric IDs?
2. Why does every `CHECK`-constrained value need at least one seeded row?
3. Why didn't just adding `04_demo_data.sql` to `database/init/` get it
   picked up automatically, and what are the two ways to fix that?

**Checkpoint questions:** see the end of the Lesson 3 chat message.

---

## Lesson 4 — FastAPI Project Structure & Health Check

**Objective:** Stand up the backend service itself — a runnable FastAPI app,
wired into Docker Compose, with a health-check endpoint that proves it can
actually reach the database (not just that the process starts).

**Key concepts:**
- Config is read from environment variables via `pydantic-settings`
  (`app/config.py`), not hardcoded — Docker Compose assembles `DATABASE_URL`
  and `SECRET_KEY` from `.env` at compose time and injects them as plain
  env vars into the container.
- SQLAlchemy's **async** engine (`asyncpg` driver) matches FastAPI's async
  request handlers — a sync driver would block the event loop under load.
- The backend never runs `create_all()` or migrations against the schema —
  `database/init/02_schema.sql` remains the single source of truth (see
  Lesson 2); the app only ever queries tables that already exist.
- `docker-compose.yml`'s `depends_on: db: condition: service_healthy` means
  the backend container won't even start until Postgres's own healthcheck
  passes — avoiding a race where the API boots before the DB is ready.
- Mounting `./backend:/app` as a volume plus `uvicorn --reload` gives live
  code reload during development, without rebuilding the image on every
  change — important since Lessons 5-8 will iterate on this backend a lot.

**What we built:** `backend/app/{main,config,database}.py`,
`backend/app/api/health.py`, `backend/Dockerfile`, `backend/.dockerignore`,
`backend/requirements.txt`, the real `backend` service in
`docker-compose.yml` (replacing the commented placeholder), and
`API_DOCS.md`. Verified by building and starting the container and
confirming `GET /health` returns `{"status": "ok", "database": "connected"}`
and `GET /docs` serves the interactive Swagger UI.

**You should be able to answer:**
1. Why does `/health` run a real query instead of just returning `200 OK`
   unconditionally?
2. Why an async SQLAlchemy engine instead of the classic sync one?
3. Why doesn't the backend create or migrate tables itself?

**Checkpoint questions:** see the end of the Lesson 4 chat message.

---

## Lesson 5 — Authentication & Role-Based Access Control

**Objective:** Let a demo user log in and get a token that later endpoints
can use to know *who* they are and *what* they're allowed to do.

**Key concepts:**
- Verifying passwords with Postgres's own `pgcrypto` `crypt()` function
  (instead of a second bcrypt library in Python) means there's exactly one
  hashing implementation in the whole system — the one used to seed users
  in Lesson 3 is the same one that verifies logins.
- The standard OAuth2 "password flow" (`OAuth2PasswordRequestForm`,
  form-encoded `username`/`password`) isn't about OAuth as a protocol here
  — it's used because FastAPI's Swagger UI has a built-in "Authorize"
  button that speaks exactly this flow, so `/docs` becomes a fully clickable
  login-and-test environment for free.
- A JWT proves *who logged in*, not *what they're currently allowed to do*.
  `get_current_user` re-reads the user's row from the database on every
  request instead of trusting the token's embedded role — so revoking a
  user or changing their role takes effect on their very next request,
  instead of waiting up to 8 hours for the token to expire.
- `require_role(*roles)` is a dependency *factory* — it returns a dependency
  customized per-endpoint (e.g. `Depends(require_role("admin",
  "army_hq"))`), so RBAC rules live next to the endpoint they protect
  instead of in a central if/else block that's easy to forget to update.

**What we built:** `backend/app/security.py` (JWT issue/decode),
`backend/app/dependencies.py` (`get_current_user`, `require_role`),
`backend/app/api/auth.py` (`POST /auth/login`, `GET /auth/me`),
`backend/app/schemas/auth.py`. Verified end-to-end: login with a valid demo
user returns a token, `/auth/me` with that token returns the right user,
and three failure paths (wrong password, inactive user, garbage token) all
correctly return `401`.

**You should be able to answer:**
1. Why does `require_role` depend on `get_current_user` re-querying the
   database instead of just checking the role already embedded in the JWT?
2. Why use `pgcrypto`'s `crypt()` instead of a Python bcrypt library?
3. What's the practical difference between "authenticated" (`get_current_user`)
   and "authorized" (`require_role`)?

**Checkpoint questions:** see the end of the Lesson 5 chat message.

---

## Lesson 6 — Incident CRUD API

**Objective:** Build the first real data endpoints — full create/read/
update/delete for incidents, enforced by the RBAC machinery from Lesson 5,
and backed by an actual audit trail.

**Key concepts:**
- Pydantic `Enum`-backed fields (`IncidentType`, `Priority`, etc. in
  `app/schemas/enums.py`) mirror the database's `CHECK` constraints exactly
  — invalid values get rejected with a clear `422` before ever reaching
  SQL, *and* Swagger UI renders them as dropdowns instead of free-text
  boxes, which matters for a form nobody's supposed to be typing raw
  enum strings into.
- `incident_code` is generated server-side (`INC-<year>-<seq>`), never
  accepted from the client — the same reasoning as auto-increment IDs:
  don't let a client dictate an identifier the server is responsible for.
- Dynamic `SET`/`WHERE` clause building in `update_incident`/`list_incidents`
  only interpolates *column names* that come from a fixed, developer-defined
  set (Pydantic model fields, query param names) — never raw user input —
  which is what keeps `f"{key} = :{key}"` safe from SQL injection despite
  looking similar to a classic injection bug.
- `observer` is read-only by design: it's in the roles allowed to `GET`
  but excluded from `WRITE_ROLES`. `DELETE` is even narrower — `admin`
  only — modeled as "everyone who can edit a record can't necessarily
  destroy it."
- Filled the gap from Lesson 5: `DATABASE_SCHEMA.md` always said audit
  logging starts "in the authentication lesson," but Lesson 5 didn't
  actually write to `audit_log`. Lesson 6 added `app/audit.py`'s
  `log_audit()`, used by both `/auth/login` (`LOGIN_SUCCESS`) and every
  incident mutation — each write happens in the *same transaction* as the
  action it records, so an audit entry can never exist without its action
  (or vice versa).

**What we built:** `backend/app/schemas/enums.py`, `backend/app/schemas/
incidents.py`, `backend/app/api/incidents.py` (`GET/POST /incidents`,
`GET/PATCH/DELETE /incidents/{id}`), `backend/app/audit.py`, plus the
retroactive `LOGIN_SUCCESS` audit call in `auth.py`. Verified end-to-end:
listing with filters, geometry round-tripping correctly through
`latitude`/`longitude`, auto-generated incident codes, RBAC blocking a
`brigade` user from deleting (403) while allowing `admin` to (204), a 404
after delete, and every action showing up correctly in `audit_log`
(including the exact changed fields for updates).

**You should be able to answer:**
1. Why is it safe to build `f"{key} = :{key}"` from `fields.items()` here,
   when string-building SQL is usually the textbook injection mistake?
2. Why does `observer` still need `Depends(require_role(...))` on `GET`
   endpoints instead of just `Depends(get_current_user)`?
3. Why record the audit log entry in the same transaction/commit as the
   action, instead of as a separate write afterward?

**Checkpoint questions:** see the end of the Lesson 6 chat message.

---

## Lesson 7 — Patrol CRUD API

**Objective:** Extend the same CRUD/RBAC/audit pattern from Lesson 6 to a
one-to-many relationship — a patrol with an ordered list of waypoints.

**Key concepts:**
- The list endpoint deliberately omits waypoints (`waypoints: []` on every
  row) — fetching every patrol's route on a list view would be an N+1
  query for data nobody's looking at yet. The detail endpoint is where the
  real route shows up.
- Waypoints get their own sub-resource endpoints
  (`POST/DELETE /patrols/{id}/waypoints[/{waypoint_id}]`) rather than being
  folded into the patrol's `PATCH` body — diffing "here's the *entire* new
  waypoint array, figure out what changed" is much messier than "add one"
  / "remove one," especially once a frontend is doing this interactively.
- `ON DELETE CASCADE` (set on `patrol_waypoints.patrol_id` back in Lesson 2)
  means deleting a patrol needs zero application-level cleanup code for its
  waypoints — verified by confirming 0 orphaned waypoint rows after a
  patrol delete.
- Creating a patrol can optionally embed its initial `waypoints` array in
  the same `POST` call — convenient for the common case (planning a patrol
  with its route already known) without forcing a create-then-N-waypoint-
  calls dance every time.

**What we built:** `backend/app/schemas/patrols.py` (`WaypointIn/Out`,
`PatrolCreate/Update/Out`), `PatrolType`/`PatrolStatus` enums, and
`backend/app/api/patrols.py` (`GET/POST /patrols`, `GET/PATCH/DELETE
/patrols/{id}`, `POST/DELETE /patrols/{id}/waypoints[/{waypoint_id}]`).
Verified end-to-end: list/detail against the Lesson 3 seed patrols,
creating a patrol with two embedded waypoints, updating status, adding a
waypoint, a duplicate-sequence rejection (`400`), deleting a waypoint,
RBAC blocking non-admin delete (`403`), and confirming cascade delete left
zero orphaned waypoint rows. Every action shows up correctly in
`audit_log`.

**You should be able to answer:**
1. Why does the list endpoint return `waypoints: []` instead of the real
   route, and where do you actually get the real route?
2. Why are waypoints managed through their own endpoints instead of being
   part of the patrol's `PATCH` body?
3. What would deleting a patrol require, code-wise, if
   `patrol_waypoints.patrol_id` *didn't* have `ON DELETE CASCADE`?

**Checkpoint questions:** see the end of the Lesson 7 chat message.

---

## Lesson 8 — Facilities/Assets API

**Objective:** Round out the backend's data model with the last entity —
facilities — completing the same CRUD/RBAC/audit pattern for a table
that's structurally simpler than incidents or patrols.

**Key concepts:**
- Facilities have no `created_by` and no timestamps in the schema (Lesson
  2) — a deliberate distinction from incidents/patrols. Facilities are
  reference/asset data ("this hospital exists here"), not event/activity
  data ("this happened, reported by this person, at this time"). The API
  reflects that distinction rather than papering over it with columns the
  schema doesn't have.
- With three CRUD routers now sharing the same shape (`WRITE_ROLES`/
  `READ_ROLES` split, dynamic `SET` clause update, lat/lon-together
  validator, audit log on every mutation), the repeated pattern itself
  becomes the thing worth noticing — a good moment to ask whether it's
  *worth* extracting a shared helper yet (see checkpoint question 3).

**What we built:** `FacilityType` enum, `backend/app/schemas/
facilities.py`, `backend/app/api/facilities.py` (`GET/POST /facilities`,
`GET/PATCH/DELETE /facilities/{id}`). Verified end-to-end: listing and
filtering by region/type against the Lesson 3 seed facilities, create,
update, RBAC blocking non-admin delete (`403`), admin delete succeeding,
and every action appearing correctly in `audit_log`.

**You should be able to answer:**
1. Why don't facilities have a `created_by` column, unlike incidents and
   patrols?
2. What's the risk of copy-pasting the CRUD pattern a fourth time (for
   some future entity) without extracting a shared helper — and what's the
   risk of extracting one *too early*, after only three examples?
3. Why does `update_facility`'s dynamic `SET` clause remain safe from SQL
   injection even though it's built with an f-string, same reasoning as
   Lesson 6's incident update?

**Checkpoint questions:** see the end of the Lesson 8 chat message.

---

## Lesson 9 — Frontend Scaffold, Login Page

**Objective:** Stand up the React frontend and prove the full login round
trip works end to end against the real backend, in a real browser — not
just Swagger UI.

**Key concepts:**
- Tailwind CSS v4's Vite plugin (`@tailwindcss/vite`) replaces the old
  `tailwind.config.js` + PostCSS setup from v3 — content detection is
  automatic and the only required change is `@import "tailwindcss";` in
  the main CSS file. Worth knowing which major version a project is on
  before copying older tutorials.
- `AuthContext` persists the JWT in `localStorage` and re-validates it via
  `GET /auth/me` on every app load — so a page refresh doesn't lose the
  session, but a token that's since expired or been invalidated (user
  deactivated) is caught immediately instead of trusting stale client state.
- `ProtectedRoute` redirects to `/login` while `loading` is still resolving
  the stored token, not just when there's no user yet — otherwise a logged-in
  user refreshing the page would flash through the login screen before the
  `/auth/me` check finishes.
- **The bug that mattered most this lesson:** the backend had no CORS
  configuration at all. Every fetch from the frontend (`:5173`) to the API
  (`:8000`) failed silently with `TypeError: Failed to fetch` in the
  browser — and critically, **nothing showed up in the backend's logs**,
  because the browser blocks same-origin-policy-violating requests before
  they'd otherwise complete, meaning "check the server logs" (the usual
  first debugging move) tells you nothing here. Testing only through
  Swagger UI in Lessons 4-8 never would have caught this, since Swagger UI
  is served *from* the API itself — same-origin, no CORS involved. This is
  exactly why "start the dev server and use the feature in a browser"
  matters even when the API already has passing tests: some bugs only
  exist at the boundary between two running services, not inside either
  one. Fixed with `CORSMiddleware` in `app/main.py`, configured via a new
  `CORS_ORIGINS` env var (see `API_DOCS.md`).

**What we built:** `frontend/` scaffolded with Vite's `react-ts` template
plus Tailwind v4 and React Router; `src/api/client.ts` (typed fetch
wrapper), `src/auth/AuthContext.tsx`, `src/routes/ProtectedRoute.tsx`,
`src/pages/LoginPage.tsx`, and a `DashboardPlaceholder.tsx` that just proves
the round trip (real dashboard is Lesson 10). Wired into
`docker-compose.yml` with a dev-mode volume mount (plus an anonymous
`/app/node_modules` volume so the container's own install isn't shadowed
by the host bind mount). Fixed the CORS gap on the backend. Verified in an
actual browser: login with a demo user succeeds and lands on the protected
placeholder page, wrong password shows an inline error, session survives a
full page reload, and logout correctly redirects back to `/login`.

**You should be able to answer:**
1. Why did the missing-CORS bug produce zero backend log lines, unlike
   almost every other kind of request failure?
2. Why does `ProtectedRoute` need a separate `loading` state instead of
   just checking `if (!user) redirect`?
3. Why did seven-plus lessons of testing through Swagger UI never surface
   the CORS bug, when the very first real frontend request hit it
   immediately?

**Checkpoint questions:** see the end of the Lesson 9 chat message.

---

## Lesson 10 — Dashboard Page

**Objective:** Give the frontend a real landing page — KPI stat tiles,
category breakdown charts, and a recent-activity feed — backed by a
purpose-built aggregate endpoint instead of the frontend counting rows
itself.

**Key concepts:**
- `GET /dashboard/summary` runs `GROUP BY` aggregate queries and returns
  *counts*, not raw rows — the frontend never has to fetch every incident
  just to show "20 total, 5 open." This is the same instinct as Lesson 7's
  list-endpoint-skips-waypoints decision: don't ship data nobody's going
  to iterate over.
- Chart color was assigned by the data's *job*, not by habit: incident/
  patrol **status** (workflow stage — open/under_review/closed,
  planned/active/completed/cancelled) got fixed-order **categorical**
  colors, while incident **priority** (an inherent 4-step severity ladder:
  low/medium/high/critical) got the **reserved status palette**
  (good/warning/serious/critical) instead — a direct 1:1 semantic fit that
  categorical colors would have wasted.
- The categorical palette was **validated against this app's actual dark
  surface** (Tailwind `slate-950`, `#020617`), not eyeballed and not left
  at some skill's generic default surface — `scripts/validate_palette.js`
  confirmed the CVD separation and contrast before any bar got painted.
- Category order is **fixed**, never sorted by value — "open" is always
  the same color in the same position whether it has 5 incidents or 0,
  because color identity has to stay stable for a chart to be scannable
  session to session.
- **A real dev-environment bug, not a code bug:** editing frontend files
  didn't hot-reload at all — Docker Desktop on Windows doesn't forward
  filesystem change events into a bind-mounted container, so Vite's
  default watcher (`chokidar`) never fired, and every edit silently needed
  a manual container restart to show up. Fixed with `server.watch.
  usePolling: true` in `vite.config.ts`, confirmed by editing a component
  and watching it hot-reload without a restart.

**What we built:** `backend/app/api/dashboard.py` (`GET /dashboard/
summary`) and `backend/app/schemas/dashboard.py`; on the frontend,
`StatTile`, `HorizontalBarChart` (hand-built, not a charting library, since
these are simple fixed-category count bars), `ActivityFeed`, and
`DashboardPage` replacing Lesson 9's placeholder. Verified in an actual
browser: correct totals, correct bar proportions and colors for all three
breakdowns, and a real, accurately-ordered activity feed (dominated by the
session's own login/CRUD test traffic — genuine data, not a bug).

**You should be able to answer:**
1. Why does incident priority use the status palette while incident status
   uses categorical colors, when both are "4ish categories with counts"?
2. Why was the categorical palette re-validated against `#020617` instead
   of trusting the skill's example validation against its own default
   surface?
3. Why did this bug (files not hot-reloading) only show up now, and not
   during Lesson 9's backend-adjacent frontend work?

**Checkpoint questions:** see the end of the Lesson 10 chat message.

---

## Lesson 11 — Interactive Map

**Objective:** Plot incidents, patrol routes, and facilities on a real map
with Leaflet, with layer toggles and filters, reusing Lesson 10's color
system so the same category reads as the same color everywhere in the app.

**Key concepts:**
- `GET /map/data` bundles all three layers in one call and does **no
  server-side filtering** — a deliberate contrast with the incidents/
  patrols/facilities list endpoints. Those filter server-side because
  they're built to scale past what fits in a browser tab; the map's whole
  dataset is small enough to load once and filter/toggle instantly
  client-side, trading payload size for zero round-trips per checkbox.
- Incidents and facilities render as Leaflet `CircleMarker`s (SVG), not the
  default `L.Marker` with its PNG pin icon — the default marker icon's
  asset paths are a well-known bundler headache (Vite/webpack don't
  resolve Leaflet's relative image imports out of the box). `CircleMarker`
  sidesteps the whole problem and lets marker fill color be set directly
  from the app's own palette.
- Color assignment was extracted into `src/lib/colors.ts` specifically so
  the dashboard's bar charts and the map's markers/routes are guaranteed
  to agree — incident priority uses the same status-palette mapping, and
  incident/patrol status use the same fixed categorical order, in both
  places.
- The layer/filter control panel **doubles as the legend** — every
  checkbox carries the same color swatch used on the map, so the "legend
  always present for ≥2 series" rule is satisfied without a second,
  separate legend box competing for space.

**Two more real bugs, caught only by loading the actual page (not by a
clean `tsc`/`vite build`):**
1. **Stale container dependencies.** `leaflet`/`react-leaflet` were
   installed on the host, which updated `package.json` and the lockfile —
   but the frontend container's `node_modules` lives in a separate
   anonymous Docker volume that isn't rebuilt just because the image is.
   `docker compose up -d --build` alone left the container running its
   *old* `node_modules`, missing the new packages entirely, even after a
   successful rebuild. Fixed with `docker compose up -d --build -V`
   (`-V` / `--renew-anon-volumes` forces Compose to discard and recreate
   anonymous volumes instead of reusing them).
2. **Tiles loaded but stayed invisible.** Network requests for map tiles
   all returned `200`, and the `<img>` elements had `naturalWidth: 256`
   (real pixel data, fully loaded) — but every tile sat at `opacity: 0`
   forever. Leaflet's tile fade-in transition got stuck mid-animation,
   almost certainly from React 19 StrictMode's intentional double-mount
   of effects in development colliding with Leaflet's own DOM/timer
   state (Leaflet wasn't designed for a map instance to be initialized,
   torn down, and reinitialized within milliseconds). Fixed by disabling
   the purely-cosmetic fade animation (`fadeAnimation={false}` on
   `MapContainer`) rather than fighting StrictMode.

**What we built:** `backend/app/api/maps.py` (`GET /map/data`),
`backend/app/schemas/map.py`; on the frontend, `src/lib/colors.ts` (shared
by `DashboardPage` and `MapPage`), `AppHeader` (shared nav, also
retrofitted onto `DashboardPage`), and `MapPage` — a Leaflet map centered
on Ghana with incident/facility markers, patrol route polylines, click
popups, and a combined layer-toggle/filter/legend panel. Verified in an
actual browser: tiles render, all three layers plot at the correct
coordinates, incident and patrol popups show correct data on click, and
the priority filter checkbox correctly hides/shows markers.

**You should be able to answer:**
1. Why does `/map/data` skip server-side filtering when every other list
   endpoint in this API filters server-side?
2. Why `CircleMarker` instead of Leaflet's default marker icon?
3. Why did installing a new npm package on the host not actually reach the
   running container, even after rebuilding the image?

**Checkpoint questions:** see the end of the Lesson 11 chat message.

---

## Lesson 12 — Incident Management UI

**Objective:** A full create/read/update/delete UI for incidents, driven
entirely by the Lesson 6 API, with the frontend mirroring (not
re-implementing) the backend's RBAC rules.

**Key concepts:**
- `GET /regions` (new, small addition this lesson) exists purely because
  every write form needs a region dropdown, and nothing had exposed
  regions over the API before now — a good example of a "supporting"
  endpoint that isn't about any one feature, discovered by actually trying
  to build the form rather than planned upfront.
- `src/lib/roles.ts`'s `canWrite`/`canDelete` are **UX, not security** —
  they hide buttons a user's role would get a `403` for anyway, but the
  real enforcement is still `require_role(...)` server-side (Lesson 6).
  Hiding the delete button for a `brigade` user doesn't protect anything by
  itself; the API would refuse the request regardless.
- One form component (`IncidentFormPage`) serves both `/incidents/new` and
  `/incidents/:id/edit` — `useParams().id` presence is the only branch
  between create and edit mode, avoiding two near-identical forms drifting
  apart over time.
- The list page filters server-side (query params to `GET /incidents`) —
  unlike the map's client-side filtering (Lesson 11) — because incidents
  are meant to scale past what's comfortable to hold in a browser tab all
  at once; pagination only makes sense with server-side filtering too.
- Delete requires an explicit **confirm step** (button becomes "Confirm
  delete" + a "Cancel" appears) rather than a browser `confirm()` dialog —
  keeps the interaction inside React's own state instead of a blocking
  native dialog, and reads more clearly as "are you sure" in context.

**What we built:** `backend/app/api/regions.py` (`GET /regions`); on the
frontend, `src/api/incidents.ts`, `src/lib/roles.ts`, `src/components/
Badge.tsx`, `src/lib/datetimeLocal.ts`, and three pages under `src/pages/
incidents/`: `IncidentsListPage` (filters, pagination, badges),
`IncidentFormPage` (shared create/edit), `IncidentDetailPage` (view, edit
link, delete with confirm step). Verified end-to-end in a real browser:
list + filter + pagination, viewing a seeded incident, editing its status
and confirming the change persisted, creating a new incident (server-
generated code `INC-2026-0021`), and deleting it as `admin` after
confirming `brigade` couldn't see the delete button at all.

**You should be able to answer:**
1. Why do `canWrite`/`canDelete` on the frontend not actually secure
   anything by themselves?
2. Why does `IncidentFormPage` need `useParams().id` to be its *only*
   fork between create and edit, rather than being handed a boolean prop?
3. Why does the incident list filter server-side while the map filters
   client-side, when both are "the same data, filtered by category"?

**Checkpoint questions:** see the end of the Lesson 12 chat message.

---

## Lesson 13 — Patrol Planning UI

**Objective:** Extend the Lesson 12 CRUD-UI pattern to patrols, including
managing the waypoint sub-resource (Lesson 7's `/patrols/{id}/waypoints`)
directly from the patrol detail page.

**Key concepts:**
- The patrol form never touches waypoints — same reasoning as the backend
  (Lesson 7): waypoints are a separate sub-resource with their own add/
  remove endpoints, so the detail page (not the edit form) is where a
  route actually gets built, one waypoint at a time.
- The "next sequence" shown in the add-waypoint field is computed from
  `patrol.waypoints.length + 1` and recalculated after every reload — a
  small UX nicety so the operator doesn't have to mentally track which
  sequence numbers are already taken.

**A real, previously-latent bug found by typing like an actual user
would** (not by using the `form_input` tool, which sets values directly
and never exercises this path): every latitude/longitude field was a
controlled `<input type="number">` that re-parsed `Number(e.target.value)`
on *every keystroke*. Typing a negative coordinate character-by-character
— exactly how a real operator enters a Ghanaian longitude, which is
always negative — hits an intermediate state where the field contains
just `"-"`. That's not a valid number, so the browser's own number-input
value getter reports `""` at that instant, `Number("")` is `0`, and the
controlled input snaps back to `0` *before* the rest of the digits are
typed — silently eating the sign. The result: `-1.3` saved as `1.3`, a
wrong-hemisphere coordinate, with no error anywhere. Fixed by switching
these fields to plain text input (`type="text" inputMode="decimal"`)
backed by local string state, parsed to `Number` only once, at submit
time — never re-coerced mid-edit. Applied to both the incident form
(Lesson 12) and the patrol waypoint form, since both had the identical
latent bug.

**What we built:** `frontend/src/api/patrols.ts`; `PatrolsListPage`,
`PatrolFormPage` (shared create/edit, patrol fields only), and
`PatrolDetailPage` (view, edit/delete, and full waypoint management: list,
add with auto-suggested sequence, remove) under `src/pages/patrols/`.
Verified end-to-end in a real browser: list/filter/pagination, viewing a
seeded patrol's waypoints, adding and removing a waypoint, and — after
finding and fixing the negative-coordinate bug — confirming a waypoint
typed with a real negative longitude saved correctly.

**You should be able to answer:**
1. Why does typing `-1.3` character-by-character into a naively-controlled
   number input lose the minus sign, when setting the same value
   programmatically (e.g. via a test tool) doesn't reveal the bug?
2. Why is the fix "store the raw string, parse once at submit" rather
   than "just use `type='number'` more carefully"?
3. Why don't waypoints get a `PATCH`-style bulk update instead of separate
   add/remove calls?

**Checkpoint questions:** see the end of the Lesson 13 chat message.

---

## Lesson 14 — Reports

**Objective:** Four read-only report views (SITREP, weekly summary, patrol
summary, hotspots) that aggregate existing data server-side rather than
having the frontend re-derive summaries from full record lists.

**Key concepts:**
- **Defaults that match the data, not the wall clock.** Every report
  accepts a date range, but when the caller omits it, the backend defaults
  to the *actual span of the underlying data* (`MIN`/`MAX` of
  `occurred_at` or `start_time`) instead of a naive "last 7 days from
  today." This demo's seed incidents are all dated months before this
  environment's current date — a rolling-window default would render an
  empty, seemingly-broken report the first time anyone opens the page.
  This is a general lesson for any demo/seed-backed system: don't assume
  "recent" data is actually recent relative to wall-clock time.
- Incident **type** (9 values) is treated as a magnitude comparison
  ("which types are most common this period"), not an identity
  distinction — rendered as a single sequential hue rather than forcing 9
  categorical colors past the token ceiling (dataviz skill, `choosing-a-
  form.md`). Priority and status breakdowns, by contrast, reuse the exact
  colors from the Lesson 10 dashboard and Lesson 11 map, so a color means
  the same thing everywhere in the app.
- SITREP's "active patrols" section is deliberately *not* date-filtered —
  "active" is a current state, not a historical event, so it always shows
  what's active right now regardless of which day's SITREP you're viewing.
- Reports are plain aggregate SQL queries (`GROUP BY`, `MIN`/`MAX`), not a
  new abstraction — consistent with every other endpoint in this backend
  (no ORM models, raw parameterized SQL throughout).

**What we built:** `backend/app/api/reports.py` and `backend/app/schemas/
reports.py` (`GET /reports/{sitrep,weekly-summary,patrol-summary,
hotspots}`); `frontend/src/api/reports.ts` and `ReportsPage.tsx` (tabbed
UI, one view per report, each with its own date control(s) that start
populated with the backend's computed defaults). Verified in a real
browser: all four tabs render populated results with correct colors,
counts, and rankings against the Lesson 3 seed data on first load, with no
manual date adjustment needed.

**You should be able to answer:**
1. Why would a "last 7 days" default have made this feature look broken
   the first time someone opened it, and why doesn't the fix generalize to
   "just default it to a wider window"?
2. Why does incident type use a single sequential hue here while incident
   priority and status use the same categorical/status colors as the
   dashboard?
3. Why doesn't the SITREP's active-patrols list get filtered by the
   selected report date?

**Checkpoint questions:** see the end of the Lesson 14 chat message.

---

## Lesson 15 — AI Drafting Placeholder

**Objective:** Demonstrate the UX shape of an "AI-assisted drafting"
feature — structured data in, an editable narrative out — without
actually integrating a real AI/LLM service, honoring the project's
no-external-dependency stance.

**Key concepts:**
- The "AI" here is a plain, deterministic template function
  (`draftSitrepNarrative`) that turns a `SitrepReport` (already fetched
  from Lesson 14's `/reports/sitrep`) into prose using string
  interpolation and a couple of `if` branches for the assessment
  paragraph — no model, no API call, no network request beyond the
  SITREP data itself. This is a legitimate placeholder pattern: it proves
  out the interaction (generate → review → edit → copy) so that swapping
  in a real drafting assistant later is a localized change to one
  function's internals, not a redesign of the page.
- Deliberately built as a **frontend-only** feature reusing existing data,
  rather than a new backend endpoint — turning JSON into prose doesn't
  need a database query, so adding one would just be an unnecessary extra
  network round trip and a backend responsibility that doesn't belong
  there.
- The draft is an editable `<textarea>`, not read-only output — the
  premise is that a human always reviews and can correct anything before
  it's used, never that generated text is authoritative.

**What we built:** `frontend/src/lib/draftSitrep.ts` and
`AiDraftingPage.tsx` — a SITREP date picker, a "Regenerate draft" button,
and an editable draft textarea with a copy-to-clipboard button. Verified
in a real browser: the draft correctly lists that day's incidents and
active patrols in prose, and the rule-based assessment paragraph
correctly escalates to "Elevated threat level" when a critical-priority
incident is present in the selected day's data (tested against
`INC-2026-0018`, confirming the branch logic actually fires, not just
that it compiles).

**You should be able to answer:**
1. Why does this feature need no new backend endpoint, when almost every
   other page in this app talks to one?
2. What would have to change to swap this placeholder for a real AI
   drafting service, and what would *not* have to change?
3. Why is the draft editable rather than a read-only preview?

**Checkpoint questions:** see the end of the Lesson 15 chat message.

---

## Lesson 16 — Security Deep Dive & `SECURITY_NOTES.md`

**Objective:** Actually review the accumulated security-relevant code
(auth, RBAC, CORS, audit logging, SQL construction) rather than write a
generic security document, and fix the one gap worth fixing at this
stage.

**Key concepts:**
- A security document that only lists what's *done* and omits what
  *isn't* is worse than no document — `SECURITY_NOTES.md` names concrete
  gaps (no TLS, no rate limiting on login, JWT in `localStorage`, no audit
  log access tier) alongside what's actually in place, because that's what
  makes the document useful to someone deciding whether to trust the
  system.
- **Re-reading the actual code surfaced one real, fixable gap:** logins
  only ever logged `LOGIN_SUCCESS` — a failed login (wrong password,
  nonexistent username, brute-force attempt) left no trace anywhere in
  `audit_log`, despite the audit infrastructure already existing exactly
  for this. Fixed by logging `LOGIN_FAILURE` (with `user_id` when the
  account exists, `null` plus the attempted username in `details` when it
  doesn't) in the same failure branch, before raising `401`. Verified by
  triggering both a wrong-password and a nonexistent-username failure and
  confirming both landed in `audit_log` correctly.
- The dynamic `SET`/`_counts_by` SQL patterns from Lessons 6-8 and 10 got
  re-examined under an explicit security lens (not just "does it work") —
  confirmed safe because the interpolated identifiers only ever come from
  fixed, developer-defined sources (Pydantic field names, hardcoded
  literals), never from caller input, with the finding written down so a
  future change to either pattern has to consciously re-justify safety
  rather than assume the shape is fine because it was fine once.

**What we built:** `SECURITY_NOTES.md` (data classification, auth,
authorization, input handling/SQL injection review, transport/network,
secrets, audit trail, explicit non-goals, and a prioritized "what would
need to change for real deployment" list); the `LOGIN_FAILURE` audit fix
in `backend/app/api/auth.py`; cross-references added from `README.md` and
`API_DOCS.md`.

**You should be able to answer:**
1. Why was logging only `LOGIN_SUCCESS` (and not `LOGIN_FAILURE`) a real
   gap, not just an inconsistency?
2. Why does storing the JWT in `localStorage` avoid needing CSRF
   protection, and what does that trade-off cost instead?
3. What's the difference between "this SQL pattern is safe" and "this SQL
   pattern is currently safe because of how it's called" — and why does
   `SECURITY_NOTES.md` document the second, more precise claim?

**Checkpoint questions:** see the end of the Lesson 16 chat message.

---

## Lesson 17 — Demo Polish, `DEMO_SCRIPT.md`, Final Walkthrough

**Objective:** Close out the build with a final correctness pass across
every role and every page, and a practical script for actually presenting
this to a non-technical audience.

**Key concepts:**
- The final walkthrough was done as the **`observer` role specifically**,
  not `admin` — every earlier lesson's manual testing happened as a
  write-capable role, so a full read-only pass across every single page
  (dashboard, map, incidents list/detail, patrols list/detail including
  the waypoint form, reports, AI drafting) was the one path that hadn't
  been exercised end-to-end in one session. It passed cleanly — no new
  bugs, which is itself useful signal after five real bugs turned up
  across Lessons 9-13.
- Server-side RBAC was re-verified directly (not just "the button is
  hidden"): an `observer` token was used to attempt `DELETE /incidents/20`
  and `POST /incidents` directly against the API, both correctly returning
  `403`. Confirms the frontend's `canWrite`/`canDelete` (Lesson 12) really
  is UX-only, backed by real server-side enforcement, not the only line of
  defense.
- Also verified the inactive demo account (`r.asante`) is correctly
  rejected at login — `is_active` enforcement (Lesson 5) working as
  designed, not just present in the code.
- `DEMO_SCRIPT.md` leads with the same framing sentence as every other
  doc in this repo ("simulated data only, not accredited, not a
  deployment") — consistency across `README.md`, `ARCHITECTURE.md`, and
  the script itself matters more here than anywhere else, since this is
  the one document meant to be read out loud to people who won't read the
  others.

**What we built:** `DEMO_SCRIPT.md` (framing, an 8-step walkthrough with
suggested talking points, anticipated questions with honest answers) and
updated `README.md`'s status section to reflect a complete build.

**You should be able to answer:**
1. Why was testing as `observer` specifically valuable at this stage, when
   RBAC had already been unit-verified per-lesson as each feature was built?
2. Why does `DEMO_SCRIPT.md` tell the presenter to state the "simulated
   data only" framing *before* anything else, rather than at the end or
   only if asked?
3. Why verify RBAC by calling the API directly with `curl`/`PowerShell`
   *and* by checking the UI, instead of trusting either alone?

**Checkpoint questions:** see the end of the Lesson 17 chat message.

---

*(All 17 lessons complete. This project is done as a teaching build —
see `DEMO_SCRIPT.md` to present it, `SECURITY_NOTES.md` for what would
need to change before it touched anything real.)*
