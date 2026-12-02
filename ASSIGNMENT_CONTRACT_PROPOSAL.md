# JASETU Assignment Contract Proposal

**Status:** PROPOSAL ONLY — NOT APPROVED OR IMPLEMENTED

This document proposes a frontend/backend integration boundary for incident assignments. It does not define an approved database schema, RLS policy, role mapping or deployed API.

Status labels used throughout:

- **EXISTING IMPLEMENTATION FACT** — confirmed by current source code.
- **PROPOSED CONTRACT** — recommended direction for team approval.
- **NEEDS TEAM APPROVAL** — unresolved product or backend decision.
- **NOT IMPLEMENTED** — absent from the current prototype.

## 1. Existing implementation facts

- The current prototype has no separate assignment record or assignment service.
- Assignment information is represented by incident fields:
  - `responder`
  - `assignmentStatus`
  - incident `status`
- `responder` is currently a presentation label such as `Assigned`, `Available`, or an empty string.
- `assignmentStatus` is one of:
  - `AVAILABLE`
  - `PENDING_ACKNOWLEDGEMENT`
  - `ACKNOWLEDGED`
  - `COMPLETED`
- Incident status is one of:
  - `OPEN`
  - `ASSIGNED`
  - `RESPONDING`
  - `RESOLVED`
- `VolunteerPage.jsx` treats all active incidents as task candidates rather than filtering by a stable volunteer owner.
- `prototypeVolunteerService.js` only waits and returns a local `LOCAL-*` reference.
- `IncidentContext.jsx` shares assignment-like incident fields between Pilgrim, Admin and Volunteer through browser memory.
- Admin can change incident status and edit a responder label independently.
- The prototype has no volunteer identity, assignment ID, assignment timestamps or duplicate-assignment guard.
- Assignment metadata is often derived from incident status, and a status change can overwrite stale assignment metadata.
- Existing lifecycle utilities differ by workflow:
  - Admin permits direct open-to-response/open-to-resolved and assigned-to-resolved transitions.
  - Volunteer uses an acknowledgement → response → completion sequence.
- Frontend protection is not authorization.

## 2. Assignment identity — PROPOSED CONTRACT

A future assignment record should have conceptual identity fields:

- Stable assignment ID.
- Incident ID.
- Volunteer identity ID.
- Actor/identity that created or assigned it.
- Server-generated creation timestamp.

**NEEDS TEAM APPROVAL:**

- Assignment ID and incident ID formats.
- Which authentication identity represents a volunteer.
- Whether `assigned_by` is always required.
- Whether assignment creation is performed by an authorized admin/action or can be accepted by a volunteer.
- Whether `incident_id` is the only incident reference or includes a separate external/public reference.

No names or values are finalized as database fields or role claims by this proposal.

## 3. Assignment lifecycle — PROPOSED CONTRACT

A minimal lifecycle should be separate from incident status:

1. **Created/pending** — an incident has a proposed or active assignment.
2. **Acknowledged** — the assigned volunteer has accepted the assignment.
3. **In progress** — the volunteer has begun work.
4. **Completed** — the volunteer has completed the assigned work.
5. **Cancelled** — the assignment was cancelled and is no longer active.
6. **Reassigned** — the active assignment ownership changes while historical assignment records remain intact.

**NEEDS TEAM APPROVAL:**

- Whether `Created/pending` is visible before acknowledgement.
- Whether volunteers may accept unassigned incidents.
- Whether response/in-progress requires acknowledgement.
- Whether completion closes only the assignment or can also close the incident.
- Whether cancellation is allowed and by whom.
- Whether reassignment requires a reason and acknowledgement of the previous owner.

## 4. Assignment statuses — PROPOSED CONTRACT

**PROPOSED minimal statuses:**

- `pending`
- `acknowledged`
- `in_progress`
- `completed`
- `cancelled`
- `reassigned`

Status mappings to existing prototype values:

| Proposed assignment status | Existing prototype representation |
|---|---|
| `pending` | `AVAILABLE` or `PENDING_ACKNOWLEDGEMENT` |
| `acknowledged` | `ACKNOWLEDGED` |
| `in_progress` | Incident `RESPONDING` plus volunteer acknowledgment |
| `completed` | `COMPLETED` |
| `cancelled` | No current equivalent |
| `reassigned` | No current equivalent |

Assignment status must not silently overwrite incident status.

The existing incident status values remain separate:

- `OPEN`
- `ASSIGNED`
- `RESPONDING`
- `RESOLVED`

**NEEDS TEAM APPROVAL:**

- Canonical spelling/casing of assignment statuses.
- Whether reassignment is a state or a lifecycle event retaining the previous assignment status.
- Whether incident status and assignment status must be synchronized or may diverge.

## 5. Assignment ownership

**PROPOSED CONTRACT:**

