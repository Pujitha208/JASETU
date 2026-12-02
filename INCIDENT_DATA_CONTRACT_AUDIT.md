# JASETU Incident Data Contract Audit

**Scope:** Documentation-only audit of the incident data currently implemented in the frontend. This document does not establish a backend contract, create a database schema, or authorize a Supabase operation.

## 1. Current implementation and data flow

### Shared frontend state

`IncidentProvider` in `src/context/IncidentContext.jsx` creates the current incident collection once at application startup:

1. It copies records from `SIMULATED_INCIDENTS` in `src/features/admin/mockAdminData.js`.
2. It adds frontend-only fields and derived descriptions.
3. It stores the collection in React state.
4. It exposes `incidents`, `addIncident`, and `updateIncident` through `IncidentContext`.
5. It remount/reset behavior restores the mock collection; it does not reload persisted data.

The provider is mounted around the application in `src/main.jsx`.

### Pilgrim submission flow

`IncidentReportForm.jsx` submits a validated in-memory report through `prototypeIncidentService.js`:

1. The form collects category, description, location and optional contact.
2. The prototype service waits briefly and creates a frontend incident object.
3. It generates `PROTOTYPE-{timestamp suffix}-{random suffix}`.
4. `addIncident` prepends the object to `IncidentProvider`.
5. The UI shows a prototype reference and explicitly says no database record or emergency notification occurred.

### Admin flow

`AdminPage.jsx` consumes `incidents` from `IncidentProvider` and passes the collection to:

- KPI calculations.
- `EventMapSection`.
- `IncidentManagementSection`.
- `RecentIncidentsSection`.

`IncidentManagementSection.jsx` supports client-side search, severity/status filtering, detail display and status/responder updates. Its `onUpdateIncident` callback calls `updateIncident` in `IncidentProvider`.

### Volunteer flow

`VolunteerPage.jsx` derives a task list directly from the same `IncidentProvider` collection.

It derives an additional `assignmentStatus` if one is absent and performs local transitions:

- `OPEN` to `ASSIGNED`.
- `ASSIGNED` to `RESPONDING`.
- `RESPONDING` to `RESOLVED`.

`prototypeVolunteerService.js` only returns a delayed local success result. `updateIncident` then changes the shared collection.

### Persistence limitations

The current implementation has no incident persistence service and no Supabase query or mutation.

- All incident state is memory-only and resets on reload.
- Prototype Pilgrim IDs are client-generated display identifiers, not database keys.
- No server timestamps or backend audit values are used.
- No concurrency/versioning/optimistic conflict handling exists.
- No realtime synchronization exists.
- No backend assignment model exists.
- No incident contacts or locations are transmitted to Supabase.

## 2. Actual incident fields found in the frontend

| Field | Actual value/source | Used by |
|---|---|---|
| `id` | Mock `INC-###` value or prototype `PROTOTYPE-*` reference | All incident lists, selection, map and tests |
| `type` | Pilgrim category or mock incident category | Search, table, modal, volunteer task title |
| `zone` | Existing mock zone such as `Zone A` or parsed `Zone A-D` text | Filtering, display, map/mock zone calculations |
| `locationName` | Mock landmark text or Pilgrim free-text location | Admin/detail, volunteer and map metadata |
| `coordinates` | Longitude/latitude pair for existing mock incidents; `null` for Pilgrim reports | MapLibre marker rendering |
| `priority` | `Critical`, `High`, `Medium`, `Low` | Admin filtering, dashboard KPI, detail and volunteer display |
| `status` | `OPEN`, `ASSIGNED`, `RESPONDING`, `RESOLVED` | Lists, filters, KPIs, transitions, map active-incident calculations |
| `responder` | Mock text such as `Assigned`, `Available`, or empty string | Admin responder field and volunteer assignment presentation |
| `time` | Relative display strings such as `4 mins ago`, or `Just now` | Incident lists and detail |
| `description` | Derived mock description or submitted Pilgrim short description | Volunteer modal/detail context |
| `contact` | Optional Pilgrim phone text or `null` | Submitted prototype object; not currently displayed in Admin/Volunteer UI |
| `prototypeReference` | Prototype submission reference or `null` | Pilgrim confirmation only |
| `assignmentStatus` | `AVAILABLE`, `PENDING_ACKNOWLEDGEMENT`, `ACKNOWLEDGED`, `COMPLETED` | Volunteer task derivation and counts |

No documented backend field names correspond to this frontend structure. These names are implementation facts, not an agreed database contract.

## 3. Current status values

### Incident status

The only incident status values present are:

- `OPEN`
- `ASSIGNED`
- `RESPONDING`
- `RESOLVED`

Admin display labels are different from the stored values:

- `OPEN` → Reported
- `ASSIGNED` → Acknowledged
- `RESPONDING` → Responding
- `RESOLVED` → Resolved

### Prototype assignment/status metadata

A separate frontend-only assignment representation uses:

- `AVAILABLE`
- `PENDING_ACKNOWLEDGEMENT`
- `ACKNOWLEDGED`
- `COMPLETED`

This is derived from incident status in `prototypeIncidentStore.js`; it is not a database assignment model.

