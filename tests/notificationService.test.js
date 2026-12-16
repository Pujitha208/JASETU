import test from 'node:test'
import assert from 'node:assert/strict'
import {
  addNotificationUnique,
  buildAssignmentNotification,
  buildIncidentNotification,
  getUnreadCount,
  mapNotificationRow,
  markAllNotificationsRead,
  markNotificationRead,
} from '../src/services/notificationService.js'

test('notificationService deduplicates, tracks unread count, and marks read', () => {
  const n1 = buildIncidentNotification('INSERT', {
    id: 'inc-1',
    incident_type: 'Medical assistance',
    location: 'Zone A',
    created_at: '2026-12-10T08:00:00.000Z',
  })
  const n2 = buildIncidentNotification('UPDATE', {
    id: 'inc-1',
    incident_type: 'Medical assistance',
    status: 'resolved',
    updated_at: '2026-12-10T08:10:00.000Z',
  })

  let list = addNotificationUnique([], n1)
  list = addNotificationUnique(list, n1)
  list = addNotificationUnique(list, n2)

  assert.equal(list.length, 2)
  assert.equal(getUnreadCount(list), 2)
  assert.equal(n1.title, 'New incident reported')
  assert.equal(n2.title, 'Incident resolved')

  list = markNotificationRead(list, n1.id)
  assert.equal(getUnreadCount(list), 1)

  list = markAllNotificationsRead(list)
  assert.equal(getUnreadCount(list), 0)
})

test('buildAssignmentNotification maps volunteer assignment lifecycle', () => {
  const created = buildAssignmentNotification('INSERT', {
    id: 'a-1',
    incident_id: 'inc-9',
    assigned_at: '2026-12-10T08:00:00.000Z',
  })
  const ack = buildAssignmentNotification('UPDATE', {
    id: 'a-1',
    incident_id: 'inc-9',
    status: 'acknowledged',
    acknowledged_at: '2026-12-10T08:02:00.000Z',
  })
  const done = buildAssignmentNotification('UPDATE', {
    id: 'a-1',
    incident_id: 'inc-9',
    status: 'resolved',
    acknowledged_at: '2026-12-10T08:15:00.000Z',
  })

  assert.equal(created.title, 'New assignment received')
  assert.equal(ack.title, 'Assignment acknowledged')
  assert.equal(done.title, 'Task completed')
})

test('mapNotificationRow normalizes database notification rows', () => {
  const mapped = mapNotificationRow({
    id: '00000000-0000-0000-0000-000000000001',
    user_id: '00000000-0000-0000-0000-000000000002',
    title: 'New assignment',
    message: 'Assigned to Zone A',
    notification_type: 'assignment_created',
    related_incident_id: '00000000-0000-0000-0000-000000000003',
    related_assignment_id: '00000000-0000-0000-0000-000000000004',
    is_read: false,
    created_at: '2026-12-10T09:00:00.000Z',
  })

  assert.equal(mapped.id, '00000000-0000-0000-0000-000000000001')
  assert.equal(mapped.userId, '00000000-0000-0000-0000-000000000002')
  assert.equal(mapped.read, false)
  assert.equal(mapped.type, 'assignment_created')
  assert.equal(mapNotificationRow(null), null)
})
