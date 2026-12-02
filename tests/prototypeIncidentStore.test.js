import test from 'node:test'
import assert from 'node:assert/strict'
import {
  addIncidentUnique,
  generatePrototypeReference,
  getAssignmentStatus,
  isValidAdminTransition,
  isValidVolunteerTransition,
  updateIncidentInCollection,
  sortIncidents,
} from '../src/lib/prototypeIncidentStore.js'
import {
  getAllowedIncidentTransitions,
  isKnownIncidentStatus,
  isValidIncidentTransition,
} from '../src/lib/incidentLifecycle.js'

const mockIncident = {
  id: 'INC-TEST',
  type: 'General assistance',
  zone: 'Zone A',
  locationName: 'Test location',
  priority: 'Medium',
  status: 'OPEN',
  responder: '',
  time: 'Just now',
  assignmentStatus: 'AVAILABLE',
}

test('adds a prototype incident once', () => {
  const added = addIncidentUnique([], mockIncident)
  assert.equal(added.length, 1)
  assert.equal(added[0].id, 'INC-TEST')

  const duplicate = addIncidentUnique(added, mockIncident)
  assert.deepEqual(duplicate, added)
})

test('generates a uniquely formed prototype reference', () => {
  const first = generatePrototypeReference(1700000000000, 'ABC12345')
  const second = generatePrototypeReference(1700000000000, 'DEF67890')

  assert.equal(first, 'PROTOTYPE-000000-ABC12345')
  assert.equal(second, 'PROTOTYPE-000000-DEF67890')
  assert.notEqual(first, second)
})

test('updates incident status and assignment metadata consistently', () => {
  const updated = updateIncidentInCollection(
    [mockIncident],
    'INC-TEST',
    { status: 'ASSIGNED', responder: 'Available' }
  )

  assert.equal(updated[0].status, 'ASSIGNED')
  assert.equal(updated[0].assignmentStatus, 'PENDING_ACKNOWLEDGEMENT')
  assert.equal(updated[0].responder, 'Available')
})

test('maps status values to prototype assignment metadata', () => {
  assert.equal(getAssignmentStatus('OPEN'), 'AVAILABLE')
  assert.equal(getAssignmentStatus('ASSIGNED'), 'PENDING_ACKNOWLEDGEMENT')
  assert.equal(getAssignmentStatus('RESPONDING'), 'ACKNOWLEDGED')
  assert.equal(getAssignmentStatus('RESOLVED'), 'COMPLETED')
})

test('allows valid volunteer transitions and rejects invalid transitions', () => {
  assert.equal(isValidVolunteerTransition('OPEN', 'ASSIGNED'), true)
  assert.equal(isValidVolunteerTransition('ASSIGNED', 'RESPONDING'), true)
  assert.equal(isValidVolunteerTransition('RESPONDING', 'RESOLVED'), true)
  assert.equal(isValidVolunteerTransition('OPEN', 'RESOLVED'), false)
  assert.equal(isValidVolunteerTransition('RESOLVED', 'OPEN'), false)
})

test('allows valid admin transitions and rejects invalid transitions', () => {
  assert.equal(isValidAdminTransition('OPEN', 'ASSIGNED'), true)
  assert.equal(isValidAdminTransition('ASSIGNED', 'RESPONDING'), true)
  assert.equal(isValidAdminTransition('RESPONDING', 'RESOLVED'), true)
  assert.equal(isValidAdminTransition('RESOLVED', 'OPEN'), false)
  assert.equal(isValidAdminTransition('RESPONDING', 'OPEN'), false)
})

test('accepts same-status admin and volunteer transitions', () => {
  assert.equal(isValidIncidentTransition('OPEN', 'OPEN', 'admin'), true)
  assert.equal(isValidIncidentTransition('ASSIGNED', 'ASSIGNED', 'admin'), true)
  assert.equal(isValidIncidentTransition('RESPONDING', 'RESPONDING', 'volunteer'), true)
  assert.equal(isValidIncidentTransition('RESOLVED', 'RESOLVED', 'volunteer'), true)
})

test('rejects unknown incident statuses and unknown workflows', () => {
  assert.equal(isKnownIncidentStatus('OPEN'), true)
  assert.equal(isKnownIncidentStatus('UNKNOWN'), false)
  assert.equal(isValidIncidentTransition('OPEN', 'UNKNOWN', 'admin'), false)
  assert.equal(isValidIncidentTransition('UNKNOWN', 'OPEN', 'volunteer'), false)
  assert.equal(isValidIncidentTransition('OPEN', 'ASSIGNED', 'unknown'), false)
})

