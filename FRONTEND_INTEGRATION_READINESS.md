# JASETU Frontend Integration Readiness

This document describes the current frontend implementation and proposed integration requirements. Proposed items are **NOT AGREED BACKEND CONTRACTS**.

## Current frontend architecture

- React 19 and Vite provide the application shell.
- React Router provides public and protected routes.
- `AuthProvider` owns the current frontend session placeholder and is mounted around the application.
- `IncidentProvider` owns the shared prototype incident collection and is mounted around the application.
- Pilgrim submission, Admin management and Volunteer operations consume the shared incident collection.
- Prototype state is retained only in memory for the current browser session. Reloading resets it.

## Implemented prototype modules

- Landing page and public navigation.
- Login UI with validation and a disabled backend integration placeholder.
- Pilgrim public interface and prototype report form.
- Admin dashboard using existing mock incident data and shared local incident state.
- Volunteer task dashboard using shared local incident state.
- MapLibre map with zone polygons and coordinate-based incident markers.
- Loading, error, empty and success UI primitives where applicable.

## Simulated modules

- Authentication/session state.
- Incident persistence.
- Volunteer assignment and authorization.
- Realtime updates.
- Emergency notifications.
- Live crowd, facility and map data.

## Current incident model implemented in the frontend

The following fields are used by current frontend code:

- `id`
- `type`
- `zone`
- `locationName`
- `coordinates`
- `priority`
- `status`
- `responder`
- `time`
- `description`
- `contact`
- `prototypeReference`
- `assignmentStatus`

These are frontend convenience fields, not agreed backend fields.

## Existing status values

Repository conventions currently use:

- `OPEN`
- `ASSIGNED`
- `RESPONDING`
- `RESOLVED`

User-facing labels used by the Admin interface:

- `OPEN` → Reported
- `ASSIGNED` → Acknowledged
- `RESPONDING` → Responding
- `RESOLVED` → Resolved

## Existing prototype transitions

Volunteer transitions:

- `OPEN` → `ASSIGNED`
- `ASSIGNED` → `RESPONDING`
- `RESPONDING` → `RESOLVED`

Admin transitions are limited to non-regressive supported transitions:

- `OPEN` → `ASSIGNED`, `RESPONDING`, or `RESOLVED`
- `ASSIGNED` → `RESPONDING` or `RESOLVED`
- `RESPONDING` → `RESOLVED`

These are frontend prototype rules, not backend workflow agreement.

## Prototype incident data flow

1. A Pilgrim submits a validated form.
2. `prototypeIncidentService` generates a unique prototype reference and returns a frontend incident object.
3. `IncidentProvider` prepends the incident if its ID is not already present.
4. Admin and Volunteer components consume the same collection.
5. Admin and Volunteer updates call shared `updateIncident` logic.
6. Assignment metadata is synchronized from current status values in the prototype store.
7. Reloading the browser recreates the original mock collection.

## Authentication and authorization readiness

**PROPOSED—NOT AGREED:** Backend authentication should establish a real session and return authorized role information.

The frontend currently:

- Has a login form.
- Has AuthContext and ProtectedRoute infrastructure.
- Redirects unauthenticated `/admin` and `/volunteer` requests to `/login`.
- Does not create fake sessions.
- Does not connect to a backend or enforce roles.

Backend work must answer:

- Authentication provider/session mechanism.
- Session restoration behavior.
- Refresh/logout behavior.
- Which routes each role may access.
- Role source and role value names.
- Unauthorized route behavior.
- Frontend route guards are navigation/access UX only and are not backend security boundaries.

## Incident integration readiness

**PROPOSED—NOT AGREED:** Future backend adapters should support incident creation, listing, detail retrieval and authorized updates.

Frontend UI expectations:

- Loading state while records load.
- Empty state when no records exist.
- Error state with retry behavior.
- Mutation loading and duplicate-submit protection.
- Stable incident identifiers.
- Status and priority representations agreed with backend partners.
- Error handling that does not expose internal technical errors.
- Preservation of prototype disclaimers until live data is active.

Unresolved backend questions:

- Exact incident identifiers and field names.
- Status enum/table representation.
- Priority/severity representation.
- Validation and deduplication rules.
- Incident creation source and ownership.
- Allowed administrative transitions.
- Allowed volunteer transitions.
- Pagination and sorting.
- Audit/history requirements.

## Assignment integration readiness

**PROPOSED—NOT AGREED:** Assignment lifecycle should be represented by a backend-provided assignment model when agreed.

The frontend needs to know:

- Assignment existence and ownership.
- Acknowledgement lifecycle.
- Reassignment rules.
- Completion rules.
- Available responder identity and counts.
- Whether one incident may have multiple responders.

## Realtime readiness

The current frontend has no realtime implementation.

**PROPOSED—NOT AGREED:** Future implementation may use approved realtime channels or events, but names and payloads remain unresolved.

UI requirements:

- Realtime updates must not be presented as live until backend transport is connected and tested.
- Reconnect behavior should be documented.
- Stale UI and conflict behavior should be specified.
- Existing prototype state should remain replaceable by a backend adapter.

## Zone and map readiness

The current MapLibre implementation uses static prototype GeoJSON polygons and coordinates.

Future backend integration questions:

- Source and format of zone geometry.
- Zone identifiers and names.
- Occupancy and capacity fields.
- Update cadence.
- Coordinate/provider policy.
- Incident map-coordinate availability.
- Missing-coordinate behavior.

## Facility readiness

The pilgrim facility list is explicitly simulated. Future integration questions:

- Facility identifier and category model.
- Public visibility.
- Zone relation.
- Coordinate availability.
- Open/closed or availability status.
- Capacity and operating-hours requirements.

## Environment variables

No secrets or backend environment variables are currently configured.

Future environment configuration should remain frontend-safe and must be agreed with backend partners. Service-role credentials must never be exposed to browser code.

## Required loading, error and empty states

- Authentication initialization state.
- Incident list loading/error/empty states.
- Incident detail loading/error states.
- Mutation loading and retry states.
- Map tile/loading/error states.
- Volunteer assignment loading/error/empty states.
- Pilgrim submission loading/error/success states.

## Backend-partner questions

Before production integration, confirm:

1. Authentication provider and session shape.
2. Canonical role model and role values.
3. Route and action authorization rules.
4. Incident data ownership and field names.
5. Status and priority representations.
6. Status-transition permissions.
7. Assignment model and lifecycle.
8. Facility and zone data models.
9. Map and coordinate data source.
10. Realtime transport, channels and payloads.
11. Environment variable and deployment configuration.
