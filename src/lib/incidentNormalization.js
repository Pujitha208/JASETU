import { isKnownIncidentStatus } from './incidentLifecycle.js'
import {
  INCIDENT_CATEGORIES,
  INCIDENT_PRIORITIES,
  normalizeIncidentText,
} from './incidentValidation.js'

export const ASSIGNMENT_STATUSES = [
  'AVAILABLE',
  'PENDING_ACKNOWLEDGEMENT',
  'ACKNOWLEDGED',
  'COMPLETED',
]

function normalizeOptionalText(value) {
  const normalized = normalizeIncidentText(value)
  return normalized || null
}

function normalizeOptionalId(value) {
  if (typeof value !== 'string') return null
  const normalized = normalizeIncidentText(value)
  return normalized || null
}

function normalizeCoordinates(value) {
  if (!Array.isArray(value) || value.length !== 2) return null
  const [longitude, latitude] = value
  if (!Number.isFinite(longitude) || !Number.isFinite(latitude)) return null
  return [longitude, latitude]
}

function normalizeOptionalTimestamp(value) {
  if (typeof value !== 'string') return null
  const normalized = normalizeIncidentText(value)
  if (!normalized) return null
  const timestamp = Date.parse(normalized)
  return Number.isNaN(timestamp) ? null : normalized
}

export function normalizeAssignmentStatus(status) {
  if (!ASSIGNMENT_STATUSES.includes(status)) return null
  return status
}

export function getNormalizedAssignmentStatus(status, assignmentStatus) {
  if (status !== null && status !== undefined && !isKnownIncidentStatus(status)) return null

  // For ASSIGNED incidents the assignment status may legitimately be either
  // PENDING_ACKNOWLEDGEMENT (not yet acknowledged) or ACKNOWLEDGED (volunteer
  // has accepted but not yet started responding). Preserve an explicit
  // ACKNOWLEDGED value rather than overwriting it back to PENDING_ACKNOWLEDGEMENT.
  if (status === 'ASSIGNED') {
    if (assignmentStatus === 'ACKNOWLEDGED') return 'ACKNOWLEDGED'
    return 'PENDING_ACKNOWLEDGEMENT'
  }

  // RESPONDING always means the volunteer has acknowledged and is working.
  if (status === 'RESPONDING') return 'ACKNOWLEDGED'
  if (status === 'RESOLVED') return 'COMPLETED'
  if (status === 'OPEN') return 'AVAILABLE'

  const explicit = normalizeAssignmentStatus(assignmentStatus)
  return explicit
}

export function normalizeIncident(incident = {}) {
  const rawStatus = typeof incident.status === 'string'
    ? incident.status.trim().toUpperCase()
    : null
  const status = isKnownIncidentStatus(rawStatus) ? rawStatus : null

  const rawCategory = normalizeOptionalText(incident.type)
  const type = rawCategory && INCIDENT_CATEGORIES.includes(rawCategory)
    ? rawCategory
    : null

  const rawPriority = normalizeOptionalText(incident.priority)
  const priority = rawPriority && INCIDENT_PRIORITIES.includes(rawPriority)
    ? rawPriority
    : null

  const coordinates = normalizeCoordinates(incident.coordinates)
  const prototypeReference = normalizeOptionalId(
    incident.prototypeReference || (typeof incident.id === 'string' && incident.id.startsWith('PROTOTYPE-') ? incident.id : null)
  )

  const existingId = normalizeOptionalId(incident.id)
  const normalized = {
    ...incident,
    id: existingId,
    type,
    zone: normalizeOptionalText(incident.zone),
    locationName: normalizeOptionalText(incident.locationName),
    coordinates,
    priority,
    status,
    responder: normalizeOptionalText(incident.responder) || '',
    time: normalizeOptionalText(incident.time),
    description: normalizeOptionalText(incident.description),
    contact: normalizeOptionalText(incident.contact),
    prototypeReference,
    assignmentStatus: getNormalizedAssignmentStatus(rawStatus, incident.assignmentStatus),
  }

  const createdAt = normalizeOptionalTimestamp(incident.createdAt)
  const updatedAt = normalizeOptionalTimestamp(incident.updatedAt)
  const resolvedAt = normalizeOptionalTimestamp(incident.resolvedAt)

  if (createdAt) normalized.createdAt = createdAt
  else delete normalized.createdAt

  if (updatedAt) normalized.updatedAt = updatedAt
  else delete normalized.updatedAt

  if (resolvedAt) normalized.resolvedAt = resolvedAt
  else delete normalized.resolvedAt

  return normalized
}

export function normalizeIncidentList(incidents) {
  if (!Array.isArray(incidents)) return []
  return incidents.map(normalizeIncident)
}

export function normalizeIncidentUpdate(id, updates, existingIncident = null) {
  const normalizedId = normalizeOptionalId(id)
  if (!normalizedId) return null

  const base = existingIncident && typeof existingIncident === 'object'
    ? existingIncident
    : {}

  return normalizeIncident({
    ...base,
    id: normalizedId,
    ...updates,
  })
}
