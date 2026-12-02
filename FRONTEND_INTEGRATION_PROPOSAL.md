# Frontend Integration Proposal (PROPOSED — NOT AGREED)

This document records unresolved integration decisions for backend/frontend coordination. It proposes working questions and does not establish final contracts. Every proposed name, field, status, permission or event is **PROPOSED**, not AGREED, until the frontend and backend partners confirm it.

## Supabase and project configuration

- **PROPOSED:** Use Supabase Auth and Supabase Data API for the frontend.
- **PROPOSED:** Keep service-role credentials exclusively on the backend; expose only publishable/public configuration to the browser.
- **PROPOSED:** Store environment configuration under Vite environment variables, subject to backend confirmation.
- **UNRESOLVED:** Supabase project identifiers, schema names, table names and public/authenticated client configuration.

## Authentication and role storage

- **PROPOSED:** Use Supabase Auth sessions for identity.
- **PROPOSED:** Store role claims in a backend-controlled custom claim or a profile/role relation rather than trusting a client-editable field.
- **PROPOSED role values:** `admin`, `volunteer`, `pilgrim`.
- **UNRESOLVED:** Canonical role values, role model, role assignment authority, impersonation behavior, session refresh behavior and unauthorized-route redirects.

## Incidents

- **PROPOSED incident table name:** `incidents`.
- **PROPOSED fields:**
  - `id`
  - `type`
  - `zone_id`
  - `location_name`
  - `longitude`
  - `latitude`
  - `priority`
  - `status`
  - `assigned_responder_id`
  - `reported_at`
  - `updated_at`
  - `resolved_at`
- **PROPOSED status values:** `open`, `assigned`, `responding`, `resolved`.
- **PROPOSED priority/severity values:** `critical`, `high`, `medium`, `low`.
- **UNRESOLVED:** Exact table and column names, primary-key type, enum/table representation, status transition rules, who may change status, assignment rules, audit fields, source/reporting identity and pagination/cursor contract.

## Volunteer assignments

- **PROPOSED:** Represent assignments separately from incident records using an assignment relation rather than embedding a free-text responder name.
- **PROPOSED assignment fields:**
  - `incident_id`
  - `volunteer_id`
  - `assigned_at`
  - `accepted_at`
  - `completed_at`
  - `assignment_status`
- **PROPOSED assignment status values:** `pending`, `assigned`, `accepted`, `busy`, `completed`, `cancelled`.
- **UNRESOLVED:** Whether responders are volunteers, staff or teams; whether an incident supports one or multiple assignees; reassignment and conflict rules; availability data source; assignment authorization.

## RLS permissions

- **PROPOSED:** Enforce role and record ownership at Supabase RLS level, not only in React routes.
- **PROPOSED:** Pilgrims may submit allowed reports and read only approved public data.
- **PROPOSED:** Volunteers may read assigned incidents and update explicitly permitted assignment/report fields.
- **PROPOSED:** Admins may read operational records and perform authorized assignment/status transitions.
- **UNRESOLVED:** Exact policy definitions, public read access, field-level restrictions, audit-log visibility, service-role/backend exceptions and whether facilities and zones are public or role restricted.

## Zones and crowd data

- **PROPOSED zone fields:**
  - `id`
  - `name`
  - `capacity`
  - `occupancy`
  - `percentage`
  - `status`
  - `trend`
  - `geometry`
  - `updated_at`
- **PROPOSED status values:** `normal`, `busy`, `high_occupancy`, `restricted`.
- **UNRESOLVED:** Geometry storage format, table names, spatial plugin requirements, sensor or aggregation source, update cadence, capacity and occupancy units, and whether zone colors remain presentation derived or are persisted.

## Facilities

- **PROPOSED facility fields:**
  - `id`
  - `name`
  - `type`
  - `zone_id`
  - `longitude`
  - `latitude`
  - `status`
  - `capacity`
  - `updated_at`
- **UNRESOLVED:** Canonical facility types, table name, public visibility, availability semantics, operating-hours fields, live occupancy support and emergency contacts.

## SOS submissions

- **PROPOSED SOS fields:**
  - `id`
  - `reporter_id`
  - `type`
  - `description`
  - `longitude`
  - `latitude`
  - `zone_id`
  - `status`
  - `submitted_at`
- **UNRESOLVED:** Anonymous submission support, contact details, media uploads, consent requirements, deduplication, acknowledgement behavior, escalation rules, retention policy and whether SOS creates an incident directly or enters a moderation/triage flow.

## Realtime

- **PROPOSED:** Supabase Realtime may publish incident, zone and assignment updates.
- **PROPOSED event names/channels:** `incident_changes`, `zone_changes`, `assignment_changes`.
- **UNRESOLVED:** Channel names, broadcast/postgres-change choice, filter syntax, authorization, event payload shape, duplicate/order handling, reconnect behavior and fallback polling.

## Frontend error and loading expectations

- **PROPOSED:** List endpoints provide loading, empty, partial-error and retry states.
- **PROPOSED:** Mutations return the updated record or a confirmed operation result.
- **UNRESOLVED:** Error body format, status codes, pagination format, idempotency keys and client retry policy.

## Agreement process

Before implementation, the backend partner must confirm or correct:

1. Tables and columns.
2. Allowed enum values and type representations.
3. Role storage and RLS behavior.
4. Assignment ownership and lifecycle.
5. Facility and zone schemas.
6. SOS submission and escalation behavior.
7. Realtime channel scope and payloads.
8. Authentication redirects and unauthorized behavior.

Until those items are agreed, no frontend integration code should silently finalize these values.

## Incident persistence contract gap — PARTNER 2 DECISION REQUIRED

No approved incident persistence contract is present in this repository. The following required documents are missing:

- `PROJECT_RULES.md`
- `PRODUCT_SPEC.md`
- `API_CONTRACT.md`
- `DATABASE_SCHEMA.md`

The existing `incidents` proposal and the current frontend convenience fields must not be treated as an agreed schema. Partner 2 must provide or approve:

1. The incident collection/table identifier.
2. Exact incident field names and types.
3. The source of incident IDs and prototype-reference handling.
4. Canonical status values and user-facing labels.
5. Canonical priority/severity values.
6. Zone representation and location fields.
7. Optional contact-data storage and privacy rules.
8. Assignment representation and assignment lifecycle.
9. Authentication requirements for Pilgrim submission.
10. Admin incident read/update permissions.
11. Volunteer incident read/update permissions.
12. Row-level security behavior.
13. Read ordering, pagination and filtering expectations.
14. Mutation response shape and duplicate-submission handling.

### Safe frontend adapter preparation status

- **PROPOSED:** Add a dedicated incident repository interface later, behind `IncidentContext`.
- **PROPOSED:** Keep the existing prototype store usable until an approved contract exists.
- **PROHIBITED NOW:** Direct table queries, inserts, updates or realtime subscriptions.
- **PROHIBITED NOW:** Creating or assuming database tables/columns.
- **PROHIBITED NOW:** Modifying database migrations or backend RLS.
