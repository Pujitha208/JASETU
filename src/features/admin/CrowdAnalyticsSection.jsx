import { useEffect, useMemo, useState } from 'react'
import { Activity, AlertTriangle, ArrowRight, Clock, TrendingUp } from 'lucide-react'
import Card from '../../components/ui/Card'
import StatusBadge from '../../components/ui/StatusBadge'
import {
  computeCrowdAnalytics,
  listZoneMetricHistory,
} from '../../services/crowdIntelligenceRepository'

const DENSITY_BADGE = {
  LOW: 'NORMAL',
  MEDIUM: 'ASSIGNED',
  HIGH: 'HIGH_OCCUPANCY',
  CRITICAL: 'RESTRICTED',
}

export default function CrowdAnalyticsSection({ activeEvent, zones = [], metrics = [] }) {
  const [hours, setHours] = useState(6)
  const [history, setHistory] = useState([])
  const [loadingHistory, setLoadingHistory] = useState(false)
  const [historyError, setHistoryError] = useState('')

  useEffect(() => {
    if (!activeEvent?.id) {
      setHistory([])
      return undefined
    }
    let active = true
    setLoadingHistory(true)
    setHistoryError('')
    listZoneMetricHistory(activeEvent.id, hours)
      .then((rows) => {
        if (active) setHistory(rows)
      })
      .catch((err) => {
        if (active) setHistoryError(err?.message || 'Unable to load historical crowd trends.')
      })
      .finally(() => {
        if (active) setLoadingHistory(false)
      })
    return () => {
      active = false
    }
  }, [activeEvent?.id, hours, metrics])

  const analytics = useMemo(
    () => computeCrowdAnalytics(zones, metrics, history),
    [zones, metrics, history]
  )

  return (
    <Card id="crowd-analytics" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Activity className="h-4 w-4 text-sky-400" />
          <h3 className="text-sm font-semibold text-slate-100">
            Advanced Crowd Analytics &amp; Trends
          </h3>
        </div>
        <div className="flex items-center gap-1.5 text-xs">
          <Clock className="h-3.5 w-3.5 text-slate-400" />
          <label htmlFor="crowd-history-range" className="sr-only">
            Historical time range
          </label>
          <select
            id="crowd-history-range"
            value={hours}
            onChange={(e) => setHours(Number(e.target.value))}
            className="rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1 text-xs text-slate-200"
          >
            <option value={1}>Last 1 hour</option>
            <option value={6}>Last 6 hours</option>
            <option value={24}>Last 24 hours</option>
          </select>
        </div>
      </div>

      {analytics.alerts.length > 0 && (
        <div role="alert" className="space-y-1.5 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3">
          {analytics.alerts.map((alert) => (
            <div key={alert.key} className="flex items-center gap-2 text-xs text-rose-200">
              <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-rose-400" />
              <span>{alert.message}</span>
            </div>
          ))}
        </div>
      )}

      {analytics.increasingZones.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 rounded-lg border border-amber-500/25 bg-amber-500/10 px-3 py-2 text-xs text-amber-200">
          <TrendingUp className="h-3.5 w-3.5 text-amber-400" />
          <span>
            Increasing density observed in:{' '}
            {analytics.increasingZones.map((z) => z.zoneName).join(', ')}
          </span>
        </div>
      )}

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {analytics.zoneSummaries.length === 0 ? (
          <p className="text-xs text-slate-400">No zones available for this event.</p>
        ) : (
          analytics.zoneSummaries.map((z) => (
            <div
              key={z.zoneId}
              className={`rounded-xl border p-3 text-xs ${
                z.densityLevel === 'CRITICAL'
                  ? 'border-rose-500/40 bg-rose-500/5'
                  : 'border-slate-800 bg-slate-900/60'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-slate-100">{z.zoneName}</span>
                <StatusBadge status={DENSITY_BADGE[z.densityLevel] || 'NORMAL'} />
              </div>
              <div className="mt-2 space-y-1 text-slate-400">
                <p>Movement: {z.movementLevel}</p>
                <p>
                  Updated:{' '}
                  {z.recordedAt ? new Date(z.recordedAt).toLocaleTimeString() : 'No data yet'}
                </p>
              </div>
            </div>
          ))
        )}
      </div>

      {analytics.recommendations.length > 0 && (
        <div className="space-y-2 rounded-xl border border-slate-800 bg-slate-900/50 p-3">
          <p className="text-xs font-semibold text-slate-200">
            Suggested Diversions (Requires Explicit Admin Approval)
          </p>
          <ul className="space-y-1.5 text-xs text-slate-300">
            {analytics.recommendations.map((rec) => (
              <li key={rec.fromZoneId} className="flex items-center gap-2">
                <span className="font-medium text-amber-300">{rec.fromZoneName}</span>
                <ArrowRight className="h-3.5 w-3.5 text-slate-500" />
                <span>{rec.toZoneName}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="text-xs text-slate-400">
        {loadingHistory ? (
          <span>Loading historical crowd trends...</span>
        ) : historyError ? (
          <span className="text-rose-400">{historyError}</span>
        ) : history.length === 0 ? (
          <span>No historical crowd records found for the selected {hours}h window.</span>
        ) : (
          <span>
            Showing {history.length} recorded crowd metric(s) over the last {hours} hour(s).
          </span>
        )}
      </div>
    </Card>
  )
}