### Zone/status values

Zone records contain separate status values:

- `NORMAL`
- `BUSY`
- `HIGH_OCCUPANCY`
- `RESTRICTED`

These describe simulated zones, not incident status.

## 4. Current category values

The Pilgrim form currently defines:

- `Medical assistance`
- `Lost person`
- `Crowd congestion`
- `Route blockage`
- `General assistance`

Mock incidents also use:

- `Medical assistance`
- `Route blockage`
- `Lost person`
- `General assistance`

`Crowd congestion` exists only as a Pilgrim submission option currently.

## 5. Current priority values

The frontend uses:

- `Critical`
- `High`
- `Medium`
- `Low`

Pilgrim submissions currently assign `Medium` automatically. The submitted category does not change priority.

Existing mock incidents demonstrate mixed priority values.

## 6. Current location representation

### Text location

Both mock and new incidents contain a free-text location name:

- `locationName`
- Mock `zone` is separately stored as `Zone A` through `Zone D`.
- Pilgrim location is free text with an optional parsed zone prefix.

If the input begins with `Zone A-D`, the prototype service extracts that text for `zone`; otherwise `zone` is `Unassigned zone`.

### Coordinate representation

- Mock incidents contain an array in `[longitude, latitude]` order.
- Pilgrim reports set `coordinates: null`; no browser geolocation is performed.
- `EventMapSection.jsx` filters incident markers to entries with coordinate arrays containing two elements.

This representation is suitable for map usage but not evidence of an agreed coordinate storage format.

## 7. Current assignment representation

The repository currently conflates incident ownership and assignment presentation in `responder`:

- Empty string = not assigned/available.
- `Assigned` or `Available` = mock presentation text, not a stable responder identity.

The frontend also derives `assignmentStatus` values locally:

- `AVAILABLE`
- `PENDING_ACKNOWLEDGEMENT`
- `ACKNOWLEDGED`
- `COMPLETED`

No stable volunteer/responder identity, assignment ID, assigned-at timestamp or completion timestamp is represented.

## 8. Timestamp representation

Only display-oriented timestamps exist:

- `time: '4 mins ago'` and similar mock strings.
- `time: 'Just now'` for Pilgrim submissions.

No actual created-at/updated-at/resolved-at timestamps are represented consistently.

The prototype volunteer service also creates a temporary `LOCAL-*` reference, but this is not incident state.

## 9. Identified inconsistencies and duplicate representations

1. `responder` is used as a status/presentation label rather than a responder identifier.
2. Assignment status is duplicated in `assignmentStatus` and derived again in `VolunteerPage.jsx`.
3. `zone` and `locationName` are separate fields, but neither is linked to an agreed zone or location model.
4. `time` is a display string, not a real timestamp.
5. Pilgrim priority is always `Medium`; no priority selection or backend rule exists.
6. Pilot category `Crowd congestion` exists in the form but not in mock incidents.
7. Mock incident IDs use `INC-###`, while Pilgrim IDs use `PROTOTYPE-*`.
8. Prototype references are separate display/creation values rather than stable server identifiers.
9. Mock coordinates are used by MapLibre, but Pilgrim reports have no coordinates.
10. `STATUS_LABELS` in Admin management maps incident status values to user-facing labels, while `StatusBadge.jsx` maintains a separate display label map.
11. Volunteer and Admin transition rules differ: Volunteer moves linearly; Admin permits direct transitions including `OPEN` to `RESPONDING` or `RESOLVED`.
12. Submitted contact details exist in the frontend object but are not surfaced in Admin or Volunteer incident details.
13. Existing mock data contains derived `description` values added at provider initialization, creating frontend-only incident content.
14. The provider has no loading, fetch or retry state for initial persistence integration.

## 10. Recommended minimal contract — RECOMMENDATION ONLY

The following is a planning recommendation, not an approved schema or API contract.

A future adapter may need a normalized incident shape such as:

- stable incident identifier
- category/type
- short description
- zone identifier or null
- human-readable location
- optional coordinates
- canonical priority
- canonical status
- optional source/reporting identity
- created timestamp
- updated timestamp
- resolved timestamp, if required
- optional contact value
- assignment summary or assignment identifier, kept separate if assignments are modeled independently

Recommended frontend boundary rules:

1. Preserve the existing UI field names in the view model until backend integration mapping is agreed.
2. Add a mapping/adapter layer between backend payloads and the frontend incident shape.
3. Use one canonical status value and one canonical priority value through the adapter.
4. Keep assignment data separate from incident status in the data model, even if the MVP initially returns a small assignment summary.
5. Store timestamps as structured backend values and format relative time only in the UI.
6. Keep prototype IDs separate from server IDs until a contract defines one stable ID source.
7. Represent missing coordinates explicitly as `null` and continue filtering MapLibre markers safely.
8. Preserve prototype mode as an explicit fallback, never silently mixing mock and live incident collections.

## 10A. Finalized prototype lifecycle logic

The incident lifecycle is now centralized in `src/lib/incidentLifecycle.js` and is prototype-only. It does not represent backend authorization.

### Shared status set

