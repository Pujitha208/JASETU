import { lazy, Suspense, useMemo, useState } from 'react'
import {
  AlertTriangle,
  RotateCcw,
  ShieldAlert,
  Users,
  MapPin,
} from 'lucide-react'
import Button from '../components/ui/Button'
import Card from '../components/ui/Card'
import LoadingState from '../components/ui/LoadingState'
import Modal from '../components/ui/Modal'
import StatusBadge from '../components/ui/StatusBadge'
import ZoneOverviewSection from '../features/admin/ZoneOverviewSection'
import RecentIncidentsSection from '../features/admin/RecentIncidentsSection'
import IncidentManagementSection from '../features/admin/IncidentManagementSection'
import ResponderAndActivitySection from '../features/admin/ResponderAndActivitySection'
import OperationalInsightsSection from '../features/admin/OperationalInsightsSection'
import VolunteerManagementSection from '../features/admin/VolunteerManagementSection'
import CameraIntelligenceSection from '../features/admin/CameraIntelligenceSection'

const EventMapSection = lazy(() => import('../features/admin/EventMapSection'))
import {
  SIMULATED_EVENT_CONTEXT,
  SIMULATED_ZONES,
  SIMULATED_RESPONDERS,
  SIMULATED_VOLUNTEER_ROSTER,
  SIMULATED_ACTIVITY,
} from '../features/admin/mockAdminData'
import { computeDashboardAnalytics, computeOperationalInsights } from '../lib/adminAnalytics'
import useIncidents from '../hooks/useIncidents'

const KPI_ICONS = {
  'active-incidents': AlertTriangle,
  'open-incidents': ShieldAlert,
  'responders-available': Users,
  'monitored-zones': MapPin,
}

