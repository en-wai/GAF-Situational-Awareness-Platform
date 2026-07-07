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

Under active, lesson-by-lesson construction. See `ROADMAP.md` for what's
built so far.

## Setup instructions

*(To be completed as each part of the stack comes online — the database and
Docker Compose setup arrives in Lesson 2, the backend in Lesson 4, the
frontend in Lesson 9.)*

Once complete, the intended flow will be:

```bash
cp .env.example .env
docker compose up --build
```

- Frontend: http://localhost:5173
- Backend API docs (Swagger UI): http://localhost:8000/docs
- Database: PostgreSQL/PostGIS on localhost:5432 (container-internal only
  in a real deployment; exposed here for local learning/debugging)

## Demo credentials

*(Added in Lesson 5 once authentication exists. All demo accounts will use
clearly fake passwords documented here in plain sight — this is intentional
and safe because the entire system contains no real data.)*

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
