# JASETU Assignment Lifecycle Audit

**Scope:** Documentation-only audit of the current Admin-to-Volunteer prototype assignment lifecycle. This document does not establish a backend assignment model or authorization policy.

## Existing implementation

### Assignment creation

No separate assignment record or assignment service is implemented.

The prototype derives assignment state directly from incident fields:

- `responder` in incident records.
- `assignmentStatus` in the shared incident object.
- Incident `status` in the shared incident collection.

The mock incident collection in `src/features/admin/mockAdminData.js` provides presentation strings:

- `Assigned`
- `Available`
- Empty string

These values are labels, not stable volunteer identities or assignment IDs.

New Pilgrim reports create incidents with:

- `responder: ''`
- `assignmentStatus: 'AVAILABLE'`
- `status: 'OPEN'`

The prototype volunteer service only delays 500 ms and returns a temporary `LOCAL-*` reference. It does not create or update an assignment record.

### Volunteer identification

`VolunteerPage.jsx` displays only a simulated volunteer identity:

- `name: 'Prototype Volunteer'`
- `team: 'Safety Support Team'`

There is no authenticated volunteer identity, stable volunteer ID or ownership field in the incident state.

### Assignment ownership

Ownership is not implemented as a separate identity or relation.

The closest ownership indicators are:

- `responder`: mock label or Admin-entered list value.
- `assignmentStatus`: derived lifecycle metadata.
- Incident status: `OPEN`, `ASSIGNED`, `RESPONDING`, or `RESOLVED`.

A label such as `Assigned` or `Available` does not establish which volunteer owns the incident.

### Duplicate assignment prevention

No duplicate-assignment prevention exists.

The system does not check whether:

- The incident already has an assignee.
- Another volunteer already owns the incident.
- An assignment action has already been accepted.
- Concurrent acknowledgements are duplicated.

In prototype state, the assignment UI is driven by incident values, not a server- or record-level assignment constraint.

### Acceptance and response

Volunteer acceptance is implemented through `Acknowledge assignment`.

Current behavior:

- `AVAILABLE` or `PENDING_ACKNOWLEDGEMENT` exposes acknowledgement.
- Acknowledgement changes the incident to `ASSIGNED`.
- `ASSIGNED` changes the incident to `ACKNOWLEDGED` assignment metadata.
- `Start responding` changes `ASSIGNED` to `RESPONDING`.
- `RESPONDING` exposes `Complete incident`.

These transitions are validated locally using `incidentLifecycle.js`.

### Completion and resolution

The Volunteer modal changes `RESPONDING` to `RESOLVED`.

The shared store also normalizes assignment metadata to `COMPLETED` for resolved incidents.

The Volunteer task list filters resolved incidents from the active list. The open modal remains available until closed and will display the resolved status.

Completion is not persisted and does not dispatch responders or update a backend assignment record.

### Admin reassignment behavior

The Admin incident modal provides:

- Status selection.
- Responder selection.

Responder choices are presentation labels derived from `SIMULATED_RESPONDERS`:

- `Available`
- `Assigned`
- `Busy`

The Admin can independently change status and the `responder` string. The normalization/store logic derives `assignmentStatus` from incident status, but it does not create or move a stable assignment between volunteers.

The Admin UI may therefore show reassignment-like behavior without an assignment owner or assignment lifecycle record.

### Consistency between Admin and Volunteer

The pages share the same `IncidentProvider` collection, so prototype state changes are visible across Admin and Volunteer navigation within the current browser session.

Consistent elements:

- Incident ID.
- Incident category/type.
- Location.
- Priority.
- Incident status.
- Shared in-memory incident updates.

Inconsistent or ambiguous elements:

- Admin uses the `responder` label; Volunteer derives assignment presentation separately.
- Admin status transitions permit direct changes while Volunteer uses a linear workflow.
- Normalization derives assignment status from incident status, which can overwrite stale assignment metadata.
- The Volunteer task list includes incidents that are open or assigned for which no stable volunteer owner exists.
- No stable volunteer identity exists to scope a task list.
- `ASSIGNED` and `PENDING_ACKNOWLEDGEMENT` are distinct UI representations derived from incident state, not separate assignment records.

## Current assignment lifecycle

The prototype lifecycle is:

```text
OPEN / AVAILABLE
  -> ASSIGNED / PENDING_ACKNOWLEDGEMENT
  -> RESPONDING / ACKNOWLEDGED
  -> RESOLVED / COMPLETED
```

Implemented prototype actions:

- Admin status/responder edits.
- Volunteer acknowledgement.
- Volunteer start responding.
- Volunteer complete incident.

Admin direct transitions currently also allow:

- `OPEN` -> `RESPONDING`
- `OPEN` -> `RESOLVED`
- `ASSIGNED` -> `RESOLVED`

These remain prototype rules only. They do not establish backend authorization or assignment policy.

## Behavior after incident status changes

Normalization in `incidentNormalization.js` derives assignment status from incident status:

- `OPEN` -> `AVAILABLE`
- `ASSIGNED` -> `PENDING_ACKNOWLEDGEMENT`
- `RESPONDING` -> `ACKNOWLEDGED`
- `RESOLVED` -> `COMPLETED`

