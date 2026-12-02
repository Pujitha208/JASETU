# JASETU Final Backend Architecture Blueprint

**Status:** PROPOSED ARCHITECTURE — NOT APPROVED — NOT IMPLEMENTED

This document describes an implementation-ready planning blueprint for the JASETU backend. It does not approve a schema, role policy, API, migration or Supabase project. No SQL or backend resources are created here.

## 1. Architecture summary

**RECOMMENDED PLATFORM:** Supabase, using Supabase Auth, PostgreSQL, RLS and optional Realtime only after authorization and payload contracts are approved.

### Verified frontend architecture

- React 19 / Vite frontend.
- Browser entry: `src/main.jsx`.
- Active provider nesting: `BrowserRouter -> AuthProvider -> IncidentProvider -> AppRouter`.
- Active public routes: `/`, `/login`, `/pilgrim`.
- Protected routes: `/admin`, `/volunteer`.
- `ProtectedRoute` currently checks session presence only. It is not role authorization.
- Shared in-memory incident state is used by Pilgrim, Admin and Volunteer screens.
- Supabase client exists and authentication code exists, but no production credentials or actual Supabase login test is present.
- Incident persistence, assignment persistence, RLS and Realtime are not implemented.

### Recommended backend shape

- Supabase Auth for identity and sessions.
- PostgreSQL for incident and assignment records.
- Server-side transitions and protected assignment operations through RLS and, for sensitive multi-record operations, database RPC functions.
- Direct table reads for approved narrow list/detail views where RLS is sufficient.
- Realtime only after incident and assignment subscription scope is approved.
- The frontend retains a prototype adapter until each backend adapter is verified.

## 2. Proposed incident contract

### REQUIRED incident fields

The following frontend concepts should be represented, with final names/types approved by the team:

- Stable incident identifier.
- Category/type.
- Description.
- Location name or landmark text.
- Priority/severity.
- Lifecycle status.
- Created timestamp.
- Updated timestamp.
- Reporting identity, if submission is authenticated or ownership is approved.

### OPTIONAL incident fields

- Structured coordinates.
- Zone reference or zone identifier.
- Optional reporter contact.
- Resolution timestamp and resolution summary.
- Public/display reference separate from internal identifier.
- Assignment summary or assignment relationship, preferably through a separate assignment record.

### SERVER-GENERATED fields

- Internal incident identifier.
- Created/updated timestamps.
- Reporter identity when authentication is available.
- Approved public reference if it differs from the internal identifier.
- Resolved timestamp and status transition metadata if backend policy requires them.

### FRONTEND DISPLAY-ONLY fields

- Human-readable relative `time` label.
- Prototype reference labels.
- Assignment presentation labels derived from the assignment relationship.
- Derived active/open KPI values.
- Mock map and responder summaries.

### Existing verified frontend values

Categories:

- Medical assistance.
- Lost person.
- Crowd congestion.
- Route blockage.
- General assistance.

Priorities:

- Critical.
- High.
- Medium.
- Low.

Pilgrim prototype submissions currently assign `Medium` automatically.

Incident statuses:

- `OPEN`.
- `ASSIGNED`.
- `RESPONDING`.
- `RESOLVED`.

The existing frontend displays:

- `OPEN` as Reported.
- `ASSIGNED` as Acknowledged.
- `RESPONDING` as Responding.
- `RESOLVED` as Resolved.

### Existing prototype validation

- Category must be supported.
- Description must be 10–500 normalized characters.
- Location/landmark is required and limited to 200 normalized characters.
- Contact is optional and follows a prototype phone pattern.
- Coordinates are not collected automatically.
- Prototype references are checked against existing frontend IDs/references.

Backend validation must repeat these rules server-side and may add approved policy rules.

### Proposed incident status transitions

Admin prototype:

- `OPEN` → `OPEN`, `ASSIGNED`, `RESPONDING`, `RESOLVED`.
- `ASSIGNED` → `ASSIGNED`, `RESPONDING`, `RESOLVED`.
- `RESPONDING` → `RESPONDING`, `RESOLVED`.
- `RESOLVED` → `RESOLVED`.

Volunteer prototype:

- `OPEN` → `OPEN`, `ASSIGNED`.
- `ASSIGNED` → `ASSIGNED`, `RESPONDING`.
- `RESPONDING` → `RESPONDING`, `RESOLVED`.
- `RESOLVED` → `RESOLVED`.

**UNRESOLVED:** whether direct Admin transitions remain authorized and whether volunteer completion is allowed only with an active assignment.