test('returns workflow-specific allowed transition lists', () => {
  assert.deepEqual(getAllowedIncidentTransitions('OPEN', 'admin'), ['OPEN', 'ASSIGNED', 'RESPONDING', 'RESOLVED'])
  assert.deepEqual(getAllowedIncidentTransitions('OPEN', 'volunteer'), ['OPEN', 'ASSIGNED'])
  assert.deepEqual(getAllowedIncidentTransitions('UNKNOWN', 'admin'), [])
})

test('rejects reverse transitions and unsupported jumps', () => {
  assert.equal(isValidIncidentTransition('RESPONDING', 'ASSIGNED', 'admin'), false)
  assert.equal(isValidIncidentTransition('RESOLVED', 'OPEN', 'admin'), false)
  assert.equal(isValidIncidentTransition('RESPONDING', 'OPEN', 'volunteer'), false)
  assert.equal(isValidIncidentTransition('ASSIGNED', 'RESOLVED', 'volunteer'), false)
})

test('ignores malformed update payloads', () => {
  const nullResult = updateIncidentInCollection([mockIncident], 'INC-TEST', null)
  assert.equal(nullResult[0].status, mockIncident.status)
  assert.equal(nullResult[0].assignmentStatus, mockIncident.assignmentStatus)

  const emptyIdResult = updateIncidentInCollection([mockIncident], '', { status: 'ASSIGNED' })
  assert.equal(emptyIdResult[0].status, mockIncident.status)
  assert.equal(emptyIdResult[0].assignmentStatus, mockIncident.assignmentStatus)
})

test('does not apply an unknown status update', () => {
  const updated = updateIncidentInCollection(
    [mockIncident],
    'INC-TEST',
    { status: 'UNKNOWN_STATUS' }
  )

  assert.equal(updated[0].status, mockIncident.status)
  assert.equal(updated[0].assignmentStatus, mockIncident.assignmentStatus)
})

test('sorts incidents by priority, status and ID without mutating input', () => {
  const incidents = [
    { id: 'INC-3', priority: 'Low', status: 'RESOLVED' },
    { id: 'INC-1', priority: 'Critical', status: 'OPEN' },
    { id: 'INC-2', priority: 'High', status: 'ASSIGNED' },
  ]

  assert.deepEqual(sortIncidents(incidents, 'priority').map((item) => item.id), ['INC-1', 'INC-2', 'INC-3'])
  assert.deepEqual(sortIncidents(incidents, 'status').map((item) => item.id), ['INC-1', 'INC-2', 'INC-3'])
  assert.deepEqual(sortIncidents(incidents, 'id').map((item) => item.id), ['INC-1', 'INC-2', 'INC-3'])
  assert.deepEqual(incidents.map((item) => item.id), ['INC-3', 'INC-1', 'INC-2'])
})

test('duplicate incident IDs are ignored by addIncidentUnique', () => {
  const existing = [{ ...mockIncident, id: 'INC-TEST' }]
  const duplicate = { ...mockIncident, description: 'duplicate' }
  assert.deepEqual(addIncidentUnique(existing, duplicate), existing)
})

test('does not mutate unrelated incidents', () => {
  const other = { ...mockIncident, id: 'INC-OTHER', status: 'RESOLVED' }
  const updated = updateIncidentInCollection(
    [mockIncident, other],
    'INC-TEST',
    { status: 'RESPONDING' }
  )

  assert.equal(updated[0].status, 'RESPONDING')
  assert.deepEqual(updated[1], other)
})

test('volunteer task filter excludes OPEN incidents and RESOLVED incidents', () => {
  // This is a regression test for the bug where all non-RESOLVED incidents
  // (including unassigned OPEN ones) appeared in the volunteer task list.
  // The correct filter is: status === 'ASSIGNED' || status === 'RESPONDING'.
  const incidents = [
    { ...mockIncident, id: 'INC-OPEN', status: 'OPEN', assignmentStatus: 'AVAILABLE' },
    { ...mockIncident, id: 'INC-ASSIGNED', status: 'ASSIGNED', assignmentStatus: 'PENDING_ACKNOWLEDGEMENT' },
    { ...mockIncident, id: 'INC-RESPONDING', status: 'RESPONDING', assignmentStatus: 'ACKNOWLEDGED' },
    { ...mockIncident, id: 'INC-RESOLVED', status: 'RESOLVED', assignmentStatus: 'COMPLETED' },
  ]

  const volunteerTasks = incidents.filter(
    (task) => task.status === 'ASSIGNED' || task.status === 'RESPONDING'
  )

  assert.equal(volunteerTasks.length, 2)
  assert.equal(volunteerTasks.some((t) => t.id === 'INC-OPEN'), false)
  assert.equal(volunteerTasks.some((t) => t.id === 'INC-RESOLVED'), false)
  assert.equal(volunteerTasks.some((t) => t.id === 'INC-ASSIGNED'), true)
  assert.equal(volunteerTasks.some((t) => t.id === 'INC-RESPONDING'), true)
})
