export const INCIDENT_CATEGORIES = [
  'Medical assistance',
  'Lost person',
  'Crowd congestion',
  'Route blockage',
  'General assistance',
]

export const INCIDENT_PRIORITIES = ['Critical', 'High', 'Medium', 'Low']

export const INCIDENT_DESCRIPTION_MIN_LENGTH = 10
export const INCIDENT_DESCRIPTION_MAX_LENGTH = 500
export const INCIDENT_LOCATION_MAX_LENGTH = 200

export function normalizeIncidentText(value) {
  return typeof value === 'string' ? value.trim().replace(/\s+/g, ' ') : ''
}

export function isSupportedIncidentCategory(category) {
  return INCIDENT_CATEGORIES.includes(category)
}

export function isSupportedIncidentPriority(priority) {
  return INCIDENT_PRIORITIES.includes(priority)
}

export function validateIncidentCategory(category) {
  if (!normalizeIncidentText(category)) return 'Choose an incident category.'
  if (!isSupportedIncidentCategory(category)) return 'Choose a supported incident category.'
  return ''
}

export function validateIncidentDescription(description) {
  const normalized = normalizeIncidentText(description)
  if (!normalized) return 'Describe what happened.'
  if (normalized.length < INCIDENT_DESCRIPTION_MIN_LENGTH) {
    return `Use at least ${INCIDENT_DESCRIPTION_MIN_LENGTH} characters.`
  }
  if (normalized.length > INCIDENT_DESCRIPTION_MAX_LENGTH) {
    return `Keep the description to ${INCIDENT_DESCRIPTION_MAX_LENGTH} characters or fewer.`
  }
  return ''
}

export function validateIncidentLocation(location) {
  const normalized = normalizeIncidentText(location)
  if (!normalized) return 'Enter a location or landmark.'
  if (normalized.length > INCIDENT_LOCATION_MAX_LENGTH) {
    return `Keep the location to ${INCIDENT_LOCATION_MAX_LENGTH} characters or fewer.`
  }
  return ''
}

export function validateIncidentContact(contact) {
  const normalized = normalizeIncidentText(contact)
  if (!normalized) return ''
  if (!/^\+?[\d\s()-]{7,20}$/.test(normalized)) {
    return 'Enter a valid phone number or leave this field blank.'
  }
  return ''
}

export function validateIncidentPriority(priority) {
  if (!normalizeIncidentText(priority)) return 'Choose an incident priority.'
  if (!isSupportedIncidentPriority(priority)) return 'Choose a supported incident priority.'
  return ''
}

export function validateIncidentSubmission(report) {
  const value = {
    category: normalizeIncidentText(report?.category),
    description: normalizeIncidentText(report?.description),
    location: normalizeIncidentText(report?.location),
    contact: normalizeIncidentText(report?.contact),
  }

  const errors = {}
  const categoryError = validateIncidentCategory(value.category)
  const descriptionError = validateIncidentDescription(value.description)
  const locationError = validateIncidentLocation(value.location)
  const contactError = validateIncidentContact(value.contact)

  if (categoryError) errors.category = categoryError
  if (descriptionError) errors.description = descriptionError
  if (locationError) errors.location = locationError
  if (contactError) errors.contact = contactError

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
    value,
  }
}

export function isUniquePrototypeReference(reference, incidents = []) {
  if (typeof reference !== 'string' || !reference.trim()) return false
  return !incidents.some((incident) =>
    incident?.prototypeReference === reference || incident?.id === reference
  )
}

export function generateUniquePrototypeReference(existingIncidents = [], now = Date.now(), randomPart) {
  let reference = ''
  let attempt = 0

  do {
    const uniquePart = randomPart
      ? `${randomPart}${attempt ? `-${attempt}` : ''}`
      : (globalThis.crypto?.randomUUID
          ? globalThis.crypto.randomUUID().slice(0, 8)
          : Math.random().toString(36).slice(2, 10))

    reference = `PROTOTYPE-${String(now).slice(-6)}-${uniquePart.toUpperCase()}`
    attempt += 1
  } while (!isUniquePrototypeReference(reference, existingIncidents) && attempt < 100)

  if (!isUniquePrototypeReference(reference, existingIncidents)) {
    throw new Error('Unable to generate a unique prototype incident reference')
  }

  return reference
}
