import { useMemo, useState } from 'react'
import { Users } from 'lucide-react'
import Card from '../../components/ui/Card'
import EmptyState from '../../components/ui/EmptyState'
import StatusBadge from '../../components/ui/StatusBadge'
import { filterVolunteers } from '../../lib/adminAnalytics'

export default function VolunteerManagementSection({ volunteers = [] }) {
  const [search, setSearch] = useState('')
  const [availability, setAvailability] = useState('All')

  const filtered = useMemo(
    () => filterVolunteers(volunteers, { search, availability }),
    [volunteers, search, availability]
  )

  const maxLoad = useMemo(
    () => Math.max(1, ...volunteers.map((v) => v.assignedIncidentIds?.length || 0)),
    [volunteers]
  )

  return (
    <Card
      id="volunteers"
      header={
        <div className="flex w-full flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="text-sm font-semibold text-white">Volunteer Management (Prototype)</h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Simulated volunteer profiles, availability, and workload distribution
            </p>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <label htmlFor="volunteer-availability-filter" className="sr-only">Filter by availability</label>
            <select
              id="volunteer-availability-filter"
              value={availability}
              onChange={(e) => setAvailability(e.target.value)}
              className="rounded bg-slate-800 text-slate-200 text-sm p-2"
            >
              <option value="All">All availability</option>
              <option value="NORMAL">Available (Normal)</option>
              <option value="BUSY">Busy</option>
            </select>
            <label htmlFor="volunteer-search" className="sr-only">Search volunteers</label>
            <input
              id="volunteer-search"
              type="text"
              placeholder="Search volunteers…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="rounded bg-slate-800 text-slate-200 text-sm p-2"
            />
          </div>
        </div>
      }
    >
      {filtered.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No matching volunteers"
          description="No prototype volunteers match the current search or availability filter."
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((vol) => {
            const assignedCount = vol.assignedIncidentIds?.length || 0
            const loadPct = Math.round((assignedCount / maxLoad) * 100)
            return (
              <div key={vol.id} className="rounded-lg border border-slate-800 bg-slate-950/50 p-4 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-white truncate">{vol.name}</p>
                    <p className="text-xs text-slate-400">{vol.team} · {vol.zone}</p>
                  </div>
                  <StatusBadge status={vol.availability} />
                </div>
                <div className="text-xs text-slate-400">
                  Assigned incidents:{' '}
                  <span className="font-mono text-slate-200">
                    {assignedCount > 0 ? vol.assignedIncidentIds.join(', ') : 'None'}
                  </span>
                </div>
                <div>
                  <div className="flex items-center justify-between text-[11px] text-slate-400 mb-1">
                    <span>Workload</span>
                    <span>{assignedCount} task{assignedCount === 1 ? '' : 's'}</span>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-slate-800">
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
