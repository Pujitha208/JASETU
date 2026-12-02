# JASETU Contract Freeze Gate

**Document status:** Review gate — implementation is not approved.

Labels:

- **VERIFIED** — confirmed from current source behavior.
- **PROPOSED** — recommended direction in existing project documents.
- **UNRESOLVED** — no team approval or backend contract exists.
- **NOT IMPLEMENTED** — no backend/database behavior exists.

## A. Current Contract Status

### Verified existing frontend behaviour

- React/Vite prototype with Pilgrim, Admin and Volunteer interfaces.
- Shared browser-memory incident collection through `IncidentProvider`.
- Prototype incident creation by Pilgrim.
- Admin incident search, filtering, detail and local status/responder updates.
- Volunteer local acknowledgement, start and completion actions.
- Incident lifecycle values `OPEN`, `ASSIGNED`, `RESPONDING`, `RESOLVED`.
- Admin prototype transitions permit same-status updates and direct `OPEN` to `RESPONDING`/`RESOLVED` transitions.
- Volunteer prototype transitions are linear: `OPEN` → `ASSIGNED` → `RESPONDING` → `RESOLVED`.
- Supabase client foundation exists with missing-config-safe behavior.
- Supabase email/password authentication service is implemented; no real project credentials or login test are present.
- ProtectedRoute requires a session but does not establish role authorization.
- Unit tests cover access behavior, normalization, validation and lifecycle rules.

### Proposed backend contracts

- Persist incidents and assignments through a future Supabase/PostgreSQL backend.
- Add assignment ownership and history separately from incident status.
- Add server-generated timestamps and stable identifiers.
- Add role-aware access and RLS.
- Add Supabase operations for incident and assignment CRUD/lifecycle actions.

### Awaiting approval

- Canonical incident and assignment field names.
- Canonical status names/casing.
- Volunteer identity and role storage.
- Assignment ownership and visibility.
- Reassignment/cancellation rules.
- RLS and permissions.
- Database entities and constraints.
- API/Supabase operation contracts.
- Environment/deployment configuration.

## B. Incident Contract Freeze Table

| Item | Current state | Proposed decision | Approval status | Impact if unresolved |
|---|---|---|---|---|
| Incident identifier | Mock `INC-*` or prototype `PROTOTYPE-*`; frontend `id` | Use stable backend identifier; keep prototype references separate until mapped | UNRESOLVED | No safe persistence or public-reference mapping |
| Incident fields | `id`, `type`, `zone`, `locationName`, `coordinates`, `priority`, `status`, `responder`, `time`, `description`, `contact`, `prototypeReference`, `assignmentStatus`, optional timestamps | Normalize an approved view model through a frontend adapter | PROPOSED / UNRESOLVED names | Backend mismatch and duplicate field representations |
| Category | Five existing Pilgrim/mock categories | Keep existing supported categories pending approval | PROPOSED | Unknown-category validation and UI filtering decisions |
| Priority | `Critical`, `High`, `Medium`, `Low`; Pilgrim defaults to `Medium` | Keep existing values initially if approved | PROPOSED | Backend enum/reference mismatch |
| Lifecycle/status | `OPEN`, `ASSIGNED`, `RESPONDING`, `RESOLVED` | Keep prototype values initially; reconcile Admin/Volunteer transitions | PROPOSED — conflict exists | Invalid or divergent state transitions |
| Location | Free-text `locationName`; mock `zone`; optional `[longitude, latitude]` | Support location text and optional coordinates only if contract approves coordinates | PROPOSED | Map/privacy and persistence ambiguity |
| Contact | Optional normalized phone-style text | Store only with explicit privacy/retention approval | UNRESOLVED | Sensitive-data handling and RLS risk |
| Timestamps | Prototype `time` labels and optional browser `createdAt` | Use server-generated created/updated/resolved timestamps | PROPOSED | No audit or reload-safe ordering |
| Validation | Central category/priority/description/location/contact validation | Preserve frontend validation and add server-authoritative validation | IMPLEMENTED + PROPOSED | Client-only validation may be bypassed |
| Duplicate submission | Duplicate prototype ID/reference guard | Add server-defined deduplication/idempotency | PROPOSED | Duplicate production reports |
| Resolved incident | Volunteer removes it from active UI; Admin retains in records | Preserve status but define reassignment/completion behavior | UNRESOLVED | Assignment and incident state divergence |

## C. Assignment Contract Freeze Table

