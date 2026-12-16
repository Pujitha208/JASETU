import test from 'node:test'
import assert from 'node:assert/strict'
import { buildIncidentTimeline } from '../src/services/incidentActivityRepository.js'

test('buildIncidentTimeline orders creation and updates chronologically', () => {
  const incident = {
    id: 'inc-1',
    type: 'Medical assistance',
    description: 'Pilgrim fainted near gate',
    createdAt: '2026-12-10T06:00:00.000Z',
  }

  const updates = [
    {
      id: 'u-3',
      status: 'resolved',
      message: 'Volunteer resolved the incident',
      updatedBy: 'Aarav Sharma',
      createdAt: '2026-12-10T06:15:00.000Z',
    },
    {
      id: 'u-1',
      status: 'assigned',
      message: 'Volunteer assigned by admin',
      updatedBy: 'Admin User',
      createdAt: '2026-12-10T06:02:00.000Z',
    },
    {
      id: 'u-2',
      status: 'acknowledged',
      message: 'Volunteer acknowledged the assignment',
      updatedBy: 'Aarav Sharma',
      createdAt: '2026-12-10T06:03:00.000Z',
    },
  ]

  const timeline = buildIncidentTimeline(incident, updates)
  assert.equal(timeline.length, 4)
  assert.equal(timeline[0].action, 'Incident reported')
  assert.equal(timeline[1].action, 'Volunteer assigned')
  assert.equal(timeline[2].action, 'Assignment acknowledged')
  assert.equal(timeline[3].action, 'Incident resolved')
  assert.equal(timeline[3].actor, 'Aarav Sharma')
})

test('buildIncidentTimeline deduplicates update IDs and handles missing actor', () => {
  const timeline = buildIncidentTimeline(null, [
    { id: 'dup-1', status: 'assigned', message: 'Assigned', createdAt: '2026-12-10T06:01:00.000Z' },
    { id: 'dup-1', status: 'assigned', message: 'Assigned', createdAt: '2026-12-10T06:01:00.000Z' },
  ])
  assert.equal(timeline.length, 1)
  assert.equal(timeline[0].actor, 'System')
})

test('buildIncidentTimeline works with volunteer task object shape', () => {
  const task = {
    id: 'inc-vol-1',
    type: 'Crowd congestion',
    description: 'Heavy crowd near gate',
    createdAt: '2026-12-10T07:00:00.000Z',
  }
  const timeline = buildIncidentTimeline(task, [
    {
      id: 'u-v1',
      status: 'assigned',
      message: 'Volunteer assigned by admin',
      updatedBy: 'System',
      createdAt: '2026-12-10T07:01:00.000Z',
    },
  ])
  assert.equal(timeline.length, 2)
  assert.equal(timeline[0].action, 'Incident reported')
  assert.equal(timeline[1].action, 'Volunteer assigned')
})
