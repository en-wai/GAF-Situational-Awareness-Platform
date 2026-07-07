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

## Conventions (established Lesson 4, applies to every future endpoint)

- All request/response bodies are validated Pydantic schemas — no raw dicts.
- The API is the only thing that talks to Postgres (see `ARCHITECTURE.md`
  §4); no endpoint will ever proxy raw SQL from a client.
- Config (`DATABASE_URL`, `SECRET_KEY`) comes from environment variables
  assembled by Docker Compose from `.env` — see `app/config.py`.
