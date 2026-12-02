# JASETU Consolidated Backend Contract Decisions

**Document status:** Consolidated review draft — not an approved backend contract.

Labels:

- **IMPLEMENTED** — present in the current frontend or verified prototype behavior.
- **PROPOSED** — a recommendation requiring team agreement.
- **UNRESOLVED** — no approved decision or implementation currently exists.

No database migration, SQL, API endpoint, Supabase resource or backend authorization rule is established by this document.

## 1. Current Frontend State

### IMPLEMENTED

- React 19 and Vite frontend.
- Supabase JavaScript client foundation with environment-based configuration.
- Email/password authentication service, AuthContext session state and auth-state listener.
- ProtectedRoute authentication guard for `/admin` and `/volunteer`.
- Public `/pilgrim` route and landing/login routes.
- Shared `IncidentProvider` memory state across Pilgrim, Admin and Volunteer views.
- Pilgrim prototype incident form with category, description, location and optional contact validation.
- Admin incident search, filtering, detail and local status/responder editing.
- Volunteer task list, acknowledgement, response and completion workflow.
- Centralized incident lifecycle utilities.
- Shared incident normalization and prototype reference uniqueness utilities.
- MapLibre worker and existing map components.
- 32 passing Node unit tests covering access, incident normalization/validation and lifecycle behavior.

### PROTOTYPE / MOCK

- Incidents originate from `mockAdminData.js` or browser-memory Pilgrim submissions.
- Volunteer identity is the simulated `Prototype Volunteer` label.
- `responder` is a presentation label, not a stable volunteer identity.
- `assignmentStatus` is derived frontend metadata, not a separate backend record.
- Prototype incident and assignment updates reset on reload.
- Prototype volunteer operations use delayed local success responses.
- Mock responder counts and activity are static.
- Realtime incident or assignment updates are not implemented.

### NOT IMPLEMENTED

- Approved incident persistence contract.
- Incident database reads/writes.
- Assignment database entity or assignment history.
- Backend role lookup or role authorization.
- RLS policies.
- Realtime subscriptions.
- Production credential configuration in the repository.
- Backend-confirmed incident or assignment operations.

## 2. Incident Contract Decisions

### Canonical incident identity — UNRESOLVED

Existing implementation facts:

- Mock incidents use `INC-###` strings.
- Pilgrim prototype incidents use client-generated `PROTOTYPE-*` references.
- UI objects use `id` as their common identity key.

**PROPOSED:**

- Use one stable backend-generated incident identifier for persisted incidents.
- Keep `PROTOTYPE-*` values separate and local to prototype submissions until a backend contract is approved.
- Expose only the agreed public/display reference to UI contexts if it differs from the internal identifier.

**NEEDS TEAM APPROVAL:** Primary-key format, external reference format and whether prototype IDs migrate or remain separate.

### Required and optional incident fields — PROPOSED

At the frontend view-model boundary, the existing fields are:

- Required for prototype submission: category/type, description, location/landmark.
- Optional: contact.
- Existing mock/operational fields: zone, coordinates, priority, status, responder, display time, created/updated/resolved timestamps when available.

**PROPOSED field groups:**

- Category/type.
- Description.
- Location name or landmark.
- Optional structured coordinates.
- Priority/severity.
- Lifecycle status.
- Optional contact data, subject to privacy approval.
- Server timestamps.
- Assignment summary or relationship, if the backend contract supports it.

Exact names and types are not approved.

### Incident lifecycle statuses — PROPOSED / NOT YET APPROVED

Frontend lifecycle currently uses:

- `OPEN`
- `ASSIGNED`
- `RESPONDING`
- `RESOLVED`

Display labels in the Admin UI are:

- `OPEN` — Reported.
- `ASSIGNED` — Acknowledged.
- `RESPONDING` — Responding.
- `RESOLVED` — Resolved.

**PROPOSED:** Keep these prototype values initially to reduce frontend disruption, pending backend owner approval.

**UNRESOLVED:** Canonical casing, enum representation and whether cancellation or additional statuses are needed.

### Status transitions — IMPLEMENTED PROTOTYPE / UNRESOLVED BACKEND

Centralized prototype rules:

- Admin: `OPEN` may move to `OPEN`, `ASSIGNED`, `RESPONDING`, or `RESOLVED`; `ASSIGNED` may move to `ASSIGNED`, `RESPONDING`, or `RESOLVED`; `RESPONDING` may move to `RESPONDING` or `RESOLVED`; `RESOLVED` remains resolved.
- Volunteer: `OPEN` may move to `OPEN` or `ASSIGNED`; `ASSIGNED` may move to `ASSIGNED` or `RESPONDING`; `RESPONDING` may move to `RESPONDING` or `RESOLVED`; `RESOLVED` remains resolved.

These are UI prototype rules, not backend authorization or server transition rules.

**NEEDS TEAM APPROVAL:** whether Admin direct `OPEN -> RESPONDING/RESOLVED` transitions remain valid, whether Volunteer is strictly linear, and who may perform each transition.

