# GAF Operational Awareness Platform (Demo)

> **This is a teaching / demonstration prototype only.**
> It uses 100% simulated, fictional Ghana-based demo data.
> It contains **no real military data, real locations, classified
> information, real credentials, or live integrations of any kind.**
> It must never be treated as production-ready or accredited software.

## What this is

A demo GIS-style situational awareness platform: a dashboard, an interactive
map, and CRUD tools for fictional incidents, patrols, and facilities — built
as a learning project. See `LEARNING_GUIDE.md` for the full course, and
`ARCHITECTURE.md` for how the system is put together.

## Status

All 17 lessons in `ROADMAP.md` are complete: full-stack app (auth, RBAC,
incident/patrol/facility CRUD, dashboard, interactive map, reports, an
AI-drafting placeholder), documentation, and a security review. See
`LEARNING_GUIDE.md` for the lesson-by-lesson build log and `DEMO_SCRIPT.md`
for a guided walkthrough.

## Setup instructions

```bash
cp .env.example .env
docker compose up --build
```

First run only: the database seed data (`database/init/*.sql`) is applied
automatically by Postgres's own first-boot mechanism, but only against an
*empty* data volume. If you ever recreate the `gaf_oap_db` volume from
scratch this still applies automatically; if you're resuming a volume that
already existed before `04_demo_data.sql` was added, see that file's
comments for how to apply it manually instead.

- Frontend: http://localhost:5173
- Backend API docs (Swagger UI): http://localhost:8000/docs
- Database: PostgreSQL/PostGIS on localhost:5432 (container-internal only
  in a real deployment; exposed here for local learning/debugging)

## Demo credentials

All demo accounts (see `database/init/04_demo_data.sql`, Lesson 3) share the
password below. This is intentional and safe because the entire system
contains no real data — do not reuse this password anywhere real.

| Username | Role | Unit |
|---|---|---|
| `admin_demo` | admin | GAF Headquarters |
| `j.owusu` | army_hq | GAF Headquarters - Operations |
| `a.boateng` | brigade | 2 Infantry Brigade, Kumasi |
| `k.adjei` | brigade | Northern Command Brigade, Tamale |
| `s.appiah` | battalion | 5 Battalion, Sekondi |
| `m.issah` | battalion | 3 Battalion, Wa |
| `d.tetteh` | observer | Regional Coordination Office, Accra |
| `r.asante` | observer *(inactive account)* | Regional Coordination Office, Ho |

Password for all of the above: `gaf-demo-2026`

## Documentation index

| File | Purpose |
|---|---|
| `ARCHITECTURE.md` | How the system is structured and why |
| `LEARNING_GUIDE.md` | The course — one entry per lesson |
| `ROADMAP.md` | Build order / feature checklist |
| `SECURITY_NOTES.md` | Threat model, data classification, risks *(Lesson 16)* |
| `DATABASE_SCHEMA.md` | Table definitions *(Lesson 2-3)* |
| `API_DOCS.md` | Endpoint reference *(from Lesson 4 onward)* |
| `DEMO_SCRIPT.md` | How to present this to senior officers *(Lesson 17)* |

## Security posture (short version)

No classified data. No real operational data. No real credentials. No live
tracking. No weapons targeting. No surveillance functionality. No real
personnel tracking. No deployment claim. **Demo only.**

See `SECURITY_NOTES.md` for the full picture, including the gaps: no TLS, no
rate limiting on login, JWTs in `localStorage` rather than `httpOnly` cookies,
and what would actually need to change before this touched anything real.