| Item | Current state | Proposed decision | Approval status | Impact if unresolved |
|---|---|---|---|---|
| Assignment identifier | No separate ID; prototype `LOCAL-*` service reference is not assignment state | Use stable assignment ID | UNRESOLVED | No ownership/reassignment/audit identity |
| Incident relationship | Assignment-like fields embedded in incident | Separate assignment record/relation, if approved | PROPOSED | Cannot enforce duplicate ownership safely |
| Volunteer identity | Simulated `Prototype Volunteer`; no stable ID | Link assignment to authenticated/approved volunteer identity | UNRESOLVED | No real owner or access control |
| Assignment ownership | `responder` label plus derived assignment metadata | One active owner per incident for MVP, unless approved otherwise | PROPOSED | Duplicate/conflicting ownership |
| Assignment lifecycle | `AVAILABLE`, `PENDING_ACKNOWLEDGEMENT`, `ACKNOWLEDGED`, `COMPLETED` | Separate `pending`, `acknowledged`, `in_progress`, `completed`, `cancelled`, `reassigned` proposal | PROPOSED | Incident/assignment status confusion |
| Multiple assignments | No prevention or model | Recommend no duplicate active assignment per incident initially | PROPOSED | Concurrent/repeated assignment |
| Reassignment | Admin changes a presentation label | Server-confirmed close/record/create flow; preserve history | UNRESOLVED | Lost ownership/history |
| Volunteer visibility | Volunteer UI lists all active prototype incidents | Volunteers see owned/approved eligible assignments; dispatch queue policy separate | UNRESOLVED | Data exposure and wrong task eligibility |
| Admin assignment permissions | Local responder/status dropdown | Backend-approved create/reassign/cancel permissions | UNRESOLVED | Unauthorized reassignment |
| Assignment timestamps/history | None | `assigned_at`, `acknowledged_at`, `started_at`, `completed_at`, `cancelled_at`, plus history events | PROPOSED | No audit or stale-state resolution |

## D. Authentication & Authorization Gate

### IMPLEMENTED

- Email/password Supabase sign-in service.
- Session restoration and auth-state listener.
- Logout state clearing.
- ProtectedRoute redirects unauthenticated Admin/Volunteer routes to login.
- Public Pilgrim route remains accessible.
- Frontend Supabase key configuration support; no service-role credential support.

### PROPOSED

- Backend-authenticated identity and approved role capabilities.
- Canonical role storage and assignment authority.
- Volunteer-only owned assignment visibility.
- Admin-authorized assignment and status operations.
- Pilgrim/public incident creation policy.

### UNRESOLVED

- Canonical role names and assignment authority.
- Whether Pilgrim submissions require authentication.
- Which incident fields and actions are public/authenticated.
- RLS ownership and role policy.
- Unauthorized authenticated-user behavior.

**Gate rule:** frontend ProtectedRoute is navigation UX, not backend security. Mutations and incident/assignment reads require server-side authorization once backend access is implemented.

## E. Proposed Database Contract

The following are conceptual proposals only — **PROPOSED — NOT APPROVED**:

### Proposed entities

- Incident.
- Assignment.
- Assignment history/event.
- Volunteer/user identity linkage.
- Optional zone/facility entities.

### Proposed relationships

- Assignment belongs to one incident.
- Assignment owner references an approved authenticated identity.
- Assignment history belongs to an assignment and incident.

### Proposed constraints

- Stable incident and assignment identifiers.
- Incident status and priority allowed values.
- Assignment status allowed values.
- One active assignment per incident unless team approval adds multi-assignee support.
- Required owner for an active assignment.
- Server timestamps and audit fields.
- Reassignment/cancellation history preserved.

### Proposed indexes

- Incident status and created-time lookup.
- Incident location/zone lookup if approved.
- Assignment incident lookup.
- Assignment owner lookup.
- Active assignment/incident lookup.
- Assignment owner/status lookup.

### RLS expectations

- Limit incident reads/writes by approved permissions.
- Limit assignment visibility to owner and approved operational roles.
- Require server-authorized status and assignment mutations.
- Protect contact/location fields if classified sensitive.
- Prevent service-role credentials in browser code.

No SQL or migration is approved or created.

## F. API / Supabase Operations Contract

