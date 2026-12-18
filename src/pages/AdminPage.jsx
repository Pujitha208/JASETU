import { lazy, Suspense, useEffect, useMemo, useState } from 'react'
import { useLocation } from 'react-router-dom'
import {
  AlertTriangle,
  ShieldAlert,
  Users,
  MapPin,
} from 'lucide-react'
import Card from '../components/ui/Card'
import LoadingState from '../components/ui/LoadingState'
import StatusBadge from '../components/ui/StatusBadge'
import ZoneOverviewSection from '../features/admin/ZoneOverviewSection'
import RecentIncidentsSection from '../features/admin/RecentIncidentsSection'
import IncidentManagementSection from '../features/admin/IncidentManagementSection'
import ResponderAndActivitySection from '../features/admin/ResponderAndActivitySection'
import OperationalInsightsSection from '../features/admin/OperationalInsightsSection'
import VolunteerManagementSection from '../features/admin/VolunteerManagementSection'
import CameraIntelligenceSection from '../features/admin/CameraIntelligenceSection'
import EventManagementSection from '../features/admin/EventManagementSection'
import FacilityManagementSection from '../features/admin/FacilityManagementSection'
import CrowdDiversionSection from '../features/admin/CrowdDiversionSection'
import CrowdAnalyticsSection from '../features/admin/CrowdAnalyticsSection'
import MissingPersonAdminSection from '../features/admin/MissingPersonAdminSection'
import { listRecentIncidentActivity } from '../services/incidentActivityRepository.js'
import { assignVolunteerToIncident } from '../services/assignmentRepository.js'
import { listEvents } from '../services/eventRepository.js'
import {
  listCrowdDiversions,
  listLatestZoneMetrics,
} from '../services/crowdIntelligenceRepository.js'
const EventMapSection = lazy(() => import('../features/admin/EventMapSection'))
import useIncidents from '../hooks/useIncidents'
import { getSupabaseClient } from '../lib/supabase'

const KPI_ICONS = {
  'active-incidents': AlertTriangle,
  'open-incidents': ShieldAlert,
  'responders-available': Users,
  'monitored-zones': MapPin,
}

