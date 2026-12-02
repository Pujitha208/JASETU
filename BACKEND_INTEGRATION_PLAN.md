# JASETU Backend Integration Plan

This document is an implementation plan only. It does not implement a backend, create a database schema, establish credentials or finalize API, role or permission contracts.

Status labels used below:

- **RECOMMENDED** — preferred practical decision for the current sprint.
- **PROPOSED** — an integration option requiring backend/frontend agreement.
- **NOT YET IMPLEMENTED** — absent from the current frontend or backend.
- **NEEDS TEAM AGREEMENT** — unresolved and not safe to assume.

## Architecture recommendation

**RECOMMENDED:** Use **Supabase** as the single managed backend for authentication, PostgreSQL persistence, storage if needed later, and Realtime for this 15-day sprint.

Reasons:

- A React/Vite client can use Supabase directly for auth and data access.
- It provides PostgreSQL, session handling and Realtime through one service, minimizing infrastructure work for a two-person team.
- It avoids a custom Node/Express API for the MVP while preserving the option to add backend RPC or Edge Functions only for operations that need server-only logic.
- The frontend already has isolated adapters suitable for replacing prototype services.
- Existing requirements are CRUD-oriented: incidents, assignments, zones/facilities and role-aware views.

This recommendation does not approve a final data model or security policy.

## Deployment recommendation

**RECOMMENDED:** Deploy the Vite frontend on a static-hosting platform with SPA fallback routing. Deploy backend services through the managed Supabase project.

**PROPOSED:** Add only frontend-safe environment variables for the Supabase project URL and publishable client key. Keep service-role credentials outside browser code and source control.

## MVP scope

Include for the sprint:

1. Authentication and session restoration.
2. Shared incident persistence.
3. Admin read/update operations.
4. Volunteer assignment and status operations.
5. Pilgrim incident creation.
6. Realtime incident updates, if the agreed table and permission model supports it.
7. Persisted zones/facilities or a controlled static-data fallback.

Defer unless needed for MVP:

- Custom backend API framework.
- Complex microservices.
- Native/mobile application backends.
- Automatic geolocation collection.
- Emergency-service dispatch integration.
- Analytics warehouse.
- IoT ingestion platform.
- Server-side media processing.

## Frontend-to-backend integration mapping

| Current frontend structure | Future backend responsibility | Status |
|---|---|---|
| `IncidentProvider` / `useIncidents` | Replace the temporary React state with an adapter backed by persistent incident reads and mutations | RECOMMENDED, NOT YET IMPLEMENTED |
| `prototypeIncidentStore.js` | Preserve pure duplicate/transition rules as client-side validation only; enforce final transitions server-side | RECOMMENDED |
| `prototypeIncidentService.js` | Replace delayed prototype submission with the agreed incident creation operation | NOT YET IMPLEMENTED |
| `prototypeVolunteerService.js` | Replace with assignment/action operations backed by authorized backend checks | NOT YET IMPLEMENTED |
| `AuthContext.jsx` | Use real session initialization and session-change handling | NOT YET IMPLEMENTED |
| `authService.js` | Implement only the minimum agreed sign-in, session and sign-out operations | NOT YET IMPLEMENTED |
| `ProtectedRoute.jsx` | Keep for UX protection, but require backend authorization for every protected action | RECOMMENDED |
| `/admin` route | Load and update authorized incidents | NOT YET IMPLEMENTED |
| `/volunteer` route | Load assigned incidents and perform supported assignment/status actions | NEEDS TEAM AGREEMENT |
| `/pilgrim` | Submit persistent incident reports without claiming emergency dispatch | NOT YET IMPLEMENTED |
| `IncidentManagementSection.jsx` | Consume server records and call authorized incident mutations | NOT YET IMPLEMENTED |
| `VolunteerTaskModal.jsx` | Preserve UI; replace local adapter with server-confirmed assignment mutations | NOT YET IMPLEMENTED |
| `EventMapSection.jsx` | Load backend-supported incident/zone data and maintain map markers safely | PROPOSED |
| `mockAdminData.js` | Retain only as explicitly named seed/prototype fallback | NOT YET IMPLEMENTED production |
| `mockPilgrimData.js` | Replace or supplement with persistent facility data | NEEDS TEAM AGREEMENT |

## Phased implementation plan

### Phase 1 — Contract and project decisions

**Goal:** Agree the minimum incident, assignment, role and realtime integration boundaries before implementation.

**Likely touched:**
- `FRONTEND_INTEGRATION_READINESS.md`
- `FRONTEND_INTEGRATION_PROPOSAL.md`
- Backend environment/configuration files
- Frontend service interfaces

