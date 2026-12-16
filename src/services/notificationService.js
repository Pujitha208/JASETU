import { getSupabaseClient } from '../lib/supabase.js'

export function createNotificationItem({
  id,
  type = 'info',
  title,
  message = '',
  incidentId = null,
  createdAt = new Date().toISOString(),
}) {
  return {
    id: String(id || `notif-${Date.now()}`),
    type,
    title: String(title || 'Notification'),
    message: String(message || ''),
    incidentId,
    createdAt,
    read: false,
  }
}

export function addNotificationUnique(list = [], item, maxItems = 50) {
  if (!item?.id) return list
  if (list.some((existing) => existing.id === item.id)) return list
  return [item, ...list].slice(0, maxItems)
}

export function markNotificationRead(list = [], id) {
  return list.map((item) => (item.id === id ? { ...item, read: true } : item))
}

export function markAllNotificationsRead(list = []) {
  return list.map((item) => (item.read ? item : { ...item, read: true }))
}

export function getUnreadCount(list = []) {
  return list.reduce((count, item) => (item.read ? count : count + 1), 0)
}

export function buildIncidentNotification(eventType, row = {}) {
  if (!row?.id) return null
  const status = String(row.status || 'open').toLowerCase()
  const label = row.incident_type || row.title || 'Incident'
  const ts = row.updated_at || row.created_at || new Date().toISOString()

  if (eventType === 'INSERT') {
    return createNotificationItem({
      id: `inc-insert-${row.id}-${row.created_at || ''}`,
      type: 'incident_created',
      title: 'New incident reported',
      message: `${label} reported at ${row.location || 'venue'}.`,
      incidentId: row.id,
      createdAt: ts,
    })
  }

  if (eventType === 'UPDATE') {
    const isResolved = status === 'resolved'
    return createNotificationItem({
      id: `inc-update-${row.id}-${status}-${ts}`,
      type: isResolved ? 'incident_resolved' : 'incident_updated',
      title: isResolved ? 'Incident resolved' : 'Incident status changed',
      message: `${label} is now ${status}.`,
      incidentId: row.id,
      createdAt: ts,
    })
  }

  return null
}

export function buildAssignmentNotification(eventType, row = {}) {
  if (!row?.id) return null
  const status = String(row.status || 'assigned').toLowerCase()
  const ts = row.acknowledged_at || row.assigned_at || new Date().toISOString()

  if (eventType === 'INSERT') {
    return createNotificationItem({
      id: `assign-insert-${row.id}`,
      type: 'assignment_created',
      title: 'New assignment received',
      message: `You have been assigned to incident ${row.incident_id || ''}.`.trim(),
      incidentId: row.incident_id || null,
      createdAt: ts,
    })
  }

  if (eventType === 'UPDATE') {
    const title =
      status === 'acknowledged'
        ? 'Assignment acknowledged'
        : status === 'resolved'
          ? 'Task completed'
          : 'Assignment status changed'
    return createNotificationItem({
      id: `assign-update-${row.id}-${status}-${ts}`,
      type: `assignment_${status}`,
      title,
      message: `Assignment for incident ${row.incident_id || ''} is now ${status}.`.trim(),
      incidentId: row.incident_id || null,
      createdAt: ts,
    })
  }

  return null
}

export function mapNotificationRow(row = {}) {
  if (!row?.id) return null
  return {
    id: row.id,
    userId: row.user_id || null,
    type: row.notification_type || 'info',
    title: row.title || 'Notification',
    message: row.message || '',
    incidentId: row.related_incident_id || null,
    assignmentId: row.related_assignment_id || null,
    read: Boolean(row.is_read),
    createdAt: row.created_at || new Date().toISOString(),
  }
}

export async function listUserNotifications(userId, limit = 50) {
  const client = getSupabaseClient()
  if (!client || !userId) return []

  const { data, error } = await client
    .from('notifications')
    .select(
      'id, user_id, title, message, notification_type, related_incident_id, related_assignment_id, is_read, created_at'
    )
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(limit)

  if (error) {
    throw new Error(error.message || 'Unable to load notifications.')
  }

  return (data || []).map(mapNotificationRow).filter(Boolean)
}

export async function markNotificationReadInDb(notificationId) {
  const client = getSupabaseClient()
  if (!client || !notificationId) return
  const { error } = await client
    .from('notifications')
    .update({ is_read: true })
    .eq('id', notificationId)

  if (error) {
    throw new Error(error.message || 'Unable to mark notification as read.')
  }
}

export async function markAllNotificationsReadInDb(userId) {
  const client = getSupabaseClient()
  if (!client || !userId) return
  const { error } = await client
    .from('notifications')
    .update({ is_read: true })
    .eq('user_id', userId)
    .eq('is_read', false)

  if (error) {
    throw new Error(error.message || 'Unable to mark notifications as read.')
  }
}
