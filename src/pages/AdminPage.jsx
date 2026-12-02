import { useMemo } from 'react'
import {
  AlertTriangle,
  ShieldAlert,
  Users,
  MapPin,
} from 'lucide-react'
import Card from '../components/ui/Card'
import StatusBadge from '../components/ui/StatusBadge'
import ZoneOverviewSection from '../features/admin/ZoneOverviewSection'
import EventMapSection from '../features/admin/EventMapSection'
import RecentIncidentsSection from '../features/admin/RecentIncidentsSection'
import IncidentManagementSection from '../features/admin/IncidentManagementSection'
import ResponderAndActivitySection from '../features/admin/ResponderAndActivitySection'
import {
  SIMULATED_EVENT_CONTEXT,
  SIMULATED_ZONES,
  SIMULATED_RESPONDERS,
  SIMULATED_ACTIVITY,
} from '../features/admin/mockAdminData'
import useIncidents from '../hooks/useIncidents'

const KPI_ICONS = {
  'active-incidents': AlertTriangle,
  'open-incidents': ShieldAlert,
  'responders-available': Users,
  'monitored-zones': MapPin,
}

export default function AdminPage() {
  const { incidents, updateIncident } = useIncidents()

  const handleUpdateIncident = (id, updates) => {
    updateIncident(id, updates)
  }

  const kpis = useMemo(() => {
    const active = incidents.filter((inc) => inc.status !== 'RESOLVED')
    const highPriorityActive = active.filter(
      (inc) => inc.priority === 'Critical' || inc.priority === 'High'
    ).length
    const openCount = incidents.filter((inc) => inc.status === 'OPEN').length
    const availableResponders =
      SIMULATED_RESPONDERS.find((r) => r.label === 'Available')?.count ?? 0
    const totalResponders = SIMULATED_RESPONDERS.reduce((sum, r) => sum + r.count, 0)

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
  }, [incidents])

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

        <div className="shrink-0 px-3.5 py-2 rounded-lg bg-slate-900 border border-slate-800 text-left sm:text-right">
          <p className="text-xs font-medium text-slate-200">
            {SIMULATED_EVENT_CONTEXT.eventName}
          </p>
          <p className="text-[11px] text-slate-400">
            {SIMULATED_EVENT_CONTEXT.sectorLabel}
          </p>
        </div>
      </div>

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

      {/* Sections 6, 7 & 8: Interactive Event Map + Responder Summary & Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <EventMapSection incidents={incidents} />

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
    </div>
  )
}