**Dependencies:** Team agreement on role model, incident fields, status transitions, assignment lifecycle and public/private permissions.

**Risks:**
- Changing names and lifecycle rules after frontend integration starts.
- Implementing role logic only in frontend code.
- Confusing prototype status metadata with persisted assignment state.

**Verification:**
- Team agrees a written MVP contract summary.
- Every status transition and actor role is listed.
- No frontend integration proceeds against an unknown field or table name.

### Phase 2 — Supabase project and authentication foundation

**Goal:** Establish one real authenticated session and restore it consistently.

**Likely touched:**
- `src/services/authService.js`
- `src/context/AuthContext.jsx`
- `src/context/authContext.js`
- `src/hooks/useAuth.js`
- `src/pages/LoginPage.jsx`
- `src/components/layout/ProtectedRoute.jsx`
- `src/app/router.jsx`

**Dependencies:** Final authentication provider setup and role-storage decision.

**Risks:**
- Storing role data in client-editable fields.
- Token/session leakage.
- Protecting routes in React without server authorization.
- Redirect loops during session restoration.

**Verification:**
- Sign-in establishes a real session.
- Session refresh/restoration works.
- Protected routes deny unauthenticated access.
- Unauthorized authenticated users receive an explicit denial.
- Sign-out clears state and prevents further protected navigation.

### Phase 3 — Minimum incident persistence

**Goal:** Replace the temporary incident collection with persisted MVP incident CRUD/read operations.

**Likely touched:**
- `src/context/IncidentContext.jsx`
- `src/hooks/useIncidents.js`
- `src/services/prototypeIncidentService.js`
- `src/pages/AdminPage.jsx`
- `src/features/admin/IncidentManagementSection.jsx`
- `src/features/admin/RecentIncidentsSection.jsx`
- `src/features/pilgrim/IncidentReportForm.jsx`

**Dependencies:** Agreed incident fields, status values, priority values and authorized operations.

**Risks:**
- Divergence between frontend convenience fields and persisted fields.
- Duplicate Pilgrim submissions.
- Admin UI changing invalid statuses.
- Lost updates under concurrent modifications.

**Verification:**
- Pilgrim report creates one persistent record.
- Refreshing/returning loads it.
- Admin sees and updates the record within authorization.
- Invalid status transitions are rejected server-side.
- Duplicate submission protection works.

### Phase 4 — Assignment MVP

**Goal:** Replace volunteer prototype assignment behavior with the smallest agreed assignment model.

**Likely touched:**
- `src/pages/VolunteerPage.jsx`
- `src/features/volunteer/VolunteerTaskModal.jsx`
- `src/services/prototypeVolunteerService.js`
- `src/features/volunteer/mockVolunteerData.js`
- `src/context/IncidentContext.jsx`
- `src/lib/prototypeIncidentStore.js`

**Dependencies:** Assignment ownership, volunteer role/status, allowed actions and reassignment policy.

**Risks:**
- One volunteer accidentally overwriting another assignment.
- Assignment UI without server-side authorization.
- Status transition mismatch across Admin and Volunteer.

**Verification:**
- Eligible volunteer can view only permitted assignments.
- Acknowledge, responding and resolve actions follow agreed transitions.
- Admin and Volunteer receive the same persisted incident state.
- Unauthorized assignment mutation is denied.

### Phase 5 — Zone/facility/map integration

**Goal:** Replace only the static data required for zone/facility/map MVP screens.

**Likely touched:**
- `src/features/admin/mockMapData.js`
- `src/features/admin/EventMapSection.jsx`
- `src/features/admin/ZoneOverviewSection.jsx`
- `src/features/pilgrim/mockPilgrimData.js`
- `src/pages/PilgrimPage.jsx`

**Dependencies:** Agreed zone/facility representations and public read permissions.

**Risks:**
- Storing duplicate geometry in frontend and backend.
- Invalid coordinates breaking MapLibre markers.
- Public map data revealing sensitive locations.
- External OSM/glyph dependency reliability.

**Verification:**
- Polygons and facilities load from the agreed backend or clearly controlled static fallback.
- Missing coordinates are ignored safely.
- Map markers update after authorized incident changes where approved.
- Public users see only approved information.

### Phase 6 — Realtime MVP

**Goal:** Add only the realtime updates needed to keep open incident views consistent.

**Likely touched:**
- Incident provider/adapter.
- Admin incident components.
- Volunteer task data adapter.
- Map incident source.

**Dependencies:** Final incident/assignment realtime scope and authorization.