The backend must be the final transition authority. Frontend lifecycle rules are UX validation only.

## 3. Proposed assignment architecture

### Assignment identity

A future assignment should include:

- Stable assignment identifier.
- Incident identifier.
- Volunteer identity identifier.
- Assigned-by identity.
- Server-generated created timestamp.

### Recommended assignment status model

Proposal:

- `pending`.
- `acknowledged`.
- `in_progress`.
- `completed`.
- `cancelled`.
- `reassigned` or reassignment event history.

This proposal is separate from incident status.

Existing prototype mapping:

- `AVAILABLE` → pending/unassigned or eligible assignment state.
- `PENDING_ACKNOWLEDGEMENT` → pending assignment.
- `ACKNOWLEDGED` → acknowledged.
- `COMPLETED` → completed.
- Existing incident `RESPONDING` corresponds to the proposed in-progress assignment only as a UI mapping, not an automatic database rule.

### Assignment ownership

**PROPOSED:** start with one active assignment owner per incident.

Benefits:

- Simple duplicate prevention.
- Clear volunteer task ownership.
- Easier reassignment and completion authorization.
- Reduced RLS complexity.

**NEEDS TEAM APPROVAL:**

- Whether supporting volunteers are allowed.
- Whether volunteers may accept unassigned incidents.
- Whether reassignment is allowed during in-progress work.
- Whether incident status changes independently from assignment status.

The frontend must not treat `responder` display strings such as `Assigned` or `Available` as identities.

### Duplicate prevention

Recommended backend invariants:

- A stable unique active-assignment constraint per incident for one-owner MVP mode.
- Reassignment closes or changes the previous active assignment atomically.
- Repeated acknowledgement is idempotent or returns a conflict without creating a second assignment.
- Completion/cancellation require the correct current assignment state.

The exact database constraint and concurrency mechanism require team/backend implementation approval.

### Reassignment and history

Recommended behavior:

1. Validate incident and active assignment.
2. Preserve prior assignment record/history.
3. Capture actor and reason.
4. Close/cancel old active assignment.
5. Create new active assignment.
6. Commit atomically.
7. Return final assignment state.

The old and new volunteer must never both own an active assignment.

### Volunteer visibility

**NEEDS TEAM APPROVAL:**

- Owned-only volunteer list.
- Whether an approved dispatch role may see unassigned incidents.
- Whether multiple supporting volunteers may see an incident.
- Whether public incident details expose location/contact fields.

RLS must enforce visibility; frontend filtering is not security.

### Assignment timestamps

Future server-generated values:

- `assigned_at`.
- `acknowledged_at`.
- `started_at`.
- `completed_at`.
- `cancelled_at`.

Reassignment history should retain event timestamps and reason metadata.

## 4. Roles and access control

### Minimum proposed roles

These are proposals, not approved identities:

- **Pilgrim/reporter:** may submit approved reports and, if approved, view permitted own/public information.
- **Volunteer:** may view owned or approved eligible assignments and act only on permitted assignment lifecycle operations.
- **Admin:** may read operational incidents and perform approved assignment/status operations.

**UNRESOLVED:** canonical role names, role storage, assignment authority and whether a separate responder/staff role is needed.

### Authentication assumptions

- Supabase Auth is the intended identity provider.
- Protected frontend routes require a session only.
- Backend mutations must not rely on frontend route or button state.
- Session restoration and logout should remain usable when Supabase configuration is absent.

### Authorization boundaries

- Pilgrim incident creation permission must be explicit.
- Incident reads must distinguish public, own, assigned and operational scope.
- Incident status updates require approved status-transition permission.
- Assignment creation/reassignment requires approved dispatch/admin capability.
- Assignment acknowledgement/start/complete/cancel requires owner or approved-role authorization.
- Contact/location data requires field-level visibility decisions.

### RLS philosophy

Prefer server-authorized database operations and narrow RLS policies:

- Deny by default.
- Scope reads to the authenticated identity or approved role.
- Scope volunteer assignment mutations to the active owner or approved role.
- Never rely on a user-controlled role field alone.
- Use server functions/RPC for operations that must validate multiple tables or maintain consistency.

Frontend route protection is never a security boundary.

## 5. Proposed database design

This is conceptual and must not be treated as SQL or an approved migration.

### PROPOSED entity: Incident

Possible fields:

