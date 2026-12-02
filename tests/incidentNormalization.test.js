import test from 'node:test'
import assert from 'node:assert/strict'
import {
  getNormalizedAssignmentStatus,
  normalizeIncident,
  normalizeIncidentList,
  normalizeIncidentUpdate,
} from '../src/lib/incidentNormalization.js'

const validIncident = {
  id: 'INC-204',
  type: 'Medical assistance',
  zone: '  Zone A  ',
  locationName: '  Main Ghat  ',
  coordinates: [80.6453, 16.5075],
  priority: 'High',
  status: 'RESPONDING',
  responder: '  Assigned  ',
  time: '4 mins ago',
  description: '  Provide assistance  ',
  contact: null,
  prototypeReference: null,
  assignmentStatus: 'ACKNOWLEDGED',
}

test('normalizes a valid incident without changing its ID', () => {
  const normalized = normalizeIncident(validIncident)

  assert.equal(normalized.id, 'INC-204')
  assert.equal(normalized.type, 'Medical assistance')
  assert.equal(normalized.zone, 'Zone A')
  assert.equal(normalized.locationName, 'Main Ghat')
  assert.deepEqual(normalized.coordinates, [80.6453, 16.5075])
  assert.equal(normalized.priority, 'High')
  assert.equal(normalized.status, 'RESPONDING')
  assert.equal(normalized.responder, 'Assigned')
  assert.equal(normalized.assignmentStatus, 'ACKNOWLEDGED')
})

test('handles missing optional fields safely', () => {
  const normalized = normalizeIncident({
    id: 'INC-NEW',
    type: 'General assistance',
    zone: null,
    locationName: 'Unknown location',
    priority: 'Medium',
    status: 'OPEN',
  })

  assert.equal(normalized.coordinates, null)
  assert.equal(normalized.description, null)
  assert.equal(normalized.contact, null)
  assert.equal(normalized.prototypeReference, null)
  assert.equal(normalized.assignmentStatus, 'AVAILABLE')
  assert.equal(normalized.createdAt, undefined)
})

test('handles missing and invalid coordinates safely', () => {
  assert.equal(normalizeIncident({ ...validIncident, coordinates: undefined }).coordinates, null)
  assert.equal(normalizeIncident({ ...validIncident, coordinates: [80.6453] }).coordinates, null)
  assert.equal(normalizeIncident({ ...validIncident, coordinates: ['west', 'north'] }).coordinates, null)
})

test('rejects unknown status values instead of inventing a status', () => {
  const normalized = normalizeIncident({ ...validIncident, status: 'UNKNOWN_STATUS' })
  assert.equal(normalized.status, null)
  assert.equal(normalized.assignmentStatus, null)
})

test('keeps unsupported categories out of normalized category and priority values strict', () => {
  assert.equal(normalizeIncident({ ...validIncident, type: 'Unknown category' }).type, null)
  assert.equal(normalizeIncident({ ...validIncident, priority: 'Urgent' }).priority, null)
  assert.equal(normalizeIncident({ ...validIncident, priority: '  High  ' }).priority, 'High')
})

test('derives assignment status consistently from incident status', () => {
  assert.equal(getNormalizedAssignmentStatus('OPEN'), 'AVAILABLE')
  assert.equal(getNormalizedAssignmentStatus('ASSIGNED'), 'PENDING_ACKNOWLEDGEMENT')
  assert.equal(getNormalizedAssignmentStatus('RESPONDING'), 'ACKNOWLEDGED')
  assert.equal(getNormalizedAssignmentStatus('RESOLVED'), 'COMPLETED')
  assert.equal(getNormalizedAssignmentStatus('UNKNOWN'), null)
})

test('preserves ACKNOWLEDGED assignment status for ASSIGNED incidents after volunteer acknowledgement', () => {
  // A volunteer acknowledges an ASSIGNED incident. The assignmentStatus becomes
  // ACKNOWLEDGED while status stays ASSIGNED. Normalization must not overwrite
  // ACKNOWLEDGED back to PENDING_ACKNOWLEDGEMENT on subsequent save/reload.
  assert.equal(getNormalizedAssignmentStatus('ASSIGNED', 'ACKNOWLEDGED'), 'ACKNOWLEDGED')
  assert.equal(getNormalizedAssignmentStatus('ASSIGNED', 'PENDING_ACKNOWLEDGEMENT'), 'PENDING_ACKNOWLEDGEMENT')
  assert.equal(getNormalizedAssignmentStatus('ASSIGNED', undefined), 'PENDING_ACKNOWLEDGEMENT')
  assert.equal(getNormalizedAssignmentStatus('ASSIGNED', 'AVAILABLE'), 'PENDING_ACKNOWLEDGEMENT')
})

test('normalizes incident preserving ACKNOWLEDGED on save/reload cycle', () => {
  // Simulates what savePrototypeIncidents does: normalizeIncident is called
  // again on every incident before JSON serialisation. ACKNOWLEDGED must survive.
  const acknowledged = normalizeIncident({
    id: 'INC-ACK',
    type: 'General assistance',
    locationName: 'Zone A',
    priority: 'Medium',
    status: 'ASSIGNED',
    assignmentStatus: 'ACKNOWLEDGED',
  })
  assert.equal(acknowledged.assignmentStatus, 'ACKNOWLEDGED')

  // A second normalization pass (simulating reload) must also preserve it.
  const reloaded = normalizeIncident(acknowledged)
  assert.equal(reloaded.assignmentStatus, 'ACKNOWLEDGED')
})

test('preserves existing IDs and prototype references', () => {
  const existingPrototype = normalizeIncident({
    id: 'PROTOTYPE-123456-ABCDEF',
    prototypeReference: 'PROTOTYPE-123456-ABCDEF',
    type: 'Medical assistance',
  })

  assert.equal(existingPrototype.id, 'PROTOTYPE-123456-ABCDEF')
  assert.equal(existingPrototype.prototypeReference, 'PROTOTYPE-123456-ABCDEF')
})

test('normalizes lists and repeated normalization is stable', () => {
  const first = normalizeIncident(validIncident)
  const second = normalizeIncident(first)
  assert.deepEqual(second, first)
  assert.deepEqual(normalizeIncidentList([validIncident]), [first])
})

test('normalizes partial updates against an existing incident', () => {
  const updated = normalizeIncidentUpdate('INC-204', { status: 'RESOLVED' }, validIncident)

  assert.equal(updated.id, 'INC-204')
  assert.equal(updated.status, 'RESOLVED')
  assert.equal(updated.assignmentStatus, 'COMPLETED')
  assert.equal(updated.locationName, 'Main Ghat')
})
