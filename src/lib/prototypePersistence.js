import { normalizeIncidentList } from './incidentNormalization.js'

export const INCIDENT_STORAGE_KEY = 'jasetu.prototype.incidents.v1'

export function loadPrototypeIncidents(fallbackIncidents) {
  if (typeof window === 'undefined') return fallbackIncidents

  try {
    const stored = window.localStorage.getItem(INCIDENT_STORAGE_KEY)
    if (!stored) return fallbackIncidents

    const parsed = JSON.parse(stored)
    if (!Array.isArray(parsed)) return fallbackIncidents

    return normalizeIncidentList(parsed)
  } catch {
    return fallbackIncidents
  }
}

export function savePrototypeIncidents(incidents) {
  if (typeof window === 'undefined') return

  try {
    const sanitized = normalizeIncidentList(incidents).map((incident) => ({
      ...incident,
      contact: null,
    }))
    window.localStorage.setItem(
      INCIDENT_STORAGE_KEY,
      JSON.stringify(sanitized)
    )
  } catch {
    // Prototype state remains usable in memory if storage is unavailable.
  }
}
