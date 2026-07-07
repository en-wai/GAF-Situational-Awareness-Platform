# Security Notes — GAF Operational Awareness Platform (Demo)

> **Scope:** this document describes the security posture of the demo/
> teaching build as it actually exists in this repository — not an aspirational
> target, not a certification. Every gap below is named on purpose: a security
> document that only lists what's done and omits what isn't is worse than
> no document at all.

## 1. Data classification

Every row in this database is **UNCLASSIFIED / SIMULATED DEMO DATA** — fictional
Ghana-based incidents, patrols, and facilities invented for this teaching build
(see `ROADMAP.md`). The one exception is the `regions` reference table, which is
public, factual Ghanaian administrative geography.

This classification is enforced entirely by **process** (nobody has entered real
operational data — see `database/init/04_demo_data.sql`), **not by any technical
control**. There is nothing in the schema, the API, or the UI that would prevent
a real name, a real location, or real operational detail from being typed into
any field. That's an important limitation to say out loud before presenting this
to anyone: the system has no classification-aware handling, no data-loss
prevention, and no field-level access control tied to sensitivity. If this were
ever extended toward real use, that gap — not any single line of code — is the
first thing that would need to change.

## 2. Authentication

- Passwords are hashed with Postgres's own `pgcrypto` `crypt()`/bcrypt (`blowfish`,
  cost factor from `gen_salt('bf')`'s default) — verified in SQL
  (`backend/app/api/auth.py`), not with a second Python bcrypt implementation.
  One hashing implementation, used both to seed demo accounts (Lesson 3) and to
  verify logins (Lesson 5), so there's nothing to keep in sync.
- Sessions are stateless JWTs (HS256, signed with `SECRET_KEY`), 8-hour expiry.
  There is **no refresh-token flow** — when a token expires, the user simply logs
  in again. For a real deployment this trade-off (long-lived token vs. refresh
  complexity) should be revisited; 8 hours was chosen for "doesn't expire mid-demo,"
  not for a production threat model.
- **Every request re-reads the user's row from the database** (`get_current_user`
  in `backend/app/dependencies.py`) rather than trusting the role/is_active
  embedded in the JWT at issue time. Practical effect: deactivating a user or
  changing their role takes effect on their *very next request* — there is no
  window where a revoked account keeps working until its token happens to expire.
  This is the one place the design is *more* conservative than the minimum viable
  JWT setup, and it's deliberate.
- **Both successful and failed login attempts are audited** (`LOGIN_SUCCESS` /
  `LOGIN_FAILURE` in `audit_log`, added Lessons 5 and 16 respectively). A failed
  attempt records the attempted username even when it doesn't match any real
  account, so a brute-force or credential-stuffing run against this API leaves a
  visible trail. **There is no rate limiting or account lockout** on `/auth/login`
  — the audit trail records an attack in progress, it does not stop one. Adding
  rate limiting (e.g. `slowapi`, or a reverse-proxy-level limit) would be the
  first thing to add before this endpoint ever faced real traffic.
- The frontend stores the JWT in `localStorage` (`frontend/src/api/client.ts`),
  not an `httpOnly` cookie. This was the simpler choice for a demo — it avoids
  needing CSRF protection (no cookie is sent automatically, so there's no
  cross-site request to forge) — but it means **any successful XSS on this
  frontend can read the token directly**. A production system handling anything
  sensitive should move to `httpOnly`, `Secure`, `SameSite` cookies and add CSRF
  protection, rather than keep this trade-off.
- There is no self-service registration, password reset, or password-change
  endpoint. Demo accounts exist only via the seed SQL (`database/init/
  04_demo_data.sql`) and all currently share one password
  (`gaf-demo-2026`, documented in plain sight in `README.md`) — acceptable only
  because the system contains zero real data or real people.

## 3. Authorization (RBAC)

- Every mutating endpoint depends on `require_role(*roles)`
  (`backend/app/dependencies.py`), never on `get_current_user` alone — being
  authenticated and being authorized are two different checks, and every
  `POST`/`PATCH`/`DELETE` in this API declares which roles are actually
  permitted, per-endpoint, right next to the endpoint (see `API_DOCS.md`).
