import { useEffect, useMemo, useState } from 'react'
import { SIMULATED_INCIDENTS } from '../features/admin/mockAdminData'
import { IncidentContext } from './incidentContext'
import {
  addIncidentUnique,
  getAssignmentStatus,
  updateIncidentInCollection,
} from '../lib/prototypeIncidentStore'
import { normalizeIncident } from '../lib/incidentNormalization.js'
import {
  INCIDENT_STORAGE_KEY,
  loadPrototypeIncidents,
  savePrototypeIncidents,
} from '../lib/prototypePersistence.js'
import { getSupabaseClient } from '../lib/supabase.js'
import {
  listIncidents,
  createIncident,
  createPublicIncident,
} from '../services/incidentRepository.js'

const cloneSimulatedIncident = (incident) =>
  normalizeIncident({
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
  const isSupabaseConfigured = Boolean(getSupabaseClient())

  const [incidents, setIncidents] = useState(() =>
    isSupabaseConfigured
      ? []
      : loadPrototypeIncidents(
          SIMULATED_INCIDENTS.map(cloneSimulatedIncident)
        )
  )

  const [isLoading, setIsLoading] = useState(isSupabaseConfigured)
  const [incidentError, setIncidentError] = useState('')

  useEffect(() => {
    if (!isSupabaseConfigured) return

    let active = true

    const loadRealIncidents = async () => {
      try {
        setIsLoading(true)
        setIncidentError('')
        const data = await listIncidents()

        if (active) {
          setIncidents(data.map((incident) => normalizeIncident(incident)))
        }
      } catch (error) {
        console.error('Failed to load Supabase incidents:', error)

        if (active) {
          setIncidentError(error.message || 'Unable to load incidents.')
        }
      } finally {
        if (active) setIsLoading(false)
      }
    }

    loadRealIncidents()

    const client = getSupabaseClient()
    const channel = client
      ? client
          .channel('jasetu-incidents-realtime')
          .on(
            'postgres_changes',
            { event: '*', schema: 'public', table: 'incidents' },
            (payload) => {
              if (!active) return
              if (payload.eventType === 'INSERT' && payload.new) {
                setIncidents((current) =>
                  addIncidentUnique(current, normalizeIncident(payload.new))
                )
              } else if (payload.eventType === 'UPDATE' && payload.new) {
                const updated = normalizeIncident(payload.new)
                setIncidents((current) =>
                  current.some((item) => item.id === updated.id)
                    ? updateIncidentInCollection(current, updated.id, updated)
                    : addIncidentUnique(current, updated)
                )
              } else if (payload.eventType === 'DELETE' && payload.old?.id) {
                setIncidents((current) =>
                  current.filter((item) => item.id !== payload.old.id)
                )
              }
            }
          )
          .subscribe((status) => {
            if (status === 'CHANNEL_ERROR') {
              console.warn('Supabase Realtime incidents channel error')
            }
          })
      : null

    return () => {
      active = false
      if (client && channel) {
        client.removeChannel(channel)
      }
    }
  }, [isSupabaseConfigured])

  const addIncident = async (incident) => {
    if (isSupabaseConfigured) {
      const client = getSupabaseClient()
      const { data: userData } = await client.auth.getUser()
      const savedIncident = userData?.user
        ? await createIncident(incident)
        : await createPublicIncident(incident)

      setIncidents((current) =>
        addIncidentUnique(
          current,
          normalizeIncident(savedIncident)
        )
      )

      return savedIncident
    }

    setIncidents((current) => {
      const next = addIncidentUnique(current, incident)
      savePrototypeIncidents(next)
      return next
    })
  }

  const updateIncident = (id, updates) => {
    setIncidents((current) => {
      const next = updateIncidentInCollection(current, id, updates)

      if (!isSupabaseConfigured) {
        savePrototypeIncidents(next)
      }

      return next
    })
  }

  const resetPrototypeIncidents = () => {
    if (isSupabaseConfigured) return

    const reset = SIMULATED_INCIDENTS.map(cloneSimulatedIncident)
    setIncidents(reset)
    savePrototypeIncidents(reset)
  }

  const clearPrototypeIncidents = () => {
    if (isSupabaseConfigured) return

    if (typeof window !== 'undefined') {
      try {
        window.localStorage.removeItem(INCIDENT_STORAGE_KEY)
      } catch {
        // Keep the in-memory fallback usable.
      }
    }

    setIncidents(SIMULATED_INCIDENTS.map(cloneSimulatedIncident))
  }

  const value = useMemo(
    () => ({
      incidents,
      isLoading,
      incidentError,
      addIncident,
      updateIncident,
      resetPrototypeIncidents,
      clearPrototypeIncidents,
    }),
    [incidents, isLoading, incidentError]
  )

  return (
    <IncidentContext.Provider value={value}>
      {children}
    </IncidentContext.Provider>
  )
}