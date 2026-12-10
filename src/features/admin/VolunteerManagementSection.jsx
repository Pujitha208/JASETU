import { useMemo, useState } from 'react'
import { Users, ClipboardList, MapPin } from 'lucide-react'
import Card from '../../components/ui/Card'
import EmptyState from '../../components/ui/EmptyState'
import StatusBadge from '../../components/ui/StatusBadge'
import { filterVolunteers } from '../../lib/adminAnalytics'

export default function VolunteerManagementSection({ volunteers = [] }) {
  const [search, setSearch] = useState('')
  const [availability, setAvailability] = useState('All')

  const safeVolunteers = Array.isArray(volunteers) ? volunteers : []

  const filtered = useMemo(
    () => filterVolunteers(safeVolunteers, { search, availability }),
    [safeVolunteers, search, availability]
  )

  const maxLoad = useMemo(
    () => Math.max(1, ...safeVolunteers.map((vol) => vol.assignedIncidentIds?.length || 0)),
    [safeVolunteers]
  )

  return (
    <Card
      id="volunteers"
      header={
        <div className="flex w-full flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="text-sm font-semibold text-white">Volunteer Management</h3>
            <p className="mt-0.5 text-xs text-slate-400">
              Volunteer availability and current incident workload
            </p>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <label htmlFor="volunteer-availability-filter" className="sr-only">
              Filter by availability
            </label>
            <select
              id="volunteer-availability-filter"
              value={availability}
              onChange={(event) => setAvailability(event.target.value)}
              className="rounded bg-slate-800 p-2 text-sm text-slate-200"
            >
              <option value="All">All availability</option>
              <option value="NORMAL">Available</option>
              <option value="BUSY">Busy</option>
            </select>

            <label htmlFor="volunteer-search" className="sr-only">
              Search volunteers
            </label>
            <input
              id="volunteer-search"
              type="text"
              placeholder="Search volunteers…"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              className="rounded bg-slate-800 p-2 text-sm text-slate-200"
            />
          </div>
        </div>
      }
    >
      {filtered.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No matching volunteers"
          description="No volunteers match the current search or availability filter."
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((volunteer) => {
            const assignedCount = Array.isArray(volunteer.assignedIncidentIds)
              ? volunteer.assignedIncidentIds.length
              : 0
            const loadPct = Math.round((assignedCount / maxLoad) * 100)
            const zone = volunteer.zone || 'Zone not assigned'
            const team = volunteer.team || 'Volunteer'

            return (
              <div
                key={volunteer.id}
                className="space-y-3 rounded-lg border border-slate-800 bg-slate-950/50 p-4"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-white">
                      {volunteer.name || 'Unnamed volunteer'}
                    </p>
                    <p className="mt-1 flex items-center gap-1 text-xs text-slate-400">
                      <MapPin size={12} aria-hidden="true" />
                      <span>{team} · {zone}</span>
                    </p>
                  </div>
                  <StatusBadge status={volunteer.availability || 'Available'} />
                </div>

                <div className="flex items-center justify-between rounded-md bg-slate-900/70 px-3 py-2">
                  <span className="flex items-center gap-2 text-xs text-slate-400">
                    <ClipboardList size={14} aria-hidden="true" />
                    Active assigned incidents
                  </span>
                  <span className="text-sm font-semibold text-slate-100">
                    {assignedCount}
                  </span>
                </div>

                <div>
                  <div className="mb-1 flex items-center justify-between text-[11px] text-slate-400">
                    <span>Workload</span>
                    <span>{assignedCount} task{assignedCount === 1 ? '' : 's'}</span>
                  </div>
                  <div
                    className="h-1.5 overflow-hidden rounded-full bg-slate-800"
                    role="progressbar"
                    aria-label={`${volunteer.name || 'Volunteer'} workload`}
                    aria-valuemin={0}
                    aria-valuemax={maxLoad}
                    aria-valuenow={assignedCount}
                  >
                    <div
                      className="h-full rounded-full bg-teal-500"
                      style={{ width: `${loadPct}%` }}
                    />
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </Card>
  )
}