export default function AdminPage() {
  const { incidents, addIncident, updateIncident, resetPrototypeIncidents } = useIncidents()
  const [isResetConfirmOpen, setIsResetConfirmOpen] = useState(false)
  const [resetMessage, setResetMessage] = useState('')

  const handleUpdateIncident = (id, updates) => {
    setResetMessage('')
    updateIncident(id, updates)
  }

  const volunteerRoster = useMemo(() => {
    const activeById = new Map(
      incidents
        .filter((inc) => inc.status === 'ASSIGNED' || inc.status === 'RESPONDING')
        .map((inc) => [inc.id, inc])
    )
    return SIMULATED_VOLUNTEER_ROSTER.map((vol) => {
      const activeIds = (vol.assignedIncidentIds || []).filter((id) => activeById.has(id))
      const isBusy = activeIds.some((id) => activeById.get(id)?.status === 'RESPONDING')
      return {
        ...vol,
        assignedIncidentIds: activeIds,
        availability: isBusy ? 'BUSY' : 'NORMAL',
      }
    })
  }, [incidents])

  const analytics = useMemo(
    () => computeDashboardAnalytics(incidents, SIMULATED_RESPONDERS),
    [incidents]
  )

  const insights = useMemo(
    () => computeOperationalInsights(incidents, volunteerRoster),
    [incidents, volunteerRoster]
  )

  const kpis = useMemo(() => {
    const active = incidents.filter((inc) => inc.status !== 'RESOLVED')
    const highPriorityActive = active.filter(
      (inc) => inc.priority === 'Critical' || inc.priority === 'High'
    ).length
    const openCount = analytics.open
    const availableResponders = analytics.volunteers.available
    const totalResponders = analytics.volunteers.total

    return [
      {
        id: 'active-incidents',
        label: 'Active Incidents',
        value: String(active.length),
        context: `${highPriorityActive} high priority`,
        status: active.length > 0 ? 'OPEN' : 'RESOLVED',
      },
      {
        id: 'open-incidents',
        label: 'Open Incidents',
        value: String(openCount),
        context: 'Awaiting assignment',
        status: openCount > 0 ? 'ASSIGNED' : 'RESOLVED',
      },
      {
        id: 'responders-available',
        label: 'Responders Available',
        value: String(availableResponders),
        context: `Out of ${totalResponders} total`,
        status: 'NORMAL',
      },
      {
        id: 'monitored-zones',
        label: 'Monitored Zones',
        value: String(SIMULATED_ZONES.length),
        context: 'Zones A–D',
        status: 'NORMAL',
      },
    ]
  }, [incidents, analytics])

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Section 1: Dashboard Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-2 border-b border-slate-800/80">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="text-2xl font-bold text-white tracking-tight">
              Operations Overview
            </h2>
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-teal-500/15 text-teal-400 border border-teal-500/30">
              Prototype Simulation
            </span>
          </div>
          <p className="mt-1 text-sm text-slate-400">
            Simulated crowd safety and incident coordination overview. Figures shown are static placeholders, not live event data.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Button
            variant="secondary"
            size="sm"
            icon={RotateCcw}
            onClick={() => setIsResetConfirmOpen(true)}
            title="Reset simulated incidents to default state"
          >
            Reset Demo
          </Button>
          <div className="shrink-0 px-3.5 py-2 rounded-lg bg-slate-900 border border-slate-800 text-left sm:text-right">
            <p className="text-xs font-medium text-slate-200">
              {SIMULATED_EVENT_CONTEXT.eventName}
            </p>
            <p className="text-[11px] text-slate-400">
              {SIMULATED_EVENT_CONTEXT.sectorLabel}
            </p>
          </div>
        </div>
      </div>

      {resetMessage && (
        <div
          role="status"
          className="flex items-center justify-between gap-3 rounded-lg border border-emerald-500/25 bg-emerald-500/10 px-4 py-2.5 text-xs text-emerald-300"
        >
          <span>{resetMessage}</span>
          <button
            type="button"
            onClick={() => setResetMessage('')}
            className="rounded px-2 py-0.5 text-emerald-200 hover:bg-emerald-500/20"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Section 2: Operational KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {kpis.map((kpi) => {
          const Icon = KPI_ICONS[kpi.id] || AlertTriangle
          return (
            <Card key={kpi.id}>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-medium text-slate-400 uppercase tracking-wider">
                    {kpi.label}
                  </p>
                  <p className="mt-2 text-2xl font-bold text-white">
                    {kpi.value}
                  </p>
                </div>
                <div className="w-9 h-9 rounded-lg bg-slate-800 flex items-center justify-center shrink-0">
                  <Icon className="w-4 h-4 text-teal-400" />
                </div>
              </div>
              <div className="mt-3 flex items-center justify-between gap-2">
                <span className="text-xs text-slate-400 truncate">
                  {kpi.context}
                </span>
                <StatusBadge status={kpi.status} />
              </div>
            </Card>
          )
        })}
      </div>

      {/* Sections 3 & 4: Zone Overview + Crowd Monitoring Visualization */}
      <ZoneOverviewSection zones={SIMULATED_ZONES} />

      {/* Dashboard Analytics & Volunteer Overview */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card
          header={
            <div>
              <h3 className="text-sm font-semibold text-white">Dashboard Analytics</h3>
              <p className="text-xs text-slate-400 mt-0.5">Live breakdown derived from prototype incidents</p>
            </div>
          }
        >
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4">
            <div className="rounded-lg border border-slate-800 bg-slate-950/50 p-3">
              <p className="text-[11px] uppercase tracking-wider text-slate-400">Total</p>
              <p className="mt-1 text-xl font-bold text-white">{analytics.total}</p>
            </div>
            <div className="rounded-lg border border-slate-800 bg-slate-950/50 p-3">
              <p className="text-[11px] uppercase tracking-wider text-slate-400">Open</p>
              <p className="mt-1 text-xl font-bold text-red-400">{analytics.open}</p>
            </div>
            <div className="rounded-lg border border-slate-800 bg-slate-950/50 p-3">
              <p className="text-[11px] uppercase tracking-wider text-slate-400">Responding</p>
              <p className="mt-1 text-xl font-bold text-blue-400">{analytics.responding}</p>
            </div>
            <div className="rounded-lg border border-slate-800 bg-slate-950/50 p-3">
              <p className="text-[11px] uppercase tracking-wider text-slate-400">Resolved</p>
              <p className="mt-1 text-xl font-bold text-emerald-400">{analytics.resolved}</p>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div>
              <p className="font-medium text-slate-300 mb-2">By Category</p>
              <ul className="space-y-1.5 text-slate-400">
                {analytics.byCategory.map((item) => (
                  <li key={item.label} className="flex items-center justify-between">
                    <span className="truncate">{item.label}</span>
                    <span className="font-mono text-slate-200">{item.count}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <p className="font-medium text-slate-300 mb-2">By Zone</p>
              <ul className="space-y-1.5 text-slate-400">
                {analytics.byZone.map((item) => (
                  <li key={item.label} className="flex items-center justify-between">
                    <span className="truncate">{item.label}</span>
                    <span className="font-mono text-slate-200">{item.count}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </Card>

        <Card
          header={
            <div>
              <h3 className="text-sm font-semibold text-white">Volunteer Overview</h3>
              <p className="text-xs text-slate-400 mt-0.5">Prototype responder capacity and active assignments</p>
            </div>
          }
        >
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-lg border border-slate-800 bg-slate-950/50 p-3">
              <p className="text-[11px] uppercase tracking-wider text-slate-400">Total Volunteers</p>
              <p className="mt-1 text-xl font-bold text-white">{analytics.volunteers.total}</p>
            </div>
            <div className="rounded-lg border border-slate-800 bg-slate-950/50 p-3">
              <p className="text-[11px] uppercase tracking-wider text-slate-400">Available</p>
              <p className="mt-1 text-xl font-bold text-emerald-400">{analytics.volunteers.available}</p>
            </div>
            <div className="rounded-lg border border-slate-800 bg-slate-950/50 p-3">
              <p className="text-[11px] uppercase tracking-wider text-slate-400">Busy</p>
              <p className="mt-1 text-xl font-bold text-amber-400">{analytics.volunteers.busy}</p>
            </div>
            <div className="rounded-lg border border-slate-800 bg-slate-950/50 p-3">
              <p className="text-[11px] uppercase tracking-wider text-slate-400">Active Assignments</p>
              <p className="mt-1 text-xl font-bold text-teal-400">{analytics.volunteers.activeAssignments}</p>
            </div>
          </div>
        </Card>
      </div>

      {/* Sections 6, 7 & 8: Interactive Event Map + Responder Summary & Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Suspense fallback={<LoadingState message="Loading event map…" className="lg:col-span-2 min-h-[360px]" />}>
          <EventMapSection incidents={incidents} />
        </Suspense>

        <ResponderAndActivitySection
          responders={SIMULATED_RESPONDERS}
          activity={SIMULATED_ACTIVITY}
        />
      </div>

      {/* Section 4: Incident Management */}
      <IncidentManagementSection
        incidents={incidents}
        responders={SIMULATED_RESPONDERS}
        onUpdateIncident={handleUpdateIncident}
      />

      {/* Section 5: Recent Incidents */}
      <RecentIncidentsSection incidents={incidents} />

      {/* Operational Insights & Volunteer Management */}
      <OperationalInsightsSection insights={insights} />
      <VolunteerManagementSection volunteers={volunteerRoster} />

      {/* Camera AI Crowd Intelligence */}
      <CameraIntelligenceSection onCreateIncident={addIncident} />

      <Modal
        isOpen={isResetConfirmOpen}
        onClose={() => setIsResetConfirmOpen(false)}
        title="Reset prototype demo data?"
      >
        <div className="space-y-4">
          <p className="text-sm text-slate-300">
            This will restore the simulated incident list to its initial prototype state in this browser. Your authentication session will not be affected.
          </p>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setIsResetConfirmOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="danger"
              onClick={() => {
                resetPrototypeIncidents()
                setIsResetConfirmOpen(false)
                setResetMessage('Prototype incidents restored to default simulated state.')
              }}
            >
              Confirm Reset
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  )
}
