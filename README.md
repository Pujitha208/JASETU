# JASETU / KshetraSafe

React 19 + Vite frontend prototype for crowd safety and incident coordination at large religious gatherings.

> **This is a prototype.** All incidents, assignments, zones and responder data are simulated. No backend is connected. No real emergency services are contacted.

---

## Table of Contents

- [Quick Start](#quick-start)
- [Environment Setup](#environment-setup)
- [Run Commands](#run-commands)
- [Project Structure](#project-structure)
- [Prototype Scope](#prototype-scope)
- [Demo Guide](#demo-guide)
- [Backend Integration Status](#backend-integration-status)
- [Integration Entry Points](#integration-entry-points)
- [Team Handoff](#team-handoff)

---

## Quick Start

```bash
# 1. Install dependencies
npm install

# 2. Copy the environment template (optional — app works without it in prototype mode)
cp .env.example .env

# 3. Start the development server
npm run dev
```

The app runs at `http://localhost:5173` by default.

---

## Environment Setup

Copy `.env.example` to `.env` and fill in the values after obtaining them from the team's Supabase project:

```
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-public-anon-key
```

**Without these values the app runs in prototype mode.** Authentication is unavailable and the sign-in form reports that Supabase is not configured. All other UI features (Pilgrim form, Admin dashboard, Volunteer dashboard, map) work using in-memory mock data.

**Never put a Supabase service-role key in a `VITE_*` variable.** It would be exposed in the browser bundle.

---

## Run Commands

| Command | Purpose |
|---|---|
| `npm run dev` | Start the Vite development server with HMR |
| `npm run build` | Production build to `dist/` |
| `npm run preview` | Serve the production build locally |
| `npm run lint` | Run oxlint on `src/` |
| `npm run test` | Run the Node built-in test suite |

---

## Project Structure

```
src/
├── app/               # Active app entry — App.jsx and router.jsx
├── components/
│   ├── layout/        # AppShell, MainLayout, Navbar, Header, Sidebar, Footer, ProtectedRoute
│   └── ui/            # Button, Card, Modal, StatusBadge, EmptyState, ErrorState, LoadingState, Input, Select
├── context/           # AuthContext (session), IncidentContext (shared incident state)
├── features/
│   ├── admin/         # Admin dashboard sections + mock data + MapLibre EventMapSection
│   ├── pilgrim/       # IncidentReportForm + mock data
│   └── volunteer/     # VolunteerTaskModal + mock data
├── hooks/             # useAuth, useIncidents
├── lib/               # accessControl, incidentLifecycle, incidentNormalization, incidentValidation,
│                      # prototypeIncidentStore, prototypePersistence, supabase
├── pages/             # LandingPage, LoginPage, PilgrimPage, AdminPage, VolunteerPage, NotFoundPage
├── routes/            # (inactive — see note below)
├── services/          # authService, prototypeIncidentService, prototypeVolunteerService,
│                      # incidentRepository, assignmentRepository, backendReadinessService
└── styles/            # globals.css (Tailwind CSS v4)

tests/
├── accessControl.test.js
├── backendReadiness.test.js
├── incidentNormalization.test.js
├── incidentValidation.test.js
├── prototypeIncidentStore.test.js
└── prototypePersistence.test.js
```

**Inactive files** (retained for git history, not routed or mounted):
- `src/App.jsx` — superseded by `src/app/App.jsx`
- `src/routes/index.jsx` — superseded by `src/app/router.jsx`
- `src/pages/HomePage.jsx` — not routed
- `src/pages/NotFound.jsx` — duplicate of `NotFoundPage.jsx`

---

## Prototype Scope

The following features are **implemented and working**:

- Landing page with feature overview, stats and CTA
- Login form with email/password validation, show/hide password, and error handling
- Session restore and auth-state listener (Supabase Auth — requires `.env` credentials to sign in)
- Protected routes for `/admin` and `/volunteer` (redirects to `/login` if no session)
- **Pilgrim interface:** zone map, zone guidance, simulated facilities, incident report form with full validation
- **Admin dashboard:** KPI cards, zone overview, interactive MapLibre map with zone polygons and incident markers, incident management with search/filter/sort/edit, responder summary, activity log
- **Volunteer dashboard:** task list with acknowledgement, start and complete lifecycle actions
- Shared in-memory incident state across Pilgrim, Admin and Volunteer (persisted to `localStorage` within a session)
- Prototype incident normalization, validation, lifecycle rules and reference uniqueness (all tested)

The following are **not implemented** (pending backend contract approval):

- Real Supabase authentication (UI and service are ready; needs `.env` credentials)
- Incident persistence to a database
- Assignment records, ownership, history
- Role-based authorization
- Realtime incident/assignment updates
- Backend-confirmed transitions and server-side validation

Incident state **resets on hard reload** unless `localStorage` is available.

---

## Demo Guide

### How to demo with authentication

The protected Admin and Volunteer routes (`/admin`, `/volunteer`) require a Supabase session. The recommended way to demo these routes is:

1. Obtain the Supabase project URL and public anon key from the backend developer.
2. Add them to `.env` (copy from `.env.example`).
3. Create a test user in the Supabase Auth dashboard (email/password).
4. Restart the dev server (`npm run dev`).
5. Sign in at `/login` with the test credentials.
6. The session persists in `localStorage` via Supabase Auth — you will stay signed in on reload until you sign out.

### How to demo Pilgrim (no authentication needed)

`/pilgrim` is a public route. No login is required. The incident report form, zone map, zone guidance and facilities are all functional without credentials.

Alternatively, navigate directly to `/admin` or `/volunteer` in development — if you are not signed in you will be redirected to `/login`, which is the expected behaviour.

### Prototype flow

| Route | Description |
|---|---|
| `/` | Landing page — public, no login needed |
| `/pilgrim` | Pilgrim assistance — public, no login needed. Submit a report to see it appear in the Admin dashboard. |
| `/login` | Sign-in form. Requires Supabase credentials to authenticate. |
| `/admin` | Admin dashboard — requires a session. All data is simulated. |
| `/volunteer` | Volunteer operations — requires a session. Use the task list to acknowledge, start and complete incidents. |

### Incident submission flow

1. Open `/pilgrim`.
2. Fill out the incident report form (category, description, location).
3. Submit — the incident is added to the in-memory store with a `PROTOTYPE-*` reference.
4. Open `/admin` — the new incident appears at the top of the Incident Management section.
5. Open `/volunteer` — the incident appears in the task list as awaiting acknowledgement.

---

## Backend Integration Status

The contract freeze gate (`CONTRACT_FREEZE_GATE.md`) is **NOT READY**. No backend contracts are approved.

| Item | Status |
|---|---|
| Supabase client setup | ✅ Ready — `src/lib/supabase.js` |
| Email/password auth service | ✅ Ready — `src/services/authService.js` |
| Session restore and auth listener | ✅ Ready — `src/context/AuthContext.jsx` |
| ProtectedRoute (session-only) | ✅ Ready — `src/components/layout/ProtectedRoute.jsx` |
| Incident contract | ❌ Not approved |
| Incident persistence (read/write) | ❌ Not implemented |
| Assignment contract | ❌ Not approved |
| Assignment persistence | ❌ Not implemented |
| Role model and authorization | ❌ Not approved |
| RLS policies | ❌ Not implemented |
| Realtime subscriptions | ❌ Not implemented |
| Supabase credentials in `.env` | ⚠️ Required from team — not committed |

---

## Integration Entry Points

These are the specific files a backend developer needs to connect once contracts are approved.

### Authentication

**`src/services/authService.js`**
All Supabase Auth calls are here: `signInWithEmailPassword`, `getCurrentSession`, `signOut`, `subscribeToAuthChanges`.
No changes are needed to `AuthContext.jsx` or `useAuth.js` — they consume this service.

**`src/lib/supabase.js`**
Lazy Supabase client creation. Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` to `.env` and the client becomes available automatically.

### Incident persistence

**`src/services/incidentRepository.js`**
Currently throws `IncidentContractNotAvailableError` for all operations.
Replace `listIncidents`, `getIncident`, `createIncident`, and `updateIncidentStatus` with real Supabase queries once the incident contract is approved.

**`src/context/IncidentContext.jsx`**
Once `incidentRepository.js` has real operations, update `IncidentProvider` to load incidents via `listIncidents()` instead of from `SIMULATED_INCIDENTS`, and call `createIncident` / `updateIncidentStatus` on mutations.
The normalization pipeline (`src/lib/incidentNormalization.js`) and lifecycle rules (`src/lib/incidentLifecycle.js`) remain unchanged.

**`src/services/prototypeIncidentService.js`**
Used by `IncidentReportForm` for Pilgrim submissions. Replace the simulated delay and local object construction with a call to `incidentRepository.createIncident()` once the incident contract is approved.

### Assignment persistence

**`src/services/assignmentRepository.js`**
Currently throws `AssignmentContractNotAvailableError` for all operations.
Add real Supabase queries for `listAssignments`, `createAssignment`, `acknowledgeAssignment`, `startAssignment`, `completeAssignment`, `cancelAssignment`, `reassignAssignment`.

**`src/services/prototypeVolunteerService.js`**
Used by `VolunteerPage` to simulate task updates. Replace with calls to `assignmentRepository` operations once the assignment contract is approved.

### Role-aware authorization

**`src/components/layout/ProtectedRoute.jsx`**
Currently checks for a session only. Once the team approves a canonical role model, add a role check here using the session user's metadata or a separate profile query.

### Integration readiness check

**`src/services/backendReadinessService.js`**
Returns the current contract and configuration status. Update the `NOT_APPROVED` values when contracts are finalized.

---

## Team Handoff

### For the backend developer (Partner 2)

Before backend integration can begin, the following must be agreed and documented:

1. **Incident contract** — field names, identifier format, status values, priority values, allowed transitions
2. **Assignment contract** — ownership model, lifecycle statuses, visibility rules, duplicate prevention
3. **Role model** — canonical role names, storage location (JWT claim or profile table), authorization rules
4. **RLS policies** — which authenticated identities may read/write which records
5. **Supabase project** — provide `VITE_SUPABASE_URL` and the public anon key to Member 1

See `CONTRACT_FREEZE_GATE.md` for the full approval checklist.

### For the team

- Run `npm install && npm run dev` to verify the prototype works locally.
- Run `npm test` — 44 tests should pass.
- Run `npm run build` — build should succeed (a chunk-size warning for MapLibre GL is expected and pre-existing).
- The `.env` file is not committed. Copy `.env.example` to `.env` and add project credentials when available.
- Do not commit a Supabase service-role key to any environment variable.

### Prototype reset

Incident state is saved to `localStorage` under the key `jasetu.prototype.incidents.v1`.
To reset to the original mock data, call `resetPrototypeIncidents()` from `useIncidents()`, or clear `localStorage` in the browser developer tools.