This means a status change can overwrite explicit assignment metadata in the shared object.

Other effects:

- `ASSIGNED` incidents appear in the Volunteer task list as requiring acknowledgement.
- `RESPONDING` incidents appear as acknowledged/responding tasks.
- `RESOLVED` incidents are excluded from active task counts and the active Volunteer list.
- Changing status to `OPEN` resets assignment metadata to `AVAILABLE`, but does not clear `responder` automatically.
- Changing status to `ASSIGNED` through Admin may not create a stable owner even if `responder` is changed.

## Missing and invalid assignment data

The following situations are not handled by a stable assignment model:

- Missing volunteer identity.
- Missing incident owner.
- Unknown assignment status.
- Stale assignment status conflicting with incident status.
- Reassignment from one responder to another.
- One volunteer attempting to accept another volunteer's task.
- Two incidents assigned without a stable assignment ID.
- Duplicate acceptance or completion.
- Assignment timestamps.
- Assignment cancellation/rejection.
- Assignment audit history.

Unknown assignment status values are normalized by status first; otherwise they may become `null` depending on the normalization path.

## Identified inconsistencies

1. `responder` is presentation text rather than a stable volunteer identity.
2. `assignmentStatus` is derived metadata duplicated beside incident status.
3. Mock responders are summary labels (`Available`, `Assigned`, `Busy`) rather than identities.
4. Admin reassignment changes a label and not a stable assignment owner.
5. Volunteer task eligibility is not based on ownership; any incident is effectively visible to the prototype task list.
6. Open incidents are acknowledged through the Volunteer UI even though no explicit assignment exists.
7. The Volunteer list derives all active incidents instead of only assigned incidents.
8. The Admin workflow permits direct status jumps not exposed to Volunteer workflow.
9. Completion removes an incident from the active list but does not remove assignment history or create audit metadata.
10. Status updates can overwrite assignment metadata in normalization.
11. `responder` and `assignmentStatus` can disagree: for example, status `OPEN` with a nonempty responder label.
12. No duplicate assignment or duplicate acceptance guard exists.
13. No assignment timestamps or stable assignment reference exists.
14. Prototype `LOCAL-*` service references are not persisted or attached to incident assignment state.

## Recommended minimal assignment model — RECOMMENDATION ONLY

Before backend integration, the team may consider a minimal frontend mapping that keeps assignment separate from incident status:

- Incident ID.
- Stable assignment ID.
- Stable assignee/volunteer ID.
- Assignment state.
- Assigned timestamp.
- Accepted timestamp, if acceptance is required.
- Responding/started timestamp, if required.
- Completed timestamp, if required.
- Assignment owner/last reassignment metadata.

The existing UI could initially consume a small assignment summary if a full assignment relation is deferred.

A minimal assignment state recommendation might reuse only existing incident-facing concepts:

- `OPEN` incident without a confirmed assignment.
- `ASSIGNED` incident with a stable assignee.
- `RESPONDING` incident with an active assignee.
- `RESOLVED` incident with completed assignment metadata.

This remains a recommendation. It does not imply an approved table, column or policy.

## Required Partner 2 decisions

Partner 2 must agree:

1. Whether assignment is stored separately or embedded in incident data.
2. Stable volunteer/user identity representation.
3. Whether one incident can have one or multiple assignees.
4. Whether a volunteer may accept an unassigned incident.
5. Whether assignment is required before Volunteer status actions.
6. Who may assign, reassign and unassign incidents.
7. Whether reassignment preserves assignment history.
8. Whether duplicate acceptance or assignment is permitted and how conflicts are prevented.
9. Canonical assignment state names.
10. Whether assignment status and incident status share a lifecycle or remain independent.
11. Whether Admin direct transitions remain allowed.
12. Whether Volunteer can resolve only assigned incidents.
13. Timestamp and audit requirements.
14. Backend authorization and RLS behavior.
15. What incident and assignment data is visible to each authenticated user.

## Backend integration prerequisites

Before assignment persistence is implemented:

- An agreed assignment representation must exist.
- Stable authenticated volunteer identity must exist.
- Assignment ownership and reassignment rules must be agreed.
- Duplicate assignment prevention must be enforced at the backend level.
- Assignment transitions must be validated server-side.
- Incident status transition rules must be reconciled with assignment state.
- Frontend route guards must remain UX-only until backend authorization is implemented.
- `prototypeVolunteerService.js` must be replaced or adapted to server-confirmed assignment operations.
- The Admin responder field must map to agreed stable identities rather than labels.
- Volunteer task loading must filter owned or eligible assignments according to approved rules.
- Reload, conflict, error and empty states must be defined.

## Prototype limitations

- No real volunteer identity.
- No assignment owner.
- No duplicate prevention.
- No persistence or reload behavior.
- No reassignment history.
- No assignment timestamps.
- No backend authorization.
- No realtime updates.
- Status and assignment metadata are local React state only.

No application source was modified for this audit. The existing prototype behavior remains unchanged.
