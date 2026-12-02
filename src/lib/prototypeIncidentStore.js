import { INCIDENT_STATUSES, isValidIncidentTransition } from './incidentLifecycle.js'
import { normalizeIncident } from './incidentNormalization.js'

export { INCIDENT_STATUSES }

export function getAssignmentStatus(status) {
  if (status === 'ASSIGNED') return 'PENDING_ACKNOWLEDGEMENT'
  if (status === 'RESPONDING') return 'ACKNOWLEDGED'
  if (status === 'RESOLVED') return 'COMPLETED'
  return 'AVAILABLE'
}

export function generatePrototypeReference(now = Date.now(), randomPart) {
  const uniquePart = randomPart || (
    globalThis.crypto?.randomUUID
      ? globalThis.crypto.randomUUID().slice(0, 8)
      : Math.random().toString(36).slice(2, 10)
  )
  return `PROTOTYPE-${String(now).toString().slice(-6)}-${uniquePart.toUpperCase()}`
}

export function addIncidentUnique(current, incident) {
  const normalizedIncident = normalizeIncident(incident)
  if (!normalizedIncident.id) return current
  if (current.some((item) => item.id === normalizedIncident.id)) return current
  return [normalizedIncident, ...current]
}

export function updateIncidentInCollection(current, id, updates = {}) {
  if (!id || !updates || typeof updates !== 'object') return current

  return current.map((incident) => {
    if (incident.id !== id) return incident

    const updated = normalizeIncident({ ...incident, ...updates })
    if (!INCIDENT_STATUSES.includes(updated.status)) {
      return normalizeIncident(incident)
    }

    if (updates.assignmentStatus) {
      updated.assignmentStatus = updates.assignmentStatus
    } else {
      updated.assignmentStatus = getAssignmentStatus(updated.status)
    }

    if (updated.status === 'RESOLVED' && !updated.resolvedAt) {
      updated.resolvedAt = new Date().toISOString()
    }
    return updated
  })
}

export function sortIncidents(incidents, sortBy = 'default') {
  if (!Array.isArray(incidents)) return []
  const copy = [...incidents]

  if (sortBy === 'priority') {
    const rank = { Critical: 0, High: 1, Medium: 2, Low: 3 }
    return copy.sort((a, b) => (rank[a.priority] ?? 99) - (rank[b.priority] ?? 99))
  }

  if (sortBy === 'status') {
    const rank = { OPEN: 0, ASSIGNED: 1, RESPONDING: 2, RESOLVED: 3 }
    return copy.sort((a, b) => (rank[a.status] ?? 99) - (rank[b.status] ?? 99))
  }

  if (sortBy === 'id') {
    return copy.sort((a, b) => String(a.id || '').localeCompare(String(b.id || '')))
  }

  return copy
}

export function isValidVolunteerTransition(fromStatus, toStatus) {
  return isValidIncidentTransition(fromStatus, toStatus, 'volunteer')
}

export function isValidAdminTransition(fromStatus, toStatus) {
  return isValidIncidentTransition(fromStatus, toStatus, 'admin')
}