export default function AdminPage() {
  const { hash } = useLocation()
  const activeTab =
    hash === '#map'
      ? 'map'
      : hash === '#incidents'
        ? 'incidents'
        : hash === '#volunteers'
          ? 'volunteers'
          : 'dashboard'
  const { incidents, addIncident, updateIncident } = useIncidents()
  const [realVolunteers, setRealVolunteers] = useState([])
  const [volunteerLoadError, setVolunteerLoadError] = useState('')
  const [recentActivity, setRecentActivity] = useState([])
  const [activityLoadError, setActivityLoadError] = useState('')
  const [volunteerRefreshKey, setVolunteerRefreshKey] = useState(0)
  const [liveIncidents, setLiveIncidents] = useState([])
  const [liveIncidentError, setLiveIncidentError] = useState('')
  const [liveIncidentLoading, setLiveIncidentLoading] = useState(true)
  const [liveZones, setLiveZones] = useState([])
  const [liveEvents, setLiveEvents] = useState([])
  const [eventsError, setEventsError] = useState('')
  const [zoneMetrics, setZoneMetrics] = useState([])
  const [crowdDiversions, setCrowdDiversions] = useState([])

  useEffect(() => {
    let active = true

    const loadVolunteers = async () => {
      const client = getSupabaseClient()
      if (!client) {
        if (active) setVolunteerLoadError('Supabase is not configured.')
        return
      }

      const { data, error } = await client
        .from('volunteer_profiles')
        .select('id, event_id, zone_id, availability_status, profiles!inner(full_name, role)')
        .eq('profiles.role', 'volunteer')

      if (!active) return
      if (error) {
        setVolunteerLoadError(error.message)
        return
      }

      const volunteerRows = data || []
      const volunteerIds = volunteerRows.map((row) => row.id)
      let assignments = []

      if (volunteerIds.length > 0) {
        const { data: assignmentRows, error: assignmentError } = await client
          .from('assignments')
          .select('id, incident_id, volunteer_id, status')
          .in('volunteer_id', volunteerIds)
          .in('status', ['assigned', 'acknowledged'])

        if (!active) return
        if (assignmentError) {
          setVolunteerLoadError(assignmentError.message)
          return
        }
        assignments = assignmentRows || []
      }

      const assignmentsByVolunteer = new Map()
      assignments.forEach((assignment) => {
        const current = assignmentsByVolunteer.get(assignment.volunteer_id) || []
        current.push(assignment.incident_id)
        assignmentsByVolunteer.set(assignment.volunteer_id, current)
      })

      const zoneNames = new Map(liveZones.map((zone) => [zone.id, zone.name]))
      setVolunteerLoadError('')
      setRealVolunteers(volunteerRows.map((row) => {
        const assignedIncidentIds = assignmentsByVolunteer.get(row.id) || []
        const isBusy = row.availability_status === 'busy' || assignedIncidentIds.length > 0
        return {
          id: row.id,
          name: row.profiles?.full_name || 'Volunteer',
          email: '',
          team: 'Volunteer',
          zone: zoneNames.get(row.zone_id) || 'Unassigned zone',
          event_id: row.event_id,
          availability: isBusy ? 'BUSY' : 'NORMAL',
          assignedIncidentIds,
        }
      }))
    }

    loadVolunteers()
    return () => { active = false }
  }, [volunteerRefreshKey, liveZones])

  useEffect(() => {
    let active = true

    const loadLiveDashboardData = async () => {
      const client = getSupabaseClient()
      if (!client) {
        if (active) {
          setLiveIncidentError('Supabase is not configured.')
          setLiveIncidentLoading(false)
        }
        return
      }

      try {
       const [incidentResult, zoneResult, eventsData] = await Promise.all([
  client
    .from('incidents')
    .select('id, title, description, incident_type, priority, status, zone_id, location, latitude, longitude, created_at, updated_at'),
  client.from('zones').select('id, event_id, name, description, capacity'),
  listEvents().catch((err) => {
    if (active) setEventsError(err?.message || 'Unable to load events.')
    return []
  }),
])

        if (incidentResult.error) throw incidentResult.error
        if (zoneResult.error) throw zoneResult.error
        if (!active) return

        setLiveIncidents(incidentResult.data || [])
        setLiveZones(zoneResult.data || [])
        setLiveEvents(eventsData || [])
        const activeEv = (eventsData || []).find((e) => e.status === 'active') || eventsData?.[0]
        if (activeEv) {
          const [metricsRows, diversionRows] = await Promise.all([
            listLatestZoneMetrics(activeEv.id).catch(() => []),
            listCrowdDiversions(activeEv.id).catch(() => []),
          ])
          if (active) {
            setZoneMetrics(metricsRows)
            setCrowdDiversions(diversionRows)
          }
        }
        setLiveIncidentError('')
      } catch (error) {
        if (active) setLiveIncidentError(error.message || 'Unable to load live dashboard data.')
      } finally {
        if (active) setLiveIncidentLoading(false)
      }
    }

    loadLiveDashboardData()
    return () => { active = false }
  }, [])

  useEffect(() => {
    let active = true

    const loadRecentActivity = async () => {
      try {
        setActivityLoadError('')
        const data = await listRecentIncidentActivity(10)
        if (!active) return

        const formattedActivity = (data || []).map((item) => ({
          ...item,
          text: item.message || item.text || 'Incident updated',
          time: item.createdAt
            ? new Date(item.createdAt).toLocaleString()
            : item.time || '',
        }))

        setRecentActivity(formattedActivity)
      } catch (error) {
        console.error('Failed to load recent incident activity:', error)
        if (active) {
          setActivityLoadError(error.message || 'Unable to load recent activity.')
          setRecentActivity([])
        }
      }
    }

    loadRecentActivity()
    return () => { active = false }
  }, [])

  const handleAssignVolunteer = async (incidentId, volunteerId) => {
    const volunteer = realVolunteers.find((item) => item.id === volunteerId)
    if (!volunteer) throw new Error('Please select an available volunteer.')

    await assignVolunteerToIncident(incidentId, volunteerId)

    updateIncident(incidentId, {
      status: 'ASSIGNED',
      responder: volunteer.name,
      assignmentStatus: 'PENDING_ACKNOWLEDGEMENT',
    })
    setLiveIncidents((current) =>
      current.map((item) =>
        item.id === incidentId ? { ...item, status: 'assigned' } : item
      )
    )
    setVolunteerRefreshKey((current) => current + 1)
  }

  const handleUpdateIncident = (id, updates) => {
    updateIncident(id, updates)
  }

  const volunteerRoster = realVolunteers
  const availableVolunteers = useMemo(
    () => realVolunteers.filter((volunteer) => volunteer.availability === 'NORMAL'),
    [realVolunteers]
  )

  const analytics = useMemo(() => {
    const normalizedIncidents = liveIncidents.map((incident) => ({
      ...incident,
      status: String(incident.status || '').toUpperCase(),
      category: incident.incident_type || 'Other',
      zone: liveZones.find((zone) => zone.id === incident.zone_id)?.name || 'Unassigned',
    }))

    const total = normalizedIncidents.length
    const open = normalizedIncidents.filter((item) => item.status === 'OPEN').length
    const responding = normalizedIncidents.filter((item) =>
      ['ACKNOWLEDGED', 'RESPONDING'].includes(item.status)
    ).length
    const resolved = normalizedIncidents.filter((item) => item.status === 'RESOLVED').length

    const groupCounts = (key) => {
      const counts = new Map()
      normalizedIncidents.forEach((item) => {
        const label = item[key] || 'Other'
        counts.set(label, (counts.get(label) || 0) + 1)
      })
      return Array.from(counts, ([label, count]) => ({ label, count }))
        .sort((a, b) => b.count - a.count)
    }

    const totalVolunteers = realVolunteers.length
    const available = realVolunteers.filter((volunteer) => volunteer.availability === 'NORMAL').length
    const busy = realVolunteers.filter((volunteer) => volunteer.availability === 'BUSY').length
    const activeAssignments = realVolunteers.reduce(
      (count, volunteer) => count + (volunteer.assignedIncidentIds?.length || 0),
      0
    )

    return {
      total,
      open,
      responding,
      resolved,
      byCategory: groupCounts('category'),
      byZone: groupCounts('zone'),
      volunteers: { total: totalVolunteers, available, busy, activeAssignments },
    }
  }, [liveIncidents, liveZones, realVolunteers])

  // Operational insights are calculated from the same live Supabase data
  // used by the dashboard analytics above.
  const insights = useMemo(() => {
  const activeIncidents = liveIncidents.filter(
    (incident) =>
      String(incident.status || '').toLowerCase() !== 'resolved'
  )

  const zoneCounts = liveZones.map((zone) => ({
    label: zone.name,
    count: liveIncidents.filter(
      (incident) => incident.zone_id === zone.id
    ).length,
  }))

  const highestVolumeZone = [...zoneCounts]
    .sort((a, b) => b.count - a.count)[0]

  const pendingByZone = liveZones
    .map((zone) => ({
      label: zone.name,
      count: activeIncidents.filter(
        (incident) =>
          incident.zone_id === zone.id &&
          ['open', 'assigned', 'acknowledged', 'responding'].includes(
            String(incident.status || '').toLowerCase()
          )
      ).length,
    }))
    .filter((zone) => zone.count > 0)

  const escalatedCount = activeIncidents.filter((incident) =>
    ['high', 'critical'].includes(
      String(incident.priority || '').toLowerCase()
    )
  ).length

  const volunteerWorkloads = realVolunteers.map(
    (volunteer) => volunteer.assignedIncidentIds?.length || 0
  )

  const spread =
    volunteerWorkloads.length > 0
      ? Math.max(...volunteerWorkloads) -
        Math.min(...volunteerWorkloads)
      : 0

  let workloadStatus = 'No Volunteers'

  if (volunteerWorkloads.length === 1) {
    workloadStatus = 'Single Responder'
  } else if (volunteerWorkloads.length > 1) {
    workloadStatus = spread <= 1 ? 'Balanced' : 'Unbalanced'
  }

  const resolutionDurations = liveIncidents
    .filter((inc) => String(inc.status || '').toLowerCase() === 'resolved' && inc.created_at && inc.updated_at)
    .map((inc) => (Date.parse(inc.updated_at) - Date.parse(inc.created_at)) / 60000)
    .filter((mins) => Number.isFinite(mins) && mins >= 0)

  const avgResolutionMinutes = resolutionDurations.length > 0
    ? Math.round(resolutionDurations.reduce((a, b) => a + b, 0) / resolutionDurations.length)
    : null

  return {
    avgResolutionMinutes,

    highestVolumeZone:
      highestVolumeZone?.count > 0 ? highestVolumeZone : null,

    escalatedCount,

    workloadImbalance: {
      status: workloadStatus,
      spread,
    },

    pendingByZone,
  }
}, [liveIncidents, liveZones, realVolunteers])


  const kpis = useMemo(() => {
    const active = liveIncidents.filter(
      (incident) => String(incident.status || '').toLowerCase() !== 'resolved'
    )
    const highPriorityActive = active.filter((incident) =>
      ['critical', 'high'].includes(String(incident.priority || '').toLowerCase())
    ).length
    const openCount = analytics.open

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
        value: String(analytics.volunteers.available),
        context: `Out of ${analytics.volunteers.total} total`,
        status: 'NORMAL',
      },
      {
        id: 'monitored-zones',
        label: 'Monitored Zones',
        value: String(liveZones.length),
        context: 'Live registered zones',
        status: 'NORMAL',
      },
    ]
  }, [liveIncidents, liveZones, analytics])

  if (activeTab === 'map') {
    return (
      <div className="space-y-6 max-w-7xl mx-auto">
        <Suspense fallback={<LoadingState message="Loading event map..." className="min-h-[360px]" />}>
          <EventMapSection incidents={liveIncidents} zones={liveZones} />
        </Suspense>
      </div>
    )
  }

  if (activeTab === 'incidents') {
    return (
      <div className="space-y-6 max-w-7xl mx-auto">
        <IncidentManagementSection
          incidents={incidents}
          responders={availableVolunteers}
          onUpdateIncident={handleUpdateIncident}
          onAssignVolunteer={handleAssignVolunteer}
          volunteerLoadError={volunteerLoadError}
        />
      </div>
    )
  }

  if (activeTab === 'volunteers') {
    return (
      <div className="space-y-6 max-w-7xl mx-auto">
        <VolunteerManagementSection volunteers={volunteerRoster} />
      </div>
    )
  }

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-2 border-b border-slate-800/80">
        <div>
          <h2 className="text-2xl font-bold text-white tracking-tight">
            Operations Overview
          </h2>
          <p className="mt-1 text-sm text-slate-400">
            Live incident coordination and volunteer operations.
          </p>
        </div>
        <div className="shrink-0 px-3.5 py-2 rounded-lg bg-slate-900 border border-slate-800 text-left sm:text-right">
          <p className="text-xs font-medium text-slate-200">Live Operations</p>
          <p className="text-[11px] text-slate-400">Supabase connected data</p>
        </div>
      </div>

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
                  <p className="mt-2 text-2xl font-bold text-white">{kpi.value}</p>
                </div>
                <div className="w-9 h-9 rounded-lg bg-slate-800 flex items-center justify-center shrink-0">
                  <Icon className="w-4 h-4 text-teal-400" />
                </div>
              </div>
              <div className="mt-3 flex items-center justify-between gap-2">
                <span className="text-xs text-slate-400 truncate">{kpi.context}</span>
                <StatusBadge status={kpi.status} />
              </div>
            </Card>
          )
        })}
      </div>

      {liveIncidentError && (
        <p className="rounded-lg border border-amber-500/25 bg-amber-500/10 px-3 py-2 text-xs text-amber-300">
          Live dashboard data could not be loaded: {liveIncidentError}
        </p>
      )}
      {liveIncidentLoading && (
        <p className="text-xs text-slate-400">Loading live dashboard data...</p>
      )}

      <ZoneOverviewSection zones={liveZones} />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card
          header={
            <div>
              <h3 className="text-sm font-semibold text-white">Dashboard Analytics</h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Live breakdown of incidents reported in the system
              </p>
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
              <p className="text-xs text-slate-400 mt-0.5">
                Live volunteer availability and active assignments
              </p>
            </div>
          }
        >
          {volunteerLoadError && (
            <p className="mb-3 text-xs text-amber-300">{volunteerLoadError}</p>
          )}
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

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Suspense fallback={<LoadingState message="Loading event map..." className="lg:col-span-2 min-h-[360px]" />}>
          <EventMapSection incidents={liveIncidents} zones={liveZones} />
        </Suspense>

        <ResponderAndActivitySection
          responders={[
            { label: 'Available', count: analytics.volunteers.available, status: 'NORMAL' },
            { label: 'Busy', count: analytics.volunteers.busy, status: 'BUSY' },
          ]}
          activity={recentActivity}
        />
        {activityLoadError && (
          <p className="lg:col-span-3 rounded-lg border border-amber-500/25 bg-amber-500/10 px-3 py-2 text-xs text-amber-300">
            Recent activity could not be loaded: {activityLoadError}
          </p>
        )}
      </div>

      <IncidentManagementSection
        incidents={incidents}
        responders={availableVolunteers}
        onUpdateIncident={handleUpdateIncident}
        onAssignVolunteer={handleAssignVolunteer}
        volunteerLoadError={volunteerLoadError}
      />

      <RecentIncidentsSection />

      <OperationalInsightsSection insights={insights} />
      <VolunteerManagementSection volunteers={volunteerRoster} />

      <EventManagementSection
        events={liveEvents}
        loading={liveIncidentLoading}
        error={eventsError}
        onEventsChange={setLiveEvents}
      />

      <FacilityManagementSection
        events={liveEvents}
        zones={liveZones}
      />

      <CrowdDiversionSection
        events={liveEvents}
        zones={liveZones}
        metrics={zoneMetrics}
        diversions={crowdDiversions}
        onRefresh={async () => {
          const activeEv = liveEvents.find((e) => e.status === 'active') || liveEvents[0]
          if (!activeEv) return
          const [metricsRows, diversionRows] = await Promise.all([
            listLatestZoneMetrics(activeEv.id).catch(() => []),
            listCrowdDiversions(activeEv.id).catch(() => []),
          ])
          setZoneMetrics(metricsRows)
          setCrowdDiversions(diversionRows)
        }}
      />

      <CrowdAnalyticsSection
        activeEvent={liveEvents.find((e) => e.status === 'active') || liveEvents[0] || null}
        zones={liveZones}
        metrics={zoneMetrics}
      />

      <MissingPersonAdminSection volunteers={availableVolunteers} />

      <CameraIntelligenceSection
        onCreateIncident={addIncident}
        activeEvent={liveEvents.find((e) => e.status === 'active') || liveEvents[0] || null}
        zones={liveZones}
      />
    </div>
  )
}