- Internal incident identifier.
- Public/display reference.
- Category/type.
- Description.
- Zone/reference.
- Location name/landmark.
- Optional coordinates.
- Priority.
- Status.
- Reporter identity, if submissions are authenticated.
- Optional contact value, if approved.
- Created timestamp.
- Updated timestamp.
- Resolved timestamp.
- Optional resolution notes/summary.

### PROPOSED entity: Assignment

Possible fields:

- Assignment identifier.
- Incident relationship.
- Volunteer/assignee identity relationship.
- Assigned-by identity.
- Assignment status.
- Assigned timestamp.
- Acknowledged timestamp.
- Started timestamp.
- Completed timestamp.
- Cancelled timestamp.
- Optional reassignment reason/metadata.

### PROPOSED entity: Assignment history/event

Possible fields:

- History/event identifier.
- Assignment identifier.
- Incident identifier.
- Volunteer identity.
- Acting identity.
- Previous state.
- New state.
- Event timestamp.
- Optional reason.

### OPTIONAL profile/role structure

Use a profile/role structure only after the team approves role storage and authority.

Possible purpose:

- User display identity.
- Volunteer/operational membership.
- Backend/authorization role lookup.

Do not infer role claims or table names here.

### Proposed constraints

- Stable incident primary identifier.
- Stable assignment primary identifier.
- Assignment incident relationship required.
- Assignment owner required for active assignment.
- Allowed incident and assignment statuses enforced.
- Server timestamp defaults.
- Optional unique active-assignment constraint if one-owner MVP is approved.
- Foreign-key relationships with explicit delete/reassignment policy.

### Proposed indexes

- Incident status and created timestamp.
- Incident zone/location lookup.
- Assignment incident lookup.
- Active assignment owner lookup.
- Assignment owner/status lookup.
- Assignment history assignment lookup.

Index details remain proposal-only.

## 6. Supabase security blueprint

### Authentication

- Supabase Auth sessions remain the frontend identity mechanism.
- Session restoration and auth listener are existing frontend behaviors.
- Role/authorization lookup must be server-controlled or backed by agreed authoritative metadata.
- Logout must clear frontend state and optionally revoke server session.

### Authorization

- Route guards do not replace RLS or RPC authorization.
- Admin operations must verify server-side capability.
- Volunteer assignment operations must verify active assignment ownership.
- Incident status transitions must validate allowed from/to states server-side.
- Contact and location fields require privacy policy before exposure.

### Server-side validation

Backend validation should repeat or replace frontend-only validation:

- Supported category.
- Supported priority.
- Description limits.
- Location limits.
- Optional contact format/consent.
- Duplicate report rules.
- Incident status transition rules.
- Assignment state and ownership rules.

### Sensitive assignment/status operations

Prefer Supabase RPC/database functions for operations that must atomically:

- Assign/reassign/cancel.
- Acknowledge/start/complete.
- Update incident status.
- Preserve assignment history.
- Prevent duplicate active assignment.

Direct table mutations may be suitable only for operations with narrow RLS and no multi-record invariants.

### Secret handling

- Public frontend key or publishable key only in Vite environment variables.
- No service-role key in frontend source, Vite variables, logs or browser bundles.
- Server-only credentials remain outside the frontend.

### Realtime

No Realtime implementation is currently proposed for initial persistence MVP.

If later enabled:

- Define authorized incident/assignment channels.
- Avoid subscribing public clients to private contact/location data.
- Use event authorization and reconnect/reconcile behavior.
- Treat the initial fetch as source of truth and Realtime as incremental updates.

## 7. Safe integration sequence

### Phase 1 — Contract freeze

**Acceptance:** Incident, assignment, role, timestamp and visibility decisions are written and approved.

### Phase 2 — Authentication and identity foundation

**Acceptance:** Real session restore, logout and protected-route behavior are tested with an approved project. No role authorization is invented.

### Phase 3 — Minimum incident schema and read operations

**Acceptance:** Agreed incident fields can be read safely and missing/empty/error states work in the UI.

### Phase 4 — Incident creation

**Acceptance:** Pilgrim submission creates one server record, returns a stable result, and rejects invalid/deduplicated submissions consistently.

### Phase 5 — Incident status operations

**Acceptance:** Server-side transitions enforce approved rules and Admin/role access.

### Phase 6 — Assignment schema and operations

**Acceptance:** One approved assignment model supports create, acknowledge, start, complete and approved reassignment/cancellation.

### Phase 7 — Volunteer task reads

**Acceptance:** Volunteers receive only owned/approved eligible assignments; unauthorized users receive no protected assignment data.