### Validation and duplicate prevention — IMPLEMENTED / NEEDS BACKEND

Frontend implementation:

- Supported categories and priorities are centralized.
- Description is required and limited to 10–500 normalized characters.
- Location/landmark is required and limited to 200 normalized characters.
- Contact is optional and validates an existing prototype phone format.
- Prototype references are checked against existing `id` and `prototypeReference` values.
- Coordinates are optional and no geolocation is requested.

**PROPOSED backend behavior:** stable identifier generation, server validation, duplicate/deduplication rules and mutation confirmation.

**UNRESOLVED:** duplicate-report definition, contact retention/privacy and whether a backend-created public reference must differ from the internal identifier.

### Timestamp handling — IMPLEMENTED PARTIAL / PROPOSED

- Existing mock incidents use display strings such as `4 mins ago`.
- Pilgrim prototype submissions set `time: 'Just now'` and may set a browser-generated `createdAt` for new prototype objects.
- Existing mock records do not receive invented timestamps.
- Normalization removes invalid timestamp values instead of replacing them.

**PROPOSED backend fields:** created, updated and resolved timestamps, generated by the backend.

**UNRESOLVED:** timezone representation, event timestamps, audit timestamps and how UI relative time is derived.

### Data normalization — IMPLEMENTED

- Text fields are trimmed and whitespace-normalized.
- Unknown categories/priorities are removed rather than guessed.
- Unknown incident statuses become invalid/`null` in normalized frontend state.
- Missing coordinates become `null`.
- IDs and prototype references are preserved.
- Assignment metadata is derived when incident status is known.
- Repeated normalization is expected to remain stable.

Frontend normalization does not make backend values authoritative.

## 3. Assignment Contract Decisions

### Assignment identity — PROPOSED

A future assignment should conceptually include:

- Stable assignment identifier.
- Incident identifier.
- Volunteer identity identifier.
- Actor/identity that created or assigned it.
- Server-generated created timestamp.

**NEEDS TEAM APPROVAL:** identifier formats, which identity represents a volunteer, whether `assigned_by` is required and whether assignment creation may be initiated by a volunteer.

### Incident-to-volunteer relationship — UNRESOLVED

Current prototype behavior:

- `responder` is only a presentation label.
- `assignmentStatus` is derived incident metadata.
- The Volunteer page lists active incidents without filtering by a stable owner.
- No separate assignment ID or stable volunteer ID exists.

**PROPOSED:** one active assignment owner per incident for MVP simplicity.

**NEEDS TEAM APPROVAL:** single vs. multiple active assignments, support volunteers, primary owner and reassignment ownership.

### Assignment lifecycle and statuses — PROPOSED

Proposed assignment statuses:

- `pending`
- `acknowledged`
- `in_progress`
- `completed`
- `cancelled`
- `reassigned`

Existing prototype mappings:

- `pending` ↔ `AVAILABLE` / `PENDING_ACKNOWLEDGEMENT`.
- `acknowledged` ↔ `ACKNOWLEDGED`.
- `in_progress` ↔ incident `RESPONDING` plus acknowledgment.
- `completed` ↔ `COMPLETED`.
- No existing prototype equivalent for `cancelled` or `reassigned`.

Assignment status must not silently overwrite incident status. Synchronization, if approved, should be an explicit operation.

**UNRESOLVED:** exact status names/casing, reassignment representation and whether assignment and incident status are linked automatically.

### Assignment creation and duplicate prevention — NOT IMPLEMENTED / PROPOSED

`prototypeVolunteerService.js` does not create assignments. It delays and returns a local `LOCAL-*` reference.

**PROPOSED:** assignment creation or acknowledgement must prevent duplicate active assignment records and concurrent conflicting assignments.

**NEEDS TEAM APPROVAL:** who may create assignments, whether self-assignment/acceptance is allowed and what duplicate conflict response is expected.

### Reassignment and cancellation — UNRESOLVED

No reassignment or cancellation record exists.

**PROPOSED:** atomic reassignment should close/cancel the old active assignment, create or activate the new assignment and append history.

**NEEDS TEAM APPROVAL:** reassignment reason, allowed actor, in-progress reassignment policy, cancellation permission and whether reassignment changes incident status.

### Volunteer visibility and ownership — UNRESOLVED

**PROPOSED:** a volunteer should see owned/eligible assignments according to approved policy, while an authorized dispatch role may see unassigned or operational assignments.

The current prototype shows all active incidents to any user who opens it; this is not authorization.

**NEEDS TEAM APPROVAL:** owned-only vs. dispatch queue visibility, public incident fields and supporting-volunteer access.

## 4. Authentication & Authorization Decisions

### Existing implementation — IMPLEMENTED

- Supabase Auth email/password integration is code-ready through `authService.js` and `AuthContext`.
- Session restoration and auth-state listener behavior exist.
- Logout clears frontend session state.
- ProtectedRoute checks only for a session and is not role-aware.
- No `.env` credentials are currently present in the repository.
- Public browser configuration is supported through Vite environment variables.