- The assignment owner is the volunteer identity recorded on the active assignment.
- One active assignment per incident is the safest MVP interpretation.
- The active assignment record should identify the owner even before acknowledgement.
- An assignment cannot have two active owners.
- If reassignment is required, the old active assignment must be closed/cancelled/reassigned before or atomically with creating the new active assignment.

**NEEDS TEAM APPROVAL:**

- Whether multiple active assignments per incident are allowed.
- Whether multiple volunteers may respond to the same incident without owning it.
- Whether one incident can have a primary owner and multiple supporting volunteers.
- Whether Admin reassignment is allowed while the current volunteer is in progress.

A new assignment must not be created as a duplicate of an existing active assignment unless team approval explicitly permits it.

## 6. Volunteer visibility

**NEEDS TEAM APPROVAL — VISIBILITY POLICY NOT DEFINED:**

A minimal recommended privacy rule is:

- A volunteer should see incidents assigned to that volunteer.
- An approved authorized role may see unassigned incidents or a dispatch queue.
- A volunteer should not see unrelated assignments or protected incident fields.
- Public/pilgrim incident visibility must remain separate from operational assignment visibility.

Backend authorization should enforce this policy even if the frontend hides UI items.

## 7. Reassignment

**PROPOSED safe reassignment flow:**

1. Validate the incident and active assignment.
2. Record or preserve the previous assignment state.
3. Capture reassignment reason and actor.
4. Close/cancel the old active assignment in a server-confirmed operation.
5. Create or activate the new assignment.
6. Record the reassignment in history.
7. Return the final assignment and incident status consistently.

The reassignment operation must prevent the old and new volunteers from both owning the active assignment.

**NEEDS TEAM APPROVAL:**

- Required reassignment reason text.
- Who may reassign.
- Whether reassignment is allowed during `in_progress`.
- Whether reassignment changes incident status.
- Whether the reassigned volunteer must acknowledge again.

## 8. Assignment timestamps

The future backend implementation should use server-generated timestamps:

- `assigned_at`
- `acknowledged_at`
- `started_at`
- `completed_at`
- `cancelled_at`

**NEEDS TEAM APPROVAL:**

- Whether assigned and created timestamps are identical.
- Whether started time is set by volunteer action or backend observation.
- Whether completion can occur without a started timestamp.
- Timezone/storage format.
- Whether reassignment gets a history timestamp.

## 9. Assignment history

Assignment history should not be overwritten by reassignment or status changes.

A minimal audit model should retain:

- Assignment identity.
- Incident identity.
- Volunteer identity.
- Acting identity.
- Previous state.
- New state.
- Event timestamp.
- Optional reason.

The current prototype has no history, cancellation state or reassignment record.

**NEEDS TEAM APPROVAL:**

- Whether history is append-only.
- Retention period.
- Public/internal visibility.
- Whether history is a separate proposed entity or embedded event history.

## 10. Incident status integration

Existing incident status transitions:

### Admin prototype

- `OPEN` may move to `OPEN`, `ASSIGNED`, `RESPONDING`, or `RESOLVED`.
- `ASSIGNED` may move to `ASSIGNED`, `RESPONDING`, or `RESOLVED`.
- `RESPONDING` may move to `RESPONDING` or `RESOLVED`.
- `RESOLVED` remains resolved.

### Volunteer prototype

- `OPEN` may move only to `OPEN` or `ASSIGNED`.
- `ASSIGNED` may move to `ASSIGNED` or `RESPONDING`.
- `RESPONDING` may move to `RESPONDING` or `RESOLVED`.
- `RESOLVED` remains resolved.

**PROPOSED cautious mapping:**

- Creating an assignment does not automatically change incident status unless team approval says otherwise.
- Acknowledgement may map to `ASSIGNED` if the existing incident workflow is retained.
- Starting work may map to `RESPONDING` if the team approves the mapping.
- Completion may map to `RESOLVED` if authorized and no separate incident approval step exists.
- Cancellation may leave incident status unchanged or return it to an agreed unassigned status; the team must decide.
- Reassignment should not change incident status automatically unless status is explicitly included in the operation and approved.

Assignment and incident status remain separate concepts until this mapping is approved.

## 11. Authorization proposal

**NEEDS TEAM APPROVAL — no roles are invented here:**

The backend should define which authenticated capabilities may:

- Create or assign an incident.
- Read their own assignment.
- Read unassigned/eligible incidents.
- Acknowledge an assignment.
- Start work.
- Complete or close work.
- Cancel an assignment.
- Reassign an incident.
- Read assignment history.

Frontend route protection and button visibility are not authorization.

Assignment ownership must be verified server-side for owner-only actions. An Admin-equivalent or other approved role must be checked separately for reassignment or cross-user operations.

## 12. Supabase implementation readiness — PROPOSAL ONLY

Conceptual entities that may be useful:

