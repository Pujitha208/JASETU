import { useEffect, useState } from 'react'
import Card from '../../components/ui/Card'
import Modal from '../../components/ui/Modal'
import StatusBadge from '../../components/ui/StatusBadge'
import { getSupabaseClient } from '../../lib/supabase'

const PRIORITY_STYLES = {
  Critical: 'text-red-400 font-semibold',
  High: 'text-orange-400 font-medium',
  Medium: 'text-amber-400 font-medium',
  Low: 'text-slate-400',
}

function formatPriority(priority) {
  if (!priority) return 'Not set'
  return priority.charAt(0).toUpperCase() + priority.slice(1).toLowerCase()
}

function formatTime(value) {
  if (!value) return 'Unknown'
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? 'Unknown' : date.toLocaleString()
}

export default function RecentIncidentsSection() {
  const [incidents, setIncidents] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [selected, setSelected] = useState(null)

  useEffect(() => {
    let active = true

    const loadRecentIncidents = async () => {
      const client = getSupabaseClient()

      if (!client) {
        if (active) {
          setError('Supabase is not configured.')
          setLoading(false)
        }
        return
      }

      try {
        const [incidentResult, zoneResult] = await Promise.all([
          client
            .from('incidents')
            .select('id, incident_type, location, priority, status, description, zone_id, created_at')
            .order('created_at', { ascending: false })
            .limit(20),
          client.from('zones').select('id, name'),
        ])

        if (incidentResult.error) throw incidentResult.error
        if (zoneResult.error) throw zoneResult.error

        const zoneNames = new Map(
          (zoneResult.data || []).map((zone) => [zone.id, zone.name])
        )

        const rows = (incidentResult.data || []).map((incident) => ({
          id: incident.id,
          type: incident.incident_type || 'Other',
          locationName:
            incident.location ||
            zoneNames.get(incident.zone_id) ||
            'Unspecified',
          zone: zoneNames.get(incident.zone_id) || 'Unassigned',
          priority: formatPriority(incident.priority),
          status: incident.status || 'open',
          time: formatTime(incident.created_at),
          description: incident.description || '',
        }))

        if (active) {
          setIncidents(rows)
          setError('')
        }
      } catch (loadError) {
        if (active) setError(loadError.message || 'Unable to load recent incidents.')
      } finally {
        if (active) setLoading(false)
      }
    }

    loadRecentIncidents()

    return () => {
      active = false
    }
  }, [])

  return (
    <Card
      header={
        <>
          <div>
            <h3 className="text-sm font-semibold text-white">
              Recent Incidents
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Latest incident reports from Supabase
            </p>
          </div>
          <span className="text-xs text-slate-400">{incidents.length} items</span>
        </>
      }
      bodyClassName="p-0"
    >
      {loading ? (
        <p className="p-5 text-sm text-slate-400">Loading recent incidents...</p>
      ) : error ? (
        <p className="p-5 text-sm text-red-400">
          Recent incidents could not be loaded: {error}
        </p>
      ) : incidents.length === 0 ? (
        <p className="p-5 text-sm text-slate-400">No incidents have been reported.</p>
      ) : (
        <>
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-800 text-xs font-medium text-slate-400 uppercase tracking-wider">
                  <th className="py-3 px-5">Incident ID</th>
                  <th className="py-3 px-5">Type</th>
                  <th className="py-3 px-5">Location</th>
                  <th className="py-3 px-5">Priority</th>
                  <th className="py-3 px-5">Status</th>
                  <th className="py-3 px-5 text-right">Time</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800 text-sm">
                {incidents.map((incident) => (
                  <tr
                    key={incident.id}
                    onClick={() => setSelected(incident)}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter' || event.key === ' ') {
                        event.preventDefault()
                        setSelected(incident)
                      }
                    }}
                    tabIndex={0}
                    role="button"
                    aria-label={`View recent incident ${incident.id}`}
                    className="hover:bg-slate-800/30 transition-colors cursor-pointer"
                  >
                    <td className="py-3.5 px-5 font-mono text-xs text-slate-300">
                      {incident.id}
                    </td>
                    <td className="py-3.5 px-5 font-medium text-slate-100">
                      {incident.type}
                    </td>
                    <td className="py-3.5 px-5 text-slate-300">
                      {incident.locationName}
                    </td>
                    <td className={`py-3.5 px-5 text-xs ${PRIORITY_STYLES[incident.priority] || 'text-slate-300'}`}>
                      {incident.priority}
                    </td>
                    <td className="py-3.5 px-5">
                      <StatusBadge status={incident.status} />
                    </td>
                    <td className="py-3.5 px-5 text-right text-xs text-slate-400">
                      {incident.time}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="md:hidden divide-y divide-slate-800">
            {incidents.map((incident) => (
              <button
                key={incident.id}
                type="button"
                onClick={() => setSelected(incident)}
                className="w-full p-4 space-y-2 text-left hover:bg-slate-800/30 transition-colors"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs text-slate-400">{incident.id}</span>
                  <StatusBadge status={incident.status} />
                </div>
                <p className="text-sm font-medium text-slate-100">{incident.type}</p>
                <div className="flex items-center justify-between text-xs text-slate-400">
                  <span>
                    {incident.locationName} •{' '}
                    <span className={PRIORITY_STYLES[incident.priority]}>
                      {incident.priority}
                    </span>
                  </span>
                  <span>{incident.time}</span>
                </div>
              </button>
            ))}
          </div>
        </>
      )}

      {selected && (
        <Modal
          isOpen={Boolean(selected)}
          onClose={() => setSelected(null)}
          title={`Incident ${selected.id}`}
        >
          <div className="space-y-2.5 text-sm">
            <p><strong>Category:</strong> {selected.type}</p>
            <p>
              <strong>Priority:</strong>{' '}
              <span className={PRIORITY_STYLES[selected.priority]}>
                {selected.priority}
              </span>
            </p>
            <p><strong>Location:</strong> {selected.locationName}</p>
            <p><strong>Status:</strong> <StatusBadge status={selected.status} /></p>
            <p><strong>Reported:</strong> {selected.time}</p>
            <p className="pt-1 text-slate-300">
              {selected.description || 'No description provided.'}
            </p>
          </div>
        </Modal>
      )}
    </Card>
  )
}