- `OPEN`
- `ASSIGNED`
- `RESPONDING`
- `RESOLVED`

### Admin prototype workflow

Admin may keep the current existing transitions:

- `OPEN` → `OPEN`, `ASSIGNED`, `RESPONDING`, `RESOLVED`
- `ASSIGNED` → `ASSIGNED`, `RESPONDING`, `RESOLVED`
- `RESPONDING` → `RESPONDING`, `RESOLVED`
- `RESOLVED` → `RESOLVED`

Same-status transitions are allowed for display/save compatibility. Reverse transitions and unknown-status transitions are rejected.

### Volunteer prototype workflow

Volunteer keeps the existing least-disruptive linear workflow:

- `OPEN` → `OPEN`, `ASSIGNED`
- `ASSIGNED` → `ASSIGNED`, `RESPONDING`
- `RESPONDING` → `RESPONDING`, `RESOLVED`
- `RESOLVED` → `RESOLVED`

The Volunteer UI does not expose reverse or unsupported jumps. The former direct `ASSIGNED` → `RESOLVED` behavior was not implemented by the Volunteer workflow and remains unsupported.

### Conflict decision

The existing conflict was that Admin permitted direct transitions while Volunteer used a linear sequence. The least-disruptive compatible approach keeps workflow-specific rules: Admin retains its existing options, and Volunteer retains its existing sequence. This is prototype UI logic only. Neither workflow establishes backend permission or role authorization.

## 10A. Current shared incident validation rules

Prototype incident submission now uses `src/lib/incidentValidation.js` for centralized UI/service validation.

- Categories are limited to the five values currently used by the Pilgrim form.
- Priorities are limited to `Critical`, `High`, `Medium`, and `Low`.
- Descriptions must contain 10–500 normalized characters.
- Locations/landmarks must contain a value and may contain up to 200 normalized characters.
- Contact is optional and, when supplied, must fit the existing prototype phone format.
- Input text is normalized by trimming and collapsing repeated whitespace.
- Prototype references are checked against both `id` and `prototypeReference` values in the current collection.
- Coordinates remain optional and no geolocation is requested.
- Validation is frontend prototype quality control only; it does not replace backend validation.

The existing prototype priority remains `Medium` for Pilgrim submissions. Category, priority and contact retention requirements remain unresolved backend contract decisions.

## 11. Decisions that require team/partner agreement

The following remain unresolved:

1. Canonical incident collection/table identifier.
2. Stable server incident ID and primary-key type.
3. Exact incident field names and types.
4. Whether category and priority are enum values or reference data.
5. Whether status is enum-like or independently modeled.
6. Whether status transitions are server-authorized or only UI validated.
7. Whether `zone` is an identifier, name or relation.
8. Location storage: free text, structured coordinates or both.
9. Coordinate precision and longitude/latitude representation.
10. Whether optional contact data may be stored and who may read it.
11. Whether Pilgrim report submission requires authentication.
12. Whether volunteer assignment is one assignee or multiple assignees.
13. Assignment field structure and lifecycle.
14. Assignment/user identity representation.
15. Pilot/production responder availability representation.
16. Created, updated and resolved timestamp requirements.
17. Pagination and incident ordering.
18. Duplicate-submission/deduplication behavior.
19. Audit/history requirements.
20. Read, create and update permissions for each frontend workflow.
21. RLS behavior and public/private incident visibility.

## 12. Backend integration prerequisites

Before incident persistence can be implemented:

- Approve an incident field contract.
- Agree canonical status and priority values.
- Agree category values and whether new categories are extensible.
- Agree zone/location representation.
- Agree stable IDs and prototype-ID handling.
- Agree assignment structure.
- Agree timestamps and audit fields.
- Agree authentication and role/permission rules through an approved backend contract.
- Agree RLS/read/write behavior.
- Agree duplicate-submission and mutation response behavior.
- Define loading, error and refresh behavior for a server-backed provider.

Until these decisions exist, the prototype should remain the source of truth and must remain explicitly labelled as simulated.

## 13. Files inspected

- `src/context/IncidentContext.jsx`
- `src/hooks/useIncidents.js`
- `src/context/incidentContext.js`
- `src/services/prototypeIncidentService.js`
- `src/services/prototypeVolunteerService.js`
- `src/lib/prototypeIncidentStore.js`
- `src/features/pilgrim/IncidentReportForm.jsx`
- `src/features/admin/mockAdminData.js`
- `src/features/admin/IncidentManagementSection.jsx`
- `src/features/admin/RecentIncidentsSection.jsx`
- `src/features/admin/EventMapSection.jsx`
- `src/features/admin/mockMapData.js`
- `src/features/volunteer/VolunteerTaskModal.jsx`
- `src/pages/AdminPage.jsx`
- `src/pages/VolunteerPage.jsx`
- `src/pages/PilgrimPage.jsx`
- `FRONTEND_INTEGRATION_PROPOSAL.md`
- `FRONTEND_INTEGRATION_READINESS.md`
- `BACKEND_INTEGRATION_PLAN.md`
- `SUPABASE_SETUP.md`
- `tests/prototypeIncidentStore.test.js`