| Operation | Purpose | Proposed input | Proposed output | Authorization dependency | Readiness |
|---|---|---|---|---|---|
| Report incident | Create a persisted Pilgrim/prototype incident | Category, description, location, optional contact | Stable incident/result reference | Submission policy and auth decision | NOT IMPLEMENTED |
| Fetch incident list | Render Admin/operational incident list | Filters, pagination, sort | Incident collection/page | Approved incident read permission | NOT IMPLEMENTED |
| Fetch incident detail | Open incident detail/modal | Incident identifier | Incident detail and optional assignment summary | Approved read permission | NOT IMPLEMENTED |
| Update incident status | Admin or workflow status update | Incident ID, next status, expected state | Updated incident/status | Approved transition and role/ownership | NOT IMPLEMENTED |
| Create assignment | Assign incident to volunteer | Incident ID, volunteer identity | Assignment and incident state | Approved assigner capability | NOT IMPLEMENTED |
| Fetch volunteer assignments | Volunteer task list | Authenticated identity/filter | Owned or approved eligible assignments | Volunteer ownership/visibility policy | NOT IMPLEMENTED |
| Acknowledge assignment | Volunteer accepts assignment | Assignment ID/expected state | Acknowledged assignment | Active assignment owner | NOT IMPLEMENTED |
| Start assignment | Mark volunteer work in progress | Assignment ID/expected state | In-progress assignment | Active assignment owner | NOT IMPLEMENTED |
| Complete assignment | Complete volunteer assignment | Assignment ID/expected state | Completed assignment/optional incident state | Active assignment owner/approved role | NOT IMPLEMENTED |
| Reassign/cancel assignment | Move or end active assignment | Assignment ID, target/reason/expected state | Final assignment history/state | Approved reassigner/owner | NOT IMPLEMENTED |
| Get authenticated identity | Session/profile/role lookup | Auth session | Approved identity/capabilities | Authenticated session | PROPOSED; backend role lookup absent |

No deployed endpoint or operation signature is approved by this document.

## G. Blocking Decisions

1. **Approve incident identifier/reference format** — Recommendation: stable backend ID plus optional public reference — Reason: prototype IDs are not backend keys — Affected: incident store, admin, map, pilgrim, volunteer — Owner: Pending.
2. **Approve incident field names/status/priority/category contract** — Reason: proposed names currently differ conceptually from unapproved backend design — Affected: all incident UI/adapters — Owner: Partner 2/backend owner.
3. **Approve assignment ownership model** — Recommendation: one active assignment owner per incident for MVP — Reason: prevents duplicate/conflicting ownership — Affected: Volunteer, Admin, assignment operations — Owner: Team/product owner + Partner 2.
4. **Approve assignment lifecycle/status names** — Recommendation: pending/acknowledged/in_progress/completed/cancelled/reassigned proposal — Reason: separates assignment state from incident state — Affected: lifecycle utility, Volunteer modal, future backend — Owner: Team.
5. **Approve role and authorization model** — Reason: ProtectedRoute cannot replace server authorization — Affected: auth, routes, RLS, incident/assignment mutations — Owner: Partner 2/backend owner.
6. **Approve reassignment/cancellation rules** — Reason: active ownership and history require explicit behavior — Affected: Admin, Volunteer, assignment history — Owner: Team/product owner.
7. **Approve duplicate/deduplication behavior** — Recommendation: reject/merge according to approved incident and assignment rules — Reason: frontend duplicate guards are not authoritative — Affected: Pilgrim form, incident repository, assignment operations — Owner: Partner 2 + product owner.
8. **Approve contact/location privacy** — Reason: incident contact and precise location may be sensitive — Affected: form, storage, RLS, map — Owner: Team/product owner.
9. **Approve RLS and read scopes** — Reason: public/pilgrim, volunteer and admin views need different visibility — Affected: all backend operations — Owner: Partner 2.
10. **Approve database entities, constraints and indexes** — Reason: no migration/schema contract exists — Affected: backend implementation — Owner: Partner 2.
11. **Approve API operation names/error contracts** — Reason: frontend cannot integrate without stable operation behavior — Affected: frontend services/context/adapters — Owner: Partner 1 + Partner 2.

## H. Contract Freeze Approval Checklist

- [ ] Incident contract approved
- [ ] Assignment contract approved
- [ ] Authentication and roles approved
- [ ] RLS/authorization approved
- [ ] Schema approved
- [ ] Operations approved
- [ ] Error handling approved
- [ ] Partner 1 sign-off
- [ ] Partner 2 sign-off
- [ ] Team/product owner sign-off

All boxes remain unchecked.

## I. Freeze Gate Outcome

**NOT READY**

The inspected evidence contains implemented frontend prototype behavior, but no approved incident/assignment schema, role policy, RLS policy or operation contract. It would be unsafe to declare the contract ready for implementation.

## J. Next Task

Recommended narrow next task:

- Hold a backend contract decision meeting using this gate and the existing incident/assignment proposals.
- Resolve blockers in priority order, starting with identifiers, incident fields/status, assignment ownership/status and authorization/RLS.
- Only after the checklist is documented and approved should implementation begin.

No backend implementation or contract freeze approval is recommended at this stage.
