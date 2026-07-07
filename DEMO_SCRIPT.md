# Demo Script — GAF Operational Awareness Platform (Demo)

A walkthrough for presenting this build to senior officers or other
non-technical stakeholders. Total runtime: ~12-15 minutes plus questions.

> **Before you start:** say the framing sentence below out loud, first,
> before anything else. Everything that follows is easier to receive once
> the audience knows exactly what they're looking at.

## Framing (30 seconds — say this first)

> "Everything you're about to see uses simulated, fictional data — invented
> incidents, invented patrols, invented facilities, in real Ghanaian regions
> but with no connection to any real operation, person, or unit. This is a
> teaching prototype demonstrating what a GIS situational-awareness platform
> could look like. It is not accredited, not connected to any real system,
> and not a deployment candidate as-is."

Keep this framing visible: the login page and every page header already
say "Demo — simulated data only" — point at it once, then move on.

## Setup (do this before the audience arrives)

```bash
docker compose up -d
```

Open `http://localhost:5173` and confirm the login page loads. Have the
credentials table from `README.md` open in a second window/tab — you'll
switch between a couple of the demo accounts during the walkthrough.

## Suggested flow

### 1. Login & roles (1-2 min)

Log in as `a.boateng` (role: `brigade`, password `gaf-demo-2026`).

> "There are five roles — admin, army HQ, brigade, battalion, and
> observer. Observer is read-only by design; the other four can create and
> edit records, but only admin can delete. This isn't just a UI
> convention — the API itself rejects a delete from any role but admin,
> whether or not the button is even visible."

(Optional, if there's time and an interested technical stakeholder in the
room: log out, log in as `d.tetteh`, role `observer`, and point out the
"New incident" button is simply gone — nothing to click because there's
nothing to click.)

### 2. Dashboard (2 min)

Land on `/` after login.

> "This is the operational snapshot: total and open incidents, active
> patrols, facility count, and breakdowns by status and priority. The
> activity feed on the right is a live audit trail — every login and every
> create/update/delete anyone makes shows up here."

### 3. Map (2-3 min)

Click **Map**.

> "Incidents, patrol routes, and facilities, all on one map. Color always
> means the same thing everywhere in this app — priority uses the same red-
> through-green scale on the map as it does on the dashboard charts."

Click an incident marker to show the popup. Toggle a layer or priority
filter checkbox off and on to show the map updates instantly (no server
round-trip — the whole dataset loaded once).

### 4. Incident management (2-3 min)

Click **Incidents**. Point out the filters and pagination.

Click into one incident, then **Edit** — change something small (e.g.
priority), save, and show it reflected immediately on the detail page and
the dashboard chart if you flip back.

> "Every change here is attributed and audited — who did what, and when."

### 5. Patrol planning (1-2 min)

Click **Patrols** → open a patrol with a route. Point out the waypoint
list.

> "A patrol's route is built waypoint by waypoint, and it's the same route
> you just saw drawn on the map."

### 6. Reports (2 min)

Click **Reports**. Walk through the four tabs briefly: SITREP, weekly
summary, patrol summary, hotspots.

> "These aren't static — pick any date or date range and they regenerate
> from the live data underneath."

### 7. AI Drafting (1-2 min) — say the caveat explicitly

Click **AI Drafting**.

> "This composes a SITREP narrative from the same report data you just
> saw — but to be precise: this is **not** a real AI or language model.
> It's rule-based text templating, entirely local, no external service
> call. It's here to show the shape of the feature — generate a draft,
> then a human reviews and edits it before it's ever used — not to claim
> an AI capability that isn't actually built."

Edit a line in the draft textarea to show it's a normal editable field,
not a locked output.

### 8. Security posture (1 min — don't skip this)

> "Two documents back this up if anyone wants the detail: `SECURITY_NOTES.md`
> covers what's actually in place — hashed passwords, role-based access
> enforced server-side, a full audit trail including failed logins — and
> just as importantly, what isn't: no TLS in this local setup, no rate
> limiting on login attempts, and the whole thing runs on simulated data
> only. `ARCHITECTURE.md` covers why each piece of the stack was chosen."

## Anticipated questions (answer honestly, don't overclaim)

**"Is this connected to any real system?"**
No. Nothing in this build talks to any external system, live feed, or
real database. All data originates from one seed script.

**"Could this go live as-is?"**
No — see `SECURITY_NOTES.md` §9 for the specific list of what would need
to change (TLS, rate limiting, secrets management, audit log access
control, and a real data-classification policy, at minimum).

**"Is the AI feature real?"**
No — see the caveat in step 7 above. It's rule-based templating with no
model or external call.

**"Who can see/change what?"**
Five roles, enforced server-side (not just hidden in the UI) — see
`SECURITY_NOTES.md` §3 and `API_DOCS.md` for the exact role-by-endpoint
breakdown.

**"What data is this built on?"**
100% fictional — see `database/init/04_demo_data.sql`. The only real data
in the system is Ghana's 16 administrative region names and capitals
(public, factual, non-operational).

## After the demo

Point interested attendees at `README.md` for setup instructions if they
want to run it themselves, and `LEARNING_GUIDE.md` if they're curious how
it was built, lesson by lesson.
