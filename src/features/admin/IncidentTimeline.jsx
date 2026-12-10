import { useEffect, useMemo, useState } from 'react'
import { Clock } from 'lucide-react'
import { getSupabaseClient } from '../../lib/supabase'
import {
  buildIncidentTimeline,
  listIncidentTimeline,
} from '../../services/incidentActivityRepository'

export default function IncidentTimeline({ incident }) {
  const [updates, setUpdates] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const incidentId = incident?.id

  useEffect(() => {
    let active = true
    const client = getSupabaseClient()

    if (!incidentId || !client) {
      setUpdates([])
      setLoading(false)
      return
    }

    const load = async () => {
      setLoading(true)
      setError('')
      try {
        const rows = await listIncidentTimeline(incidentId)
        if (active) setUpdates(rows)
      } catch (err) {
        if (active) setError(err?.message || 'Unable to load incident timeline.')
      } finally {
        if (active) setLoading(false)
      }
    }

    load()

    const channelId = `jasetu-incident-timeline-${incidentId}-${Math.random().toString(36).slice(2, 8)}`
    const channel = client
      .channel(channelId)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'incident_updates',
          filter: `incident_id=eq.${incidentId}`,
        },
        () => {
          if (active) load()
        }
      )
      .subscribe()

    return () => {
      active = false
      client.removeChannel(channel)
    }
  }, [incidentId])

  const timeline = useMemo(
    () => buildIncidentTimeline(incident, updates),
    [incident, updates]
  )

  return (
    <div className="rounded-lg border border-slate-800 bg-slate-950/50 p-3 space-y-2">
      <div className="flex items-center gap-1.5 text-xs font-medium text-slate-300">
        <Clock className="h-3.5 w-3.5 text-teal-400" aria-hidden="true" />
        <span>Incident Timeline</span>
      </div>

      {loading ? (
        <p className="text-xs text-slate-400">Loading activity history...</p>
      ) : error ? (
        <p role="alert" className="text-xs text-red-400">{error}</p>
      ) : timeline.length === 0 ? (
        <p className="text-xs text-slate-400">No activity recorded yet.</p>
      ) : (
        <ul className="space-y-2 text-xs">
          {timeline.map((entry) => (
            <li
              key={entry.id}
              className="border-l-2 border-teal-500/40 pl-2.5 space-y-0.5"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-slate-200">{entry.action}</span>
                <span className="text-[11px] text-slate-500">
                  {(() => {
                    if (!entry.timestamp) return 'Just now'
                    const d = new Date(entry.timestamp)
                    return Number.isNaN(d.getTime()) ? 'Time unavailable' : d.toLocaleString()
                  })()}
                </span>
              </div>
              <p className="text-slate-400">
                By <span className="text-slate-300">{entry.actor}</span>
                {entry.description ? ` — ${entry.description}` : ''}
              </p>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