**Risks:**
- Event duplicates and stale state.
- Realtime subscriptions bypassing UI-visible authorization assumptions.
- Excessive subscriptions.
- Browser reconnect conflicts.

**Verification:**
- An authorized update appears in open views without reload.
- Unauthorized subscribers cannot receive protected updates.
- Duplicate events do not duplicate incidents.
- Disconnect/reconnect recovers current state.

### Phase 7 — Deployment and verification

**Goal:** Deploy a working MVP and verify the complete public/protected flow.

**Likely touched:**
- Vite configuration/deployment settings.
- Supabase project environment.
- README/deployment docs.
- Integration tests.

**Dependencies:** Hosting account, Supabase project and environment values.

**Risks:**
- SPA route fallback missing.
- Secrets exposed in browser assets.
- Different development and production URLs.
- External MapLibre tile or glyph providers failing.

**Verification:**
- Public `/`, `/pilgrim` and `/login` routes work after deployment.
- Protected routes reload correctly.
- Incident CRUD and assignment flows pass end-to-end tests.
- Browser console has no worker setup failures.
- Environment configuration contains no service-role credential.

## Security considerations

### Authentication credentials

- Use backend-managed password/session handling.
- Never store plaintext passwords.
- Do not expose service-role credentials to Vite/browser code.
- Store only publishable configuration values in frontend environment variables.
- Implement sign-out and session restoration.

### Incident contact and location data

- Treat descriptions, phone numbers and coordinates as sensitive operational data.
- Avoid exposing public incident contacts or precise coordinates unless approved.
- Collect optional contact details only for an agreed purpose.
- Keep retention/deletion policy pending team agreement.

### User permissions

- RECOMMENDED: Enforce authorization in backend policies/database functions, not React route checks alone.
- Keep ProtectedRoute as navigation UX, not the security boundary.
- Separate read and mutation capabilities.
- Log unauthorized operations if the backend platform supports it.

### Incident updates

- Validate status transitions server-side.
- Verify incident existence and ownership/assignment server-side.
- Prevent direct status or assignment escalation through client payloads.
- Use server timestamps and authorized actor identity for audit where required.

### Database and service access

- Avoid service-role access from the browser.
- Scope backend permissions to explicit MVP operations.
- Review public reads and write policies before Pilgrim submission is enabled.
- Keep prototype data isolated until production authorization is implemented.

### Map/location data

- Do not expose precise private/internal locations publicly unless approved.
- Respect coordinate precision and retention requirements.
- Keep missing/invalid coordinates from reaching MapLibre marker APIs.
- Do not claim a location is verified unless the system provides that guarantee.

## Backend/frontend responsibilities

### Backend responsibility

- Identity and session validation.
- Authoritative role and permission checks.
- Incident and assignment persistence.
- Status-transition validation.
- Audit/activity timestamps.
- Data privacy and retention policy.
- Zone/facility access control.
- Realtime authorization and event delivery.

### Frontend responsibility

- Collect and validate Pilgrim/Admin/Volunteer input.
- Present loading/error/empty/success states.
- Prevent duplicate UI submissions.
- Maintain the current UX status conventions until contracts are agreed.
- Replace prototype adapters incrementally.
- Avoid displaying protected data or actions it is not authorized to receive.
- Clearly mark prototype versus live data during migration.

## Open decisions requiring team agreement

1. Canonical role names and role-storage mechanism.
2. Incident field names and type representation.
3. Status and priority enum values.
4. Authoritative status-transition rules.
5. Assignment model and reassignment rules.
6. Volunteer eligibility and incident assignment source.
7. Public versus authenticated Pilgrim report submission.
8. Optional contact collection and retention policy.
9. Precise location collection and public visibility.
10. Zone/facility persistence source and update ownership.
11. Realtime scope and fallback behavior.
12. Deployment platform and environment configuration.
13. What should be real MVP scope versus retained prototype/demo functionality.

## Definition of done

Backend integration is complete for MVP when:

- Authentication and session restoration work in development and production.
- Protected routes and all mutations have backend authorization.
- Pilgrim reports persist once and return a confirmed reference.
- Admin can list and update authorized incidents.
- Volunteer can acknowledge and update only eligible assignments.
- Status transitions and assignment metadata stay consistent.
- Page reload restores persisted state.
- The UI does not describe prototype data as live/persisted before it is live/persisted.
- Zones/facilities are controlled data rather than undocumented mock-only assumptions.
- Realtime, if enabled, is authorized and handled without duplicate records.
- No secrets or service credentials are shipped to browser code.
- Deployment fallback and protected routes work after a full reload.