Actual Supabase login was not verified because no configured project or credentials were available.

### Proposed roles — PROPOSED ONLY

Existing documents mention possible roles such as Pilgrim, Volunteer and Admin as proposals only.

**UNRESOLVED:** canonical role names, storage location, assignment authority and route/action authorization.

The frontend must not assume every authenticated user is Admin or Volunteer.

### Access boundaries — PROPOSED

Backend authorization is required for:

- Incident creation.
- Incident list/detail access.
- Incident status updates.
- Assignment creation and reassignment.
- Assignment acknowledgement, start, completion and cancellation.
- Assignment history access.
- Unassigned/eligible task visibility.

Frontend route guards and button visibility are UX controls only.

### Supabase RLS — PROPOSED

RLS/policy requirements should enforce:

- Who may insert reports.
- Who may read incident and assignment records.
- Who may mutate incident status.
- Who owns an assignment and who may act on it.
- Which fields are visible to public or authenticated users.
- Whether reassignment and assignment history are restricted.

No RLS policy or role claim is approved by existing documents.

## 5. Database Contract Proposal

**PROPOSED entities, not established facts:**

- Incident entity.
- Assignment entity.
- Assignment event/history entity.
- Volunteer/user identity linkage.
- Optional zone/facility entities.

Potential relationships:

- Incident has zero or more assignments.
- Assignment belongs to one incident.
- Assignment owner references an authenticated identity/profile.
- Assignment history belongs to an assignment and incident.

Conceptual constraints:

- Stable incident primary identifier.
- Stable assignment primary identifier.
- Assignment-to-incident relationship required for assignment records.
- Assignment owner required for an active assignment.
- One active assignment per incident unless multiple ownership is approved.
- Assignment status must be one of approved values.
- Incident status must be one of approved values.
- Canonical timestamps and assignment history timestamps.

Potential indexes:

- Incident status and created-time lookup.
- Assignment incident lookup.
- Assignment owner lookup.
- Assignment active-state/incident uniqueness.
- Assignment owner plus status lookup.

These are recommendations only. Names, types, constraints and SQL are not approved.

## 6. API / Supabase Operations

### Incident operations — PROPOSED

- Create/report incident.
- Fetch incident list with agreed filtering/pagination.
- Fetch incident detail.
- Update authorized incident fields/status.

Expected frontend states:

- Loading.
- Empty.
- Fetch error and retry.
- Submission loading/error/success.
- Update loading/error/success.

### Assignment operations — PROPOSED

- Create assignment.
- Fetch assignment detail.
- Fetch assignments for an authorized volunteer.
- Acknowledge assignment.
- Start assignment.
- Complete assignment.
- Cancel assignment.
- Reassign assignment.
- Fetch assignment history.

### Authentication/identity operations — PROPOSED

- Sign in.
- Restore session.
- Sign out.
- Fetch authenticated user profile/identity.
- Fetch approved role/authorization capabilities.

Exact operation names, endpoints and payloads are not implemented or approved.

## 7. Unresolved Team Decisions

### Product owner / team

1. Are the Pilgrim, Volunteer and Admin role names final?
2. Is one active assignment per incident required?
3. May volunteers accept unassigned incidents?
4. May multiple volunteers respond to one incident?
5. Which actor may assign/reassign/cancel?
6. Is reassignment allowed during active response?
7. Are incident status and assignment status synchronized automatically?
8. Which incident transitions are final?
9. What contact/location privacy rules apply?

### Partner 2 / backend owner

1. Supabase project and environment availability.
2. Incident and assignment identifiers/field names.
3. Canonical status/priority/category values.
4. Assignment table/relationship design.
5. Unique constraints and concurrency behavior.
6. RLS and role storage/policy implementation.
7. Timestamp format and audit requirements.
8. Mutation response and error format.
9. Pagination/filtering and realtime scope.

## 8. Integration Readiness

### Safe to integrate now

- Keep prototype incident state and UI behavior.
- Preserve the existing validation and normalization boundaries.
- Preserve centralized lifecycle utilities.
- Keep the Supabase client foundation isolated.
- Define frontend loading/error/empty states for future operations.
- Prepare adapter interfaces only after contract approval.

### Blocked

- No incident database reads/writes.
- No assignment persistence or duplicate prevention.
- No role-aware route enforcement.
- No server-authorized incident transitions.
- No server-authorized assignment ownership.
- No RLS or realtime integration.
- No production data verification.

### Recommended next sequence

1. Approve canonical incident contract decisions.
2. Approve assignment identity, ownership and lifecycle decisions.
3. Approve role and RLS boundaries.
4. Confirm minimal database entities and constraints conceptually.
5. Implement a small incident read/create adapter first if in scope.
6. Add assignment operations only after incident and assignment contracts are stable.
7. Add realtime only after authorization and payload behavior are agreed.

No implementation should begin until the unresolved decisions relevant to that phase are approved by the team.