- The frontend hides buttons a user's role can't use (`frontend/src/lib/
  roles.ts`'s `canWrite`/`canDelete`) — this is **UX only**, not a security
  boundary. Hiding a "Delete" button does not, by itself, stop a `brigade` user
  from calling `DELETE /incidents/{id}` directly; `require_role("admin")`
  server-side is what actually stops it. Verified in Lesson 12/13 by confirming
  the API itself returns `403` for the disallowed role, not just that the UI
  hides the control.
- `observer` is the one role with no write access anywhere in the API — a
  deliberate "read-only by design" role, not an oversight (see `LEARNING_GUIDE.md`
  Lesson 6).

## 4. Input handling & SQL injection

- Every endpoint uses SQLAlchemy's `text()` with **bound parameters** for every
  user-supplied *value* — nowhere in this codebase is a request value ever
  interpolated directly into a SQL string.
- A handful of endpoints (`incidents.py`'s `update_incident`, `patrols.py`'s
  `update_patrol`, `facilities.py`'s `update_facility`) build a dynamic
  `SET key1 = :key1, key2 = :key2` clause with an f-string. This looks like the
  textbook injection mistake but isn't one here: the `key`s being interpolated
  come only from `payload.model_dump(exclude_unset=True).items()` — i.e., from a
  fixed, developer-defined set of Pydantic model field names, never from a
  client-controlled string. A request can't introduce a new key; Pydantic drops
  unknown fields before this code ever runs. `dashboard.py`'s `_counts_by(table,
  column)` similarly interpolates identifiers, but is only ever called with
  hardcoded literals from within the same file — **if either pattern is ever
  changed to accept a caller-supplied column/table name, it stops being safe**;
  that would need an explicit allowlist check at that point.
- Every enum-like field (`incident_type`, `priority`, `status`, `patrol_type`,
  `facility_type`, etc.) is validated against a Pydantic `Enum` before it
  reaches SQL — an invalid value is rejected with `422` well before the
  database sees it, and doubles as a documented, closed set of valid values in
  the OpenAPI schema (`/docs`).

## 5. Transport & network

- **No TLS anywhere in this setup.** Frontend, backend, and database all
  communicate over plain HTTP/TCP on `localhost`, appropriate only because
  everything runs on one machine for local development/demo purposes. A real
  deployment needs TLS termination in front of the API and frontend at minimum.
- CORS (`backend/app/main.py`) is an explicit origin allowlist
  (`CORS_ORIGINS` env var, default `http://localhost:5173`) rather than a
  wildcard — see `LEARNING_GUIDE.md` Lesson 9 for the bug this fixed. If a
  deployed frontend is ever served from a different origin, that origin must be
  added explicitly; there is no `allow_origins=["*"]` fallback anywhere.
- The database port (5432) is exposed to the host in `docker-compose.yml`
  ("container-internal only in a real deployment; exposed here for local
  learning/debugging" — see `README.md`). A real deployment would not publish
  this port at all; only the `backend` service should be able to reach `db`.

## 6. Secrets

- `SECRET_KEY` (JWT signing) and the database password are demo-only
  placeholder values in `.env.example`, clearly labeled `DEMO ONLY` in-file.
  The real `.env` is git-ignored (`.gitignore`) and was never committed — see
  the repo's initial commit for confirmation this was handled from the start,
  not retrofitted.
- There is no secret rotation, no secrets manager integration (Vault, AWS
  Secrets Manager, etc.), and no distinction between environments (dev/staging/
  prod) — all out of scope for a single-machine teaching demo, but the first
  three things to add before any real deployment.

## 7. Audit trail

- `audit_log` (schema: `database/init/02_schema.sql`) records `user_id`,
  `action`, `entity_type`, `entity_id`, a JSONB `details` column, and a
  timestamp, for: every login attempt (success and failure, Lessons 5 & 16),
  and every incident/patrol/waypoint/facility create/update/delete (Lessons
  6-8). Update actions record exactly which fields changed.
- Every audit write happens in the **same database transaction** as the action
  it describes (`backend/app/audit.py`'s `log_audit`, called before `db.commit()`
  in every mutating endpoint) — an audit entry can't exist without its action
  actually having happened, and vice versa, because a single commit (or
  rollback) covers both.
- The audit log itself has no separate access-control tier — any authenticated
  user with dashboard access can see the 10 most recent entries via `GET
  /dashboard/summary`, and there's no dedicated "view full audit log" endpoint
  or page at all yet. A real deployment would likely want the full audit log
  restricted to `admin`/`army_hq` and viewable independently of the dashboard.

## 8. What this system explicitly does not attempt

(See also `ARCHITECTURE.md` §8.) No live device/personnel tracking, no real
military system integration, no weapons/fires-control functionality, no
surveillance/sensor ingestion, no real AI/LLM integration (the "AI Drafting"
page is rule-based templating — Lesson 15), and no claim of security
accreditation or production readiness anywhere in this document or the code.

## 9. Summary — what would need to change for any real deployment

In rough priority order: TLS everywhere; move the JWT out of `localStorage`
into an `httpOnly` cookie (+ CSRF protection); rate limiting / account lockout
on `/auth/login`; a real secrets manager instead of `.env` files; don't expose
the database port; restrict the audit log to appropriate roles with its own
view; add a refresh-token flow instead of one long-lived access token; and —
underlying all of it — replace every piece of simulated data with a real data
classification and handling policy before this system touches anything that
isn't fictional.
