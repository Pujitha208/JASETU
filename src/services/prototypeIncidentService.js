import { generateUniquePrototypeReference, validateIncidentSubmission } from '../lib/incidentValidation.js'
import { normalizeIncident } from '../lib/incidentNormalization.js'

export async function submitPrototypeIncident(report, existingIncidents = []) {
  const validation = validateIncidentSubmission(report)
  if (!validation.isValid) {
    const error = new Error('Invalid prototype incident data')
    error.validationErrors = validation.errors
    throw error
  }

  await new Promise((resolve) => window.setTimeout(resolve, 700))

  const prototypeReference = generateUniquePrototypeReference(existingIncidents)

  return {
    prototypeReference,
    incident: normalizeIncident({
      id: prototypeReference,
      type: validation.value.category,
      zone: validation.value.location.match(/Zone\s+[A-D]/i)?.[0]?.toUpperCase() || null,
      locationName: validation.value.location,
      coordinates: null,
      priority: 'Medium',
      status: 'OPEN',
      responder: '',
      time: 'Just now',
      description: validation.value.description,
      contact: validation.value.contact || null,
      prototypeReference,
      assignmentStatus: 'AVAILABLE',
      createdAt: new Date().toISOString(),
    }),
  }
}
