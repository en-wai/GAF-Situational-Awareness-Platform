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
accounts (see Lesson 3 seed data) share the password `gaf-demo-2026`.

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

## Conventions (established Lesson 4, applies to every future endpoint)

- All request/response bodies are validated Pydantic schemas — no raw dicts.
- The API is the only thing that talks to Postgres (see `ARCHITECTURE.md`
  §4); no endpoint will ever proxy raw SQL from a client.
- Config (`DATABASE_URL`, `SECRET_KEY`) comes from environment variables
  assembled by Docker Compose from `.env` — see `app/config.py`.
- Endpoints that mutate data must depend on `require_role(...)`, not just
  `get_current_user` — being logged in and being *authorized* are different
  checks (see `SECURITY_NOTES.md`, added in the security lesson).
