import test from 'node:test'
import assert from 'node:assert/strict'
import { SIMULATED_INCIDENTS } from '../src/features/admin/mockAdminData.js'
import { formatAssignmentTime } from '../src/features/volunteer/mockVolunteerData.js'
import { computeDashboardAnalytics, computeOperationalInsights } from '../src/lib/adminAnalytics.js'
import { isValidIncidentTransition } from '../src/lib/incidentLifecycle.js'
import { normalizeIncident, normalizeIncidentList } from '../src/lib/incidentNormalization.js'
import { generateUniquePrototypeReference, validateIncidentSubmission } from '../src/lib/incidentValidation.js'
import { addIncidentUnique, getAssignmentStatus, updateIncidentInCollection } from '../src/lib/prototypeIncidentStore.js'
import { INCIDENT_STORAGE_KEY, loadPrototypeIncidents, savePrototypeIncidents } from '../src/lib/prototypePersistence.js'

const createInitialIncidents = () =>
  SIMULATED_INCIDENTS.map((incident) =>
    normalizeIncident({
      ...incident,
      assignmentStatus: getAssignmentStatus(incident.status),
    })
  )

test('end-to-end Admin -> Volunteer -> reload -> Admin workflow preserves state', () => {
  // 1. Admin views OPEN incident INC-203 and assigns a responder
  let incidents = createInitialIncidents()
  assert.equal(isValidIncidentTransition('OPEN', 'ASSIGNED', 'admin'), true)

  incidents = updateIncidentInCollection(incidents, 'INC-203', {
    status: 'ASSIGNED',
    responder: 'Available',
  })

  let inc203 = incidents.find((item) => item.id === 'INC-203')
  assert.equal(inc203.status, 'ASSIGNED')
  assert.equal(inc203.assignmentStatus, 'PENDING_ACKNOWLEDGEMENT')
  assert.equal(inc203.responder, 'Available')
  assert.equal(formatAssignmentTime(inc203.assignedAt, inc203.status), 'Assigned (time not recorded)')

  // 2. Volunteer receives assignment, accepts it, and acknowledges incident
  incidents = updateIncidentInCollection(incidents, 'INC-203', {
    status: 'ASSIGNED',
    assignmentStatus: 'ACKNOWLEDGED',
    acceptedAt: '2026-12-02T12:00:00.000Z',
  })
  incidents = updateIncidentInCollection(incidents, 'INC-203', {
    status: 'ASSIGNED',
    assignmentStatus: 'ACKNOWLEDGED',
    incidentAcknowledgedAt: '2026-12-02T12:01:00.000Z',
  })

  // Simulate browser refresh (JSON serialize -> normalizeIncidentList)
  let reloaded = normalizeIncidentList(JSON.parse(JSON.stringify(incidents)))
  inc203 = reloaded.find((item) => item.id === 'INC-203')
  assert.equal(inc203.status, 'ASSIGNED')
  assert.equal(inc203.assignmentStatus, 'ACKNOWLEDGED')
  assert.equal(inc203.acceptedAt, '2026-12-02T12:00:00.000Z')
  assert.equal(inc203.incidentAcknowledgedAt, '2026-12-02T12:01:00.000Z')

  // 3. Volunteer updates progress to RESPONDING and then completes (RESOLVED)
  assert.equal(isValidIncidentTransition('ASSIGNED', 'RESPONDING', 'volunteer'), true)
  reloaded = updateIncidentInCollection(reloaded, 'INC-203', {
    status: 'RESPONDING',
    assignmentStatus: 'ACKNOWLEDGED',
  })
  assert.equal(reloaded.find((item) => item.id === 'INC-203').status, 'RESPONDING')

  assert.equal(isValidIncidentTransition('RESPONDING', 'RESOLVED', 'volunteer'), true)
  reloaded = updateIncidentInCollection(reloaded, 'INC-203', {
    status: 'RESOLVED',
    assignmentStatus: 'COMPLETED',
  })

  // 4. Admin sees RESOLVED status after another refresh
  const finalIncidents = normalizeIncidentList(JSON.parse(JSON.stringify(reloaded)))
  const final203 = finalIncidents.find((item) => item.id === 'INC-203')
  assert.equal(final203.status, 'RESOLVED')
  assert.equal(final203.assignmentStatus, 'COMPLETED')
})

