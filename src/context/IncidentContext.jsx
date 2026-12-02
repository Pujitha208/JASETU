import { useMemo, useState } from 'react'
import { SIMULATED_INCIDENTS } from '../features/admin/mockAdminData'
import { IncidentContext } from './incidentContext'
import {
  addIncidentUnique,
  getAssignmentStatus,
  updateIncidentInCollection,
} from '../lib/prototypeIncidentStore'
import { normalizeIncident } from '../lib/incidentNormalization.js'
import { INCIDENT_STORAGE_KEY, loadPrototypeIncidents, savePrototypeIncidents } from '../lib/prototypePersistence.js'

const cloneSimulatedIncident = (incident) => normalizeIncident({
  ...incident,
  description:
    incident.type === 'Medical assistance'
      ? 'Provide assistance at the reported location and coordinate with the on-site medical team.'
      : incident.type === 'Route blockage'
        ? 'Inspect the barricade area, keep the route clear if safe, and report updated conditions.'
        : incident.type === 'Lost person'
          ? 'Assist the security checkpoint with the reported person request and follow on-site guidance.'
          : 'Provide general assistance to visitors at the reported location.',
  contact: null,
  prototypeReference: null,
  assignmentStatus: getAssignmentStatus(incident.status),
})

export function IncidentProvider({ children }) {
  const [incidents, setIncidents] = useState(() =>
    loadPrototypeIncidents(SIMULATED_INCIDENTS.map(cloneSimulatedIncident))
  )

  const addIncident = (incident) => {
    setIncidents((current) => {
      const next = addIncidentUnique(current, incident)
      savePrototypeIncidents(next)
      return next
    })
  }

  const updateIncident = (id, updates) => {
    setIncidents((current) => {
      const next = updateIncidentInCollection(current, id, updates)
      savePrototypeIncidents(next)
      return next
    })
  }

  const resetPrototypeIncidents = () => {
    const reset = SIMULATED_INCIDENTS.map(cloneSimulatedIncident)
    setIncidents(reset)
    savePrototypeIncidents(reset)
  }

  const clearPrototypeIncidents = () => {
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.removeItem(INCIDENT_STORAGE_KEY)
      } catch {
        // Keep the in-memory fallback usable if storage is unavailable.
      }
    }
    setIncidents(SIMULATED_INCIDENTS.map(cloneSimulatedIncident))
  }

  const value = useMemo(
    () => ({ incidents, addIncident, updateIncident, resetPrototypeIncidents, clearPrototypeIncidents }),
    [incidents]
  )

  return (
    <IncidentContext.Provider value={value}>
      {children}
    </IncidentContext.Provider>
  )
}
