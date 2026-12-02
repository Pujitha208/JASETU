import { lazy, Suspense } from 'react'
import {
  AlertTriangle,
  Droplets,
  HeartPulse,
  HelpCircle,
  MapPin,
  Toilet,
} from 'lucide-react'
import Card from '../components/ui/Card'
import LoadingState from '../components/ui/LoadingState'
import StatusBadge from '../components/ui/StatusBadge'
import { SIMULATED_ZONES } from '../features/admin/mockAdminData'
import IncidentReportForm from '../features/pilgrim/IncidentReportForm'

const EventMapSection = lazy(() => import('../features/admin/EventMapSection'))
import {
  SIMULATED_EVENT,
  SIMULATED_FACILITIES,
} from '../features/pilgrim/mockPilgrimData'

const FACILITY_ICONS = {
  'Medical help': HeartPulse,
  'Drinking water': Droplets,
  'Toilets': Toilet,
  'Help desk': HelpCircle,
}

export default function PilgrimPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
      <div className="mb-6 border-b border-slate-800 pb-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
                Pilgrim Assistance
              </h1>
              <span className="inline-flex rounded-full border border-amber-500/30 bg-amber-500/15 px-2.5 py-0.5 text-xs font-medium text-amber-300">
                Prototype
              </span>
            </div>
            <p className="mt-1 text-sm text-slate-400">
              {SIMULATED_EVENT.name} • {SIMULATED_EVENT.area}
            </p>
          </div>
          <div className="flex items-start gap-2 rounded-lg border border-amber-500/20 bg-amber-500/10 px-3 py-2 text-xs leading-5 text-amber-200">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>All zones, facilities and reports shown here are simulated. This interface is not connected to emergency services.</span>
          </div>
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className="min-w-0 space-y-6">
          <Suspense fallback={<LoadingState message="Loading event map…" className="min-h-[360px]" />}>
            <EventMapSection />
          </Suspense>

          <Card
            header={
              <div>
                <h2 className="text-sm font-semibold text-white">Zone guidance</h2>
                <p className="mt-0.5 text-xs text-slate-400">Simulated prototype occupancy</p>
              </div>
            }
          >
            <div className="grid gap-3 sm:grid-cols-2">
              {SIMULATED_ZONES.map((zone) => (
                <div key={zone.id} className="rounded-lg border border-slate-800 bg-slate-950/50 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="text-sm font-semibold text-slate-100">{zone.name}</h3>
                      <p className="mt-1 text-xs text-slate-400">
                        {zone.occupancy.toLocaleString()} / {zone.capacity.toLocaleString()} people
                      </p>
                    </div>
                    <StatusBadge status={zone.status} />
                  </div>
                  <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-800">
                    <div
                      className="h-full rounded-full bg-teal-500"
                      style={{ width: `${zone.percentage}%` }}
                    />
                  </div>
                  <p className="mt-2 text-xs text-slate-400">Crowd level: {zone.percentage}% • Trend: {zone.trend}</p>
                </div>
              ))}
            </div>
          </Card>

          <Card
            header={
              <div>
                <h2 className="text-sm font-semibold text-white">Simulated facilities</h2>
                <p className="mt-0.5 text-xs text-slate-400">Prototype locations only</p>
              </div>
            }
          >
            <div className="grid gap-3 sm:grid-cols-2">
              {SIMULATED_FACILITIES.map((facility) => {
                const Icon = FACILITY_ICONS[facility.category] || MapPin
                return (
                  <div key={facility.id} className="rounded-lg border border-slate-800 bg-slate-950/50 p-4">
                    <div className="flex items-start gap-3">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-teal-500/10 text-teal-400">
                        <Icon className="h-4 w-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-medium uppercase tracking-wider text-teal-400">{facility.category}</p>
                        <h3 className="mt-1 text-sm font-semibold text-slate-100">{facility.name}</h3>
                        <p className="mt-1 text-xs leading-5 text-slate-400">{facility.zone} • {facility.location}</p>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          </Card>
        </div>

        <aside className="min-w-0">
          <IncidentReportForm />
        </aside>
      </div>
    </div>
  )
}