test('Admin Log Incident creates a normalized incident that transitions through valid states', () => {
  let incidents = createInitialIncidents()
  const validation = validateIncidentSubmission({
    category: 'Medical assistance',
    priority: 'High',
    location: 'Zone B — North Entry',
    description: 'Visitor needs first aid near entry gate.',
  })
  assert.equal(validation.isValid, true)

  const refId = generateUniquePrototypeReference(incidents)
  const created = normalizeIncident({
    id: refId,
    prototypeReference: refId,
    type: validation.value.category,
    priority: validation.value.priority,
    zone: 'ZONE B',
    locationName: validation.value.location,
    description: validation.value.description,
    status: 'OPEN',
    responder: '',
    time: 'Just now',
    assignmentStatus: 'AVAILABLE',
    createdAt: new Date().toISOString(),
  })

  incidents = addIncidentUnique(incidents, created)
  assert.equal(incidents[0].id, refId)
  assert.equal(incidents[0].status, 'OPEN')

  // Duplicate add is ignored
  assert.equal(addIncidentUnique(incidents, created).length, incidents.length)

  // Assign -> Responding -> Resolved
  incidents = updateIncidentInCollection(incidents, refId, { status: 'ASSIGNED', responder: 'Available' })
  assert.equal(incidents[0].status, 'ASSIGNED')
  assert.equal(incidents[0].assignmentStatus, 'PENDING_ACKNOWLEDGEMENT')

  incidents = updateIncidentInCollection(incidents, refId, { status: 'RESPONDING' })
  assert.equal(incidents[0].status, 'RESPONDING')

  incidents = updateIncidentInCollection(incidents, refId, { status: 'RESOLVED' })
  assert.equal(incidents[0].status, 'RESOLVED')
  assert.equal(incidents[0].assignmentStatus, 'COMPLETED')
  assert.ok(incidents[0].resolvedAt)
})

test('complete Pilgrim -> localStorage -> Admin -> Volunteer -> Admin analytics workflow', () => {
  const store = new Map()
  const prevWindow = globalThis.window
  globalThis.window = {
    localStorage: {
      getItem: (key) => (store.has(key) ? store.get(key) : null),
      setItem: (key, value) => store.set(key, value),
    },
  }

  try {
    let incidents = createInitialIncidents()

    // 1. Pilgrim validates & submits report with optional contact phone number
    const submission = validateIncidentSubmission({
      category: 'Lost person',
      priority: 'Medium',
      location: 'Zone C — East Corridor',
      description: 'Elderly pilgrim separated from family near medical tent.',
      contact: '+91-9988776655',
    })
    assert.equal(submission.isValid, true)

    const refId = generateUniquePrototypeReference(incidents)
    const created = normalizeIncident({
      id: refId,
      prototypeReference: refId,
      type: submission.value.category,
      priority: submission.value.priority,
      zone: 'ZONE C',
      locationName: submission.value.location,
      description: submission.value.description,
      contact: submission.value.contact,
      status: 'OPEN',
      responder: '',
      time: 'Just now',
      assignmentStatus: 'AVAILABLE',
      createdAt: new Date(Date.now() - 10 * 60000).toISOString(),
    })

    incidents = addIncidentUnique(incidents, created)
    savePrototypeIncidents(incidents)

    // 2. Simulate refresh: contact PII must be redacted in localStorage
    const afterRefresh = loadPrototypeIncidents(createInitialIncidents())
    const loadedReport = afterRefresh.find((i) => i.id === refId)
    assert.equal(loadedReport.contact, null)
    assert.equal(loadedReport.status, 'OPEN')

    // 3. Admin assigns, Volunteer completes, resolvedAt is recorded automatically
    let state = updateIncidentInCollection(afterRefresh, refId, { status: 'ASSIGNED', responder: 'Available' })
    state = updateIncidentInCollection(state, refId, {
      status: 'ASSIGNED',
      assignmentStatus: 'ACKNOWLEDGED',
      incidentAcknowledgedAt: '2026-12-02T11:55:00.000Z',
    })
    state = updateIncidentInCollection(state, refId, { status: 'RESPONDING' })
    state = updateIncidentInCollection(state, refId, { status: 'RESOLVED' })
    savePrototypeIncidents(state)

    const finalState = loadPrototypeIncidents(createInitialIncidents())
    const resolvedItem = finalState.find((i) => i.id === refId)
    assert.equal(resolvedItem.status, 'RESOLVED')
    assert.ok(resolvedItem.resolvedAt)

    const analytics = computeDashboardAnalytics(finalState, [])
    assert.equal(analytics.resolved, 2)
    const insights = computeOperationalInsights(finalState, [])
    assert.notEqual(insights.avgResolutionMinutes, null)
    assert.ok(store.has(INCIDENT_STORAGE_KEY))
  } finally {
    globalThis.window = prevWindow
  }
})
