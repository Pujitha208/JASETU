export const INCIDENT_STATUSES = ['OPEN', 'ASSIGNED', 'RESPONDING', 'RESOLVED']

const ADMIN_TRANSITIONS = {
  OPEN: ['OPEN', 'ASSIGNED', 'RESPONDING', 'RESOLVED'],
  ASSIGNED: ['ASSIGNED', 'RESPONDING', 'RESOLVED'],
  RESPONDING: ['RESPONDING', 'RESOLVED'],
  RESOLVED: ['RESOLVED'],
}

const VOLUNTEER_TRANSITIONS = {
  OPEN: ['OPEN', 'ASSIGNED'],
  ASSIGNED: ['ASSIGNED', 'RESPONDING'],
  RESPONDING: ['RESPONDING', 'RESOLVED'],
  RESOLVED: ['RESOLVED'],
}

export function isKnownIncidentStatus(status) {
  return typeof status === 'string' && INCIDENT_STATUSES.includes(status)
}

export function getAllowedIncidentTransitions(fromStatus, workflow = 'admin') {
  if (!isKnownIncidentStatus(fromStatus)) return []

  const rules = workflow === 'volunteer'
    ? VOLUNTEER_TRANSITIONS
    : ADMIN_TRANSITIONS

  return [...(rules[fromStatus] || [])]
}

export function isValidIncidentTransition(fromStatus, toStatus, workflow = 'admin') {
  if (!isKnownIncidentStatus(fromStatus) || !isKnownIncidentStatus(toStatus)) return false
  if (workflow !== 'admin' && workflow !== 'volunteer') return false

  return getAllowedIncidentTransitions(fromStatus, workflow).includes(toStatus)
}