### Phase 8 — Frontend adapter replacement

**Acceptance:** Prototype incident and volunteer services are replaced without UI redesign; loading/error/empty/success states remain accurate.

### Phase 9 — Testing and deployment

**Acceptance:** Unit, integration and browser verification cover session, incident, assignment, RLS, responsive UI and reload behavior.

Realtime remains a later optional phase unless explicit contract approval exists.

## 8. Proposed operation contract

### Fetch incidents

- Input: optional filters, sorting and pagination.
- Output: approved incident collection/page.
- Authorization: approved incident read scope.
- Errors: unauthenticated, forbidden, invalid filter, unavailable project.

### Create/report incident

- Input: category, description, location, optional contact and optional coordinates if approved.
- Output: stable incident/public reference or confirmed mutation result.
- Authorization: approved report submission policy.
- Errors: validation, duplicate/deduplication conflict, forbidden, network/server failure.

### Fetch incident detail

- Input: incident identifier.
- Output: approved incident detail and assignment summary if permitted.
- Authorization: read scope.
- Errors: not found, forbidden, invalid identifier.

### Update incident status

- Input: incident identifier, target status and expected current state.
- Output: updated incident/status.
- Authorization: approved status transition role and server rule.
- Errors: invalid transition, stale state, forbidden, not found.

### Create assignment

- Input: incident identifier and approved volunteer identity if assigned by dispatch.
- Output: assignment state and incident relationship.
- Authorization: approved assigner capability.
- Errors: duplicate active assignment, incident unavailable, invalid owner, forbidden.

### Fetch volunteer assignments

- Input: authenticated identity/filter/pagination.
- Output: owned/approved eligible assignments.
- Authorization: assignment owner or approved dispatch role.
- Errors: forbidden, invalid filter, unavailable project.

### Acknowledge assignment

- Input: assignment identifier and expected state.
- Output: acknowledged assignment, optional incident status result.
- Authorization: active owner or approved role.
- Errors: not owner, already acknowledged, cancelled/completed, stale state.

### Start assignment

- Input: assignment identifier and expected state.
- Output: in-progress assignment and optional incident status.
- Authorization: active owner or approved role.
- Errors: not acknowledged, forbidden, already started, stale state.

### Complete assignment

- Input: assignment identifier and expected state.
- Output: completed assignment and optional incident status.
- Authorization: active owner or approved role.
- Errors: not in progress, already completed, forbidden, stale incident state.

### Reassign/cancel assignment

- Input: assignment identifier, target/reason/expected state.
- Output: final assignment state and history event if approved.
- Authorization: approved role/owner policy.
- Errors: not active, duplicate owner, forbidden, invalid state, stale state.

## 9. Risks and unresolved decisions

### Business policy

- Whether Pilgrim submission requires authentication.
- Which incident status transitions are valid by role.
- Whether one or multiple volunteers may own an incident.
- Whether reassignment/cancellation is allowed during active response.
- Whether an assignment completion automatically resolves an incident.
- Contact and precise-location privacy/retention rules.

### Security

- Role storage and role source.
- RLS policy design.
- Assignment ownership enforcement.
- Status mutation authorization.
- Public incident visibility.
- Service-role isolation.

### Technical

- Canonical identifier and field names.
- Status/priority/category storage representation.
- Zone and coordinate representation.
- Timestamp format and audit history.
- Unique active assignment enforcement.
- Concurrent reassignment and acknowledgement handling.
- Realtime subscription scope.

### Integration

- Frontend adapter mapping between prototype and backend fields.
- Local prototype fallback policy.
- Reload/pagination/reconciliation behavior.
- Error-message consistency.
- Supabase client environment availability.
- Live connectivity is not verified without project credentials.

## 10. Definition of implementation readiness

Implementation should begin only after:

- Incident identity/fields/status/priority are approved.
- Assignment ownership/status/history are approved.
- Role names and authorization policies are approved.
- RLS scope and sensitive-field visibility are approved.
- Database entities/constraints/indexes are approved.
- Operation inputs/outputs/error cases are approved.
- Frontend adapter behavior and prototype fallback policy are approved.

Until those decisions exist, the frontend should remain prototype-first and explicitly simulated.

## 11. Recommended next implementation task

**Next task:** obtain team approval and implement a minimal incident read/create foundation only, after the incident identifier, fields, status, priority, location and submission policy are approved.

Do not begin assignment persistence or realtime in the same phase.
