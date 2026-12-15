import { useEffect, useMemo, useState } from 'react'
import { AlertTriangle, CheckCircle2, Plus, Route, XCircle } from 'lucide-react'
import Button from '../../components/ui/Button'
import Card from '../../components/ui/Card'
import StatusBadge from '../../components/ui/StatusBadge'
import {
  approveOrRejectDiversion,
  computeCapacityUtilization,
  createCrowdDiversion,
  isMetricStale,
  recordZoneCrowdMetric,
  subscribeToCrowdUpdates,
} from '../../services/crowdIntelligenceRepository'

const DENSITY_BADGE_STATUS = {
  LOW: 'NORMAL',
  MEDIUM: 'ASSIGNED',
  HIGH: 'HIGH_OCCUPANCY',
  CRITICAL: 'RESTRICTED',
}

export default function CrowdDiversionSection({
  events = [],
  zones = [],
  metrics = [],
  diversions = [],
  onRefresh,
}) {
  const activeEvent = useMemo(
    () => events.find((e) => e.status === 'active') || events[0] || null,
    [events]
  )
  const eventZones = useMemo(
    () => zones.filter((z) => !activeEvent || !z.event_id || z.event_id === activeEvent.id),
    [zones, activeEvent]
  )
  const metricByZone = useMemo(
    () => new Map(metrics.map((m) => [m.zone_id, m])),
    [metrics]
  )
  const zoneNames = useMemo(
    () => new Map(zones.map((z) => [z.id, z.name])),
    [zones]
  )

  const [metricForm, setMetricForm] = useState({
    zone_id: '',
    estimated_count: '',
    movement_level: 'LOW',
    source: 'MANUAL',
  })
  const [diversionForm, setDiversionForm] = useState({
    from_zone_id: '',
    to_zone_id: '',
    recommended_route: '',
    reason: '',
  })
  const [feedback, setFeedback] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (!activeEvent?.id || typeof onRefresh !== 'function') return undefined
    const unsubscribe = subscribeToCrowdUpdates(activeEvent.id, {
      onMetricChange: () => {
        onRefresh()
      },
      onDiversionChange: () => {
        onRefresh()
      },
    })
    return () => {
      unsubscribe()
    }
  }, [activeEvent?.id, onRefresh])

  const handleRecordMetric = async (e) => {
    e.preventDefault()
    if (!activeEvent) return
    setBusy(true)
    setError('')
    setFeedback('')
    try {
      const selectedZone = zones.find((z) => z.id === metricForm.zone_id)
      await recordZoneCrowdMetric(
        {
          event_id: activeEvent.id,
          zone_id: metricForm.zone_id,
          estimated_count: Number(metricForm.estimated_count),
          movement_level: metricForm.movement_level,
          source: metricForm.source,
        },
        selectedZone?.capacity
      )
      setMetricForm({ zone_id: '', estimated_count: '', movement_level: 'LOW', source: 'MANUAL' })
      setFeedback('Zone crowd metric recorded.')
      await onRefresh?.()
    } catch (err) {
      setError(err?.message || 'Unable to record crowd metric.')
    } finally {
      setBusy(false)
    }
  }

  const handleCreateDiversion = async (e) => {
    e.preventDefault()
    if (!activeEvent) return
    setBusy(true)
    setError('')
    setFeedback('')
    try {
      await createCrowdDiversion({
        event_id: activeEvent.id,
        ...diversionForm,
      })
      setDiversionForm({ from_zone_id: '', to_zone_id: '', recommended_route: '', reason: '' })
      setFeedback('Diversion recommendation created (pending admin approval).')
      await onRefresh?.()
    } catch (err) {
      setError(err?.message || 'Unable to create diversion.')
    } finally {
      setBusy(false)
    }
  }

  const handleDiversionAction = async (id, action) => {
    setBusy(true)
    setError('')
    setFeedback('')
    try {
      await approveOrRejectDiversion(id, action, 60)
      setFeedback(`Diversion ${action === 'approve' ? 'activated' : 'rejected'}.`)
      await onRefresh?.()
    } catch (err) {
      setError(err?.message || 'Unable to update diversion.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Card
      id="crowd-intelligence"
      header={
        <div>
          <h3 className="text-sm font-semibold text-white">
            Smart Crowd Intelligence & Diversions
          </h3>
          <p className="mt-0.5 text-xs text-slate-400">
            Zone density monitoring, capacity utilization, and Admin-approved crowd diversions
          </p>
        </div>
      }
    >
      <div className="space-y-6">
        {feedback && (
          <p role="status" className="rounded-lg border border-emerald-500/25 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-300">
            {feedback}
          </p>
        )}
        {error && (
          <p role="alert" className="rounded-lg border border-red-500/25 bg-red-500/10 px-3 py-2 text-xs text-red-300">
            {error}
          </p>
        )}

        {/* Zone Crowd Monitoring Grid */}
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {eventZones.map((zone) => {
            const metric = metricByZone.get(zone.id)
            const stale = metric ? isMetricStale(metric.recorded_at) : true
            const util = metric ? computeCapacityUtilization(metric.estimated_count, zone.capacity) : null
            const density = metric?.density_level || 'LOW'
            return (
              <div
                key={zone.id}
                className="rounded-lg border border-slate-800 bg-slate-950/50 p-3.5 space-y-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <h4 className="text-sm font-semibold text-white">{zone.name}</h4>
                  <StatusBadge
                    status={DENSITY_BADGE_STATUS[density] || 'NORMAL'}
                    label={metric ? density : 'NO DATA'}
                  />
                </div>
                {metric ? (
                  <>
                    <p className="text-xs text-slate-300">
                      Est. Count: <span className="font-semibold text-white">{metric.estimated_count}</span>
                      {util != null ? ` (${util}% cap)` : ''}
                    </p>
                    <p className="text-[11px] text-slate-400">
                      Source: {metric.source} • {new Date(metric.recorded_at).toLocaleTimeString()}
                    </p>
                    {stale && (
                      <p className="flex items-center gap-1 text-[11px] text-amber-400">
                        <AlertTriangle className="h-3 w-3" /> Stale metric (&gt;10m)
                      </p>
                    )}
                  </>
                ) : (
                  <p className="text-xs text-slate-500">No crowd metric recorded yet.</p>
                )}
              </div>
            )
          })}
        </div>

        {/* Record Metric + Create Diversion */}
        <div className="grid gap-6 lg:grid-cols-2">
          <form onSubmit={handleRecordMetric} className="space-y-3 rounded-lg border border-slate-800 bg-slate-950/40 p-4">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
              Record Zone Metric
            </h4>
            <div className="grid gap-2 sm:grid-cols-2">
              <select
                aria-label="Metric zone"
                value={metricForm.zone_id}
                onChange={(e) => setMetricForm((c) => ({ ...c, zone_id: e.target.value }))}
                className="rounded bg-slate-800 p-2 text-xs text-slate-100"
              >
                <option value="">Select zone</option>
                {eventZones.map((z) => (
                  <option key={z.id} value={z.id}>{z.name}</option>
                ))}
              </select>
              <input
                aria-label="Estimated count"
                type="number"
                min="0"
                placeholder="Estimated count"
                value={metricForm.estimated_count}
                onChange={(e) => setMetricForm((c) => ({ ...c, estimated_count: e.target.value }))}
                className="rounded bg-slate-800 p-2 text-xs text-slate-100"
              />
            </div>
            <Button type="submit" size="sm" icon={Plus} disabled={busy || !activeEvent}>
              Save Metric
            </Button>
          </form>

          <form onSubmit={handleCreateDiversion} className="space-y-3 rounded-lg border border-slate-800 bg-slate-950/40 p-4">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
              Propose Crowd Diversion
            </h4>
            <div className="grid gap-2 sm:grid-cols-2">
              <select
                aria-label="From overcrowded zone"
                value={diversionForm.from_zone_id}
                onChange={(e) => setDiversionForm((c) => ({ ...c, from_zone_id: e.target.value }))}
                className="rounded bg-slate-800 p-2 text-xs text-slate-100"
              >
                <option value="">From zone</option>
                {eventZones.map((z) => (
                  <option key={z.id} value={z.id}>{z.name}</option>
                ))}
              </select>
              <select
                aria-label="To safe alternative zone"
                value={diversionForm.to_zone_id}
                onChange={(e) => setDiversionForm((c) => ({ ...c, to_zone_id: e.target.value }))}
                className="rounded bg-slate-800 p-2 text-xs text-slate-100"
              >
                <option value="">To safe zone</option>
                {eventZones.map((z) => (
                  <option key={z.id} value={z.id}>{z.name}</option>
                ))}
              </select>
            </div>
            <input
              aria-label="Recommended route"
              type="text"
              placeholder="Recommended route (e.g. Use East Corridor Gate 2)"
              value={diversionForm.recommended_route}
              onChange={(e) => setDiversionForm((c) => ({ ...c, recommended_route: e.target.value }))}
              className="w-full rounded bg-slate-800 p-2 text-xs text-slate-100"
            />
            <Button type="submit" size="sm" icon={Route} disabled={busy || !activeEvent}>
              Create Recommendation
            </Button>
          </form>
        </div>

        {/* Diversion Approval List */}
        {diversions.length > 0 && (
          <div className="space-y-2">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
              Diversion Recommendations
            </h4>
            <div className="divide-y divide-slate-800 rounded-lg border border-slate-800">
              {diversions.map((d) => (
                <div key={d.id} className="flex flex-col gap-2 p-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="text-xs">
                    <p className="font-semibold text-white">
                      {zoneNames.get(d.from_zone_id) || 'Zone'} → {zoneNames.get(d.to_zone_id) || 'Safe Zone'}
                    </p>
                    <p className="text-slate-400">{d.recommended_route}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <StatusBadge
                      status={d.status === 'active' ? 'NORMAL' : d.status === 'pending_approval' ? 'ASSIGNED' : 'RESTRICTED'}
                      label={d.status.replace('_', ' ')}
                    />
                    {d.status === 'pending_approval' && (
                      <>
                        <Button
                          size="sm"
                          variant="primary"
                          icon={CheckCircle2}
                          disabled={busy}
                          onClick={() => handleDiversionAction(d.id, 'approve')}
                        >
                          Approve
                        </Button>
                        <Button
                          size="sm"
                          variant="secondary"
                          icon={XCircle}
                          disabled={busy}
                          onClick={() => handleDiversionAction(d.id, 'reject')}
                        >
                          Reject
                        </Button>
                      </>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </Card>
  )
}
