# Architecture — GAF Operational Awareness Platform (Demo)

> **Status:** MVP / teaching prototype. Not accredited. Not for real operational use.
> See `SECURITY_NOTES.md` for the full threat model (added in the security lesson).

## 1. Purpose of this document

This describes *how the pieces fit together* and *why* they were chosen this way.
It's written so that both a new developer and a non-technical senior officer can
understand the shape of the system.

## 2. One-sentence summary

A browser-based dashboard and map talk to a Python API, which is the only thing
allowed to read/write a PostgreSQL+PostGIS database — all running in Docker
containers on a single host for the demo.

## 3. Component diagram (conceptual)

```
 ┌─────────────────────────┐
 │   React + TypeScript    │   <- Dashboard, Map, Incident/Patrol forms
 │   (Vite dev server /    │
 │    static build)        │
 └────────────┬────────────┘
              │  HTTPS/JSON (REST API calls)
              ▼
 ┌─────────────────────────┐
 │   FastAPI backend        │   <- Auth, validation (Pydantic), business logic,
 │   (Python)                │      role-based access control
 └────────────┬────────────┘
              │  SQL (via SQLAlchemy + GeoAlchemy2)
              ▼
 ┌─────────────────────────┐
 │  PostgreSQL + PostGIS    │   <- Single source of truth: incidents, patrols,
 │  (Docker container)      │      facilities, users, audit log
 └─────────────────────────┘
```

All three components run as separate services under **Docker Compose**, on an
isolated Docker network. Only the frontend (and, during development, the API
docs) are exposed to the host machine's browser.

## 4. Why the browser never talks to the database directly

This is the single most important boundary in the system. The backend is the
only component that:

- Verifies *who* is making a request (authentication).
- Verifies *what* that role is allowed to do (authorisation / RBAC).
- Validates the *shape* of the data (Pydantic schemas) before it's allowed
  anywhere near SQL.

If a browser could query PostgreSQL directly, none of the above would exist —
any user could read or modify any record, and there would be no place to log
"who did what, when" for an audit trail.

## 5. Why each technology was chosen (see chat for full comparison table)

- **React + TypeScript + Vite** — component-based UI, type safety on data
  fields that matter (priority, status, coordinates), fast dev server.
- **FastAPI** — automatic request validation via Pydantic, auto-generated
  OpenAPI docs (feeds `API_DOCS.md`), strong async performance, mature
  PostGIS integration via GeoAlchemy2.
- **PostgreSQL + PostGIS** — relational integrity + industry-standard
  geospatial querying (distance, "within region", route buffering).
- **Leaflet** (MapLibre noted as an alternative) — open-source, self-hostable,
  no external API key/billing/data-sharing dependency.
- **Docker Compose** — one-command reproducible environment for reliable
  demos, and a rough approximation of how real systems are packaged.

## 6. Repository layout

```
GAF SA/
├── README.md              Setup instructions + demo credentials
├── ARCHITECTURE.md         <- you are here
├── LEARNING_GUIDE.md       Course-style walkthrough of every lesson
├── ROADMAP.md              Feature build order / lesson plan
├── SECURITY_NOTES.md        (added in the security lesson)
├── DATABASE_SCHEMA.md       (added in the database lesson)
├── API_DOCS.md               (added once endpoints exist)
├── DEMO_SCRIPT.md            (added near the end)
├── docker-compose.yml       Orchestrates db + backend + frontend
├── .env.example             Template for local environment variables
├── backend/                  FastAPI application (Lesson 4+)
├── frontend/                  React + TS + Vite application (Lesson 9+)
└── database/
    └── init/                 SQL schema + seed data scripts
```

## 7. Data classification note

Every table and field in this system will be tagged conceptually as
**UNCLASSIFIED / SIMULATED DEMO DATA**. This is enforced by *process* (we only
ever write fictional Ghana-based demo data — see `ROADMAP.md` and
`SECURITY_NOTES.md`), not by a technical control, which is an important
limitation to be honest about when presenting this to officers.

## 8. What this architecture explicitly does NOT do

- No live device/personnel tracking.
- No integration with real military systems or feeds.
- No weapons targeting or fires-control functionality.
- No surveillance capability (e.g., no camera/sensor ingestion).
- No claim of security accreditation or production readiness.
- No real AI/LLM integration — the "AI Drafting" page (Lesson 15) composes
  text with deterministic, rule-based templates that run entirely in the
  browser; no external AI service is called and no data leaves the app.