- Incident record.
- Assignment record.
- Assignment history/event record.
- Authenticated volunteer identity linkage.

No table names, columns, SQL or migrations are finalized by this document.

**RLS readiness considerations:**

- Read scope must reflect assignment ownership and approved operational roles.
- Create/update operations must verify the authenticated identity server-side.
- A public incident creation flow must not expose assignment or private responder information unless approved.
- Admin-equivalent operations must not rely only on a hidden client route or browser role claim.
- Assignment uniqueness and reassignment concurrency must be protected at the data or transaction level.
- Realtime assignment changes require subscription authorization and are not implemented now.

Service-role credentials must never be placed in frontend environment variables or source code.

## 13. API operation proposal — NOT DEPLOYED ENDPOINTS

The backend contract may need operations equivalent to:

### Create assignment

- Input: incident reference and proposed volunteer/owner identity.
- Authorization: approved assigner capability.
- Success: created assignment details.
- Errors: incident missing, already actively assigned if disallowed, volunteer unavailable, unauthorized, invalid state.

### List assignments

- Input: optional filtering/pagination.
- Authorization: owner, approved role or dispatch policy.
- Success: permitted assignment summaries.
- Errors: unauthorized, invalid filter, unavailable incident.

### Acknowledge assignment

- Input: assignment identity and expected current state.
- Authorization: active owner or approved role.
- Success: acknowledged assignment and optionally incident status.
- Errors: not owner, already acknowledged, cancelled/completed, incident state conflict.

### Start assignment

- Input: assignment identity and expected state.
- Authorization: active owner or approved role.
- Success: in-progress assignment and optional incident status.
- Errors: not acknowledged, duplicate start, unauthorized, incident resolved/cancelled.

### Complete assignment

- Input: assignment identity and expected state.
- Authorization: active owner or approved role.
- Success: completed assignment and optional incident status.
- Errors: not in progress, already completed, unauthorized, incident changed concurrently.

### Cancel assignment

- Input: assignment identity, reason and expected state.
- Authorization: approved owner/role.
- Success: cancelled assignment and optional incident status.
- Errors: unauthorized, already cancelled/completed, invalid incident state.

### Reassign assignment

- Input: assignment identity, proposed new volunteer identity, reason and expected state.
- Authorization: approved reassigner.
- Success: old assignment closed/reassigned and new active assignment created.
- Errors: duplicate ownership, unauthorized, incident changed, old owner no longer active, invalid state.

These are conceptual operation names. Actual names and endpoints must be agreed by the team.

## 14. Edge cases

### Duplicate assignment

Prevent creation if the incident already has an active assignment, unless team approval allows multiple active assignees.

### Volunteer unavailable

Assignment creation or acknowledgement must not proceed for an invalid/unavailable volunteer state once that state is agreed.

### Reassignment during response

Require an explicit server-confirmed conflict/reassignment policy. Preserve history and ensure only one active owner.

### Unauthorized completion

Reject completion unless the authenticated identity owns or is otherwise approved for the active assignment.

### Cancelled assignment

Keep the assignment record and history. It must not accept acknowledgement, start or completion afterward.

### Incident resolved while assignment is active

Reconcile incident status and assignment state with an approved rule. Do not silently complete or cancel assignment history unless approved.

### Concurrent Admin assignment actions

Use backend state checks and expected-state/version handling to prevent conflicting assignments.

### Repeated acknowledgement/submission

Treat repeated acknowledgement as an idempotent or conflict result, not a second assignment.

## 15. Consistency contradictions identified

1. `responder` is presentation text, while a real assignment owner needs a stable identity.
2. Assignment status is derived from incident status, but assignment and incident lifecycles are not necessarily the same.
3. The Volunteer UI considers open incidents eligible, while no explicit assignment owner exists.
4. The Admin UI permits direct status changes that the Volunteer workflow may not expose.
5. Normalization may overwrite assignment metadata when incident status changes.
6. The mock responder labels do not map to actual authenticated volunteers.
7. The prototype service does not create assignment records.
8. No duplicate or concurrent assignment protection exists.
9. No assignment history or reassignment audit exists.
10. Completion removes the incident from active Volunteer UI but does not establish a backend assignment lifecycle.

## 16. Definition of Done

The assignment contract is approved and ready for implementation when:

- The team agrees assignment identity and volunteer ownership.
- Assignment and incident status sets are explicitly distinct or mapped.
- One-versus-multiple active assignments is decided.
- Volunteer visibility and task eligibility are defined.
- Reassignment, cancellation and history behavior are approved.
- Assignment timestamps are agreed.
- Authorization and server-side ownership enforcement are documented.
- Duplicate/concurrent edge cases have expected behavior.
- Admin and Volunteer transition differences are reconciled or deliberately preserved.
- Frontend operations and error states are defined against agreed backend behavior.
- No frontend-only labels are treated as stable identity or authorization.
