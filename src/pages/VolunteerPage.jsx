import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  AlertTriangle,
  CalendarClock,
  ClipboardCheck,
  MapPin,
  RefreshCw,
} from 'lucide-react'
import Card from '../components/ui/Card'
import EmptyState from '../components/ui/EmptyState'
import StatusBadge from '../components/ui/StatusBadge'
import VolunteerTaskModal from '../features/volunteer/VolunteerTaskModal'
import VolunteerMissingPersonSection from '../features/volunteer/VolunteerMissingPersonSection'
import { formatAssignmentTime } from '../features/volunteer/mockVolunteerData'
import { getSupabaseClient } from '../lib/supabase'
import {
  acknowledgeVolunteerAssignment,
  updateVolunteerResponse,
} from '../services/assignmentRepository'

const PRIORITY_STYLES = {
  Critical: 'text-red-400',
  High: 'text-orange-400',
  Medium: 'text-amber-400',
  Low: 'text-slate-400',
}

const toUiIncidentStatus = (value) => {
  const status = String(value || '').toLowerCase()
  if (status === 'responding') return 'RESPONDING'
  if (status === 'resolved') return 'RESOLVED'
  if (status === 'assigned' || status === 'acknowledged') return 'ASSIGNED'
  return 'OPEN'
}

const toAssignmentStatus = (row) => {
  const status = String(row.status || '').toLowerCase()
  // The database constraint allows 'resolved' (not 'completed').
  // Accept 'completed' too for compatibility with older records.
  if (status === 'resolved' || status === 'completed') return 'COMPLETED'
  if (status === 'acknowledged' || row.acknowledged_at) return 'ACKNOWLEDGED'
  return 'PENDING_ACKNOWLEDGEMENT'
}

const toTask = (row) => {
  const incident = row.incidents
  if (!incident) return null

  const status = toUiIncidentStatus(incident.status)
  return {
    id: incident.id,
    assignmentId: row.id,
    type: incident.incident_type || incident.title || 'General assistance',
    title: incident.title || incident.incident_type || 'Incident',
    category: incident.incident_type || 'General assistance',
    description: incident.description || '',
    zone: incident.zone_name || 'Unassigned',
    location: incident.location || '',
    locationName: incident.location || '',
    coordinates:
      incident.latitude != null && incident.longitude != null
        ? [Number(incident.longitude), Number(incident.latitude)]
        : null,
    priority:
      ({ critical: 'Critical', high: 'High', medium: 'Medium', low: 'Low' })[
        String(incident.priority || 'medium').toLowerCase()
      ] || 'Medium',
    status,
    assignmentStatus: toAssignmentStatus(row),
    assignedAt: row.assigned_at || incident.created_at || null,
    acceptedAt: row.acknowledged_at || null,
    incidentAcknowledgedAt:
      ['acknowledged', 'responding'].includes(String(incident.status || '').toLowerCase())
        ? incident.updated_at || row.acknowledged_at || null
        : null,
    instructions: 'Follow on-site safety guidance. Contact the event coordinator if additional support is required.',
    time: incident.created_at ? new Date(incident.created_at).toLocaleString() : '',
    createdAt: incident.created_at || null,
    updatedAt: incident.updated_at || null,
    responder: 'You',
    assignmentDbStatus: row.status,
  }
}

export default function VolunteerPage() {
  const client = getSupabaseClient()
  const [volunteerName, setVolunteerName] = useState('Volunteer')
  const [tasks, setTasks] = useState([])
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [isLoading, setIsLoading] = useState(true)
  const [actionLoading, setActionLoading] = useState(false)
  const [feedback, setFeedback] = useState('')
  const [loadError, setLoadError] = useState('')
  const [queueNotice, setQueueNotice] = useState('')
  const updateLockRef = useRef(false)

  const loadTasks = useCallback(async () => {
    if (!client) {
      setLoadError('Supabase is not configured. Check the VITE_SUPABASE_URL and publishable key in .env.')
      setIsLoading(false)
      return
    }

    setIsLoading(true)
    setLoadError('')

    try {
      const { data: authData, error: authError } = await client.auth.getUser()
      if (authError) throw authError
      const user = authData?.user
      if (!user) throw new Error('Please sign in with the volunteer account.')

      const { data: profile, error: profileError } = await client
        .from('profiles')
        .select('full_name, role')
        .eq('id', user.id)
        .maybeSingle()

      if (profileError) throw profileError
      if (profile?.role && profile.role !== 'volunteer') {
        throw new Error('This account is not registered with the volunteer role. Sign in using the volunteer account.')
      }

      setVolunteerName(profile?.full_name || user.email || 'Volunteer')

      // Fetch assignments first, then incidents separately. This avoids relying on
      // PostgREST relationship embedding (which can fail when FK metadata differs).
      const { data: assignmentRows, error: assignmentError } = await client
        .from('assignments')
        .select('id, incident_id, volunteer_id, status, assigned_at, acknowledged_at')
        .eq('volunteer_id', user.id)
        .order('assigned_at', { ascending: false })

      if (assignmentError) throw assignmentError

      const incidentIds = [...new Set((assignmentRows || []).map((row) => row.incident_id).filter(Boolean))]
      if (incidentIds.length === 0) {
        setTasks([])
        return
      }

      const [{ data: incidentRows, error: incidentError }, { data: zoneRows }] = await Promise.all([
        client
          .from('incidents')
          .select('id, title, description, incident_type, priority, status, zone_id, location, latitude, longitude, created_at, updated_at')
          .in('id', incidentIds),
        client.from('zones').select('id, name'),
      ])

      if (incidentError) throw incidentError

      const zoneNames = new Map((zoneRows || []).map((z) => [z.id, z.name]))
      const incidentById = new Map(
        (incidentRows || []).map((incident) => [
          incident.id,
          { ...incident, zone_name: zoneNames.get(incident.zone_id) || null },
        ])
      )
      const missingIncidentCount = incidentIds.filter((id) => !incidentById.has(id)).length
      if (missingIncidentCount > 0) {
        console.warn(`${missingIncidentCount} assigned incident(s) were hidden or missing for volunteer ${user.id}.`)
      }
      const mapped = (assignmentRows || [])
        .map((row) => toTask({ ...row, incidents: incidentById.get(row.incident_id) }))
        .filter(
          (task) =>
            task &&
            task.status !== 'RESOLVED' &&
            task.assignmentStatus !== 'COMPLETED'
        )

      setTasks(mapped)
    } catch (error) {
      console.error('Failed to load volunteer assignments:', error)
      setLoadError(error?.message || 'Could not load assigned incidents.')
      setTasks([])
    } finally {
      setIsLoading(false)
    }
  }, [client])

  useEffect(() => {
    loadTasks()
  }, [loadTasks])

  useEffect(() => {
    if (!client) return

    let active = true
    let channel = null

    const subscribeToVolunteerUpdates = async () => {
      const { data: authData } = await client.auth.getUser()
      const userId = authData?.user?.id
      if (!active || !userId) return

      channel = client
        .channel(`jasetu-volunteer-${userId}`)
        .on(
          'postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: 'assignments',
            filter: `volunteer_id=eq.${userId}`,
          },
          () => {
            if (active) loadTasks()
          }
        )
        .on(
          'postgres_changes',
          {
            event: 'UPDATE',
            schema: 'public',
            table: 'incidents',
          },
          () => {
            if (active) loadTasks()
          }
        )
        .subscribe((status) => {
          if (status === 'CHANNEL_ERROR') {
            console.warn('Supabase Realtime volunteer channel error')
          }
        })
    }

    subscribeToVolunteerUpdates()

    return () => {
      active = false
      if (channel) {
        client.removeChannel(channel)
      }
    }
  }, [client, loadTasks])

  const filteredTasks = useMemo(() => {
    if (statusFilter === 'PENDING') {
      return tasks.filter((task) => task.assignmentStatus === 'PENDING_ACKNOWLEDGEMENT')
    }
    if (statusFilter === 'RESPONDING') {
      return tasks.filter((task) => task.status === 'RESPONDING')
    }
    return tasks
  }, [tasks, statusFilter])

  const [selectedId, setSelectedId] = useState(null)
  const selectedTask = useMemo(
    () => tasks.find((task) => task.id === selectedId) || null,
    [tasks, selectedId]
  )

  const counts = useMemo(() => ({
    assigned: tasks.length,
    pending: tasks.filter((task) => task.assignmentStatus === 'PENDING_ACKNOWLEDGEMENT').length,
    responding: tasks.filter((task) => task.status === 'RESPONDING').length,
  }), [tasks])

  const closeModal = () => {
    if (actionLoading) return
    setSelectedId(null)
    setFeedback('')
  }

  const runAction = async (action) => {
    if (!selectedTask || actionLoading || updateLockRef.current) return

    updateLockRef.current = true
    setActionLoading(true)
    setFeedback('')
    setQueueNotice('')

    try {
      if (action === 'accept' || action === 'acknowledge') {
        await acknowledgeVolunteerAssignment(selectedTask.assignmentId)
        setFeedback('Assignment acknowledged successfully.')
      } else if (action === 'start') {
        await updateVolunteerResponse(selectedTask.assignmentId, 'responding')
        setFeedback('Incident status updated to Responding.')
      } else if (action === 'complete') {
        await updateVolunteerResponse(selectedTask.assignmentId, 'resolved')
        setSelectedId(null)
        setQueueNotice(`${selectedTask.id}: incident marked resolved and assignment completed.`)
      }

      await loadTasks()
    } catch (error) {
      console.error('Volunteer action failed:', error)
      setFeedback(error?.message || 'The update could not be saved. Check the volunteer assignment permissions.')
      await loadTasks()
    } finally {
      updateLockRef.current = false
      setActionLoading(false)
    }
  }

  const handleAccept = () => runAction('accept')
  const handleAcknowledge = () => runAction('acknowledge')
  const handleStart = () => runAction('start')
  const handleComplete = () => runAction('complete')

  const availabilityStatus = counts.assigned > 0 ? 'BUSY' : 'NORMAL'

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
      <div className="border-b border-slate-800 pb-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
                Welcome, {volunteerName}
              </h1>
              <span className="inline-flex rounded-full border border-teal-500/30 bg-teal-500/15 px-2.5 py-0.5 text-xs font-medium text-teal-300">
                Volunteer
              </span>
            </div>
            <p className="mt-1 text-sm text-slate-400">Your assigned incident overview</p>
          </div>
          <button
            type="button"
            onClick={loadTasks}
            disabled={isLoading}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs font-medium text-slate-200 hover:bg-slate-800 disabled:opacity-50"
          >
            <RefreshCw className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
            Refresh assignments
          </button>
        </div>
      </div>

      {loadError && (
        <div role="alert" className="rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">
          <div className="flex items-start gap-2">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            <div>
              <p className="font-semibold">Unable to load volunteer assignments</p>
              <p className="mt-1">{loadError}</p>
            </div>
          </div>
        </div>
      )}

      <section aria-label="Volunteer overview">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-slate-200">Volunteer overview</h2>
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <span>Current availability</span>
            <StatusBadge status={availabilityStatus} />
          </div>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          <Card>
            <p className="text-xs font-medium uppercase tracking-wider text-slate-400">Assigned incidents</p>
            <p className="mt-2 text-2xl font-bold text-white">{counts.assigned}</p>
            <p className="mt-1 text-xs text-slate-500">Assignments linked to your account</p>
          </Card>
          <Card>
            <p className="text-xs font-medium uppercase tracking-wider text-slate-400">Pending tasks</p>
            <p className="mt-2 text-2xl font-bold text-white">{counts.pending}</p>
            <p className="mt-1 text-xs text-slate-500">Waiting for your acceptance</p>
          </Card>
          <Card>
            <p className="text-xs font-medium uppercase tracking-wider text-slate-400">Responding</p>
            <p className="mt-2 text-2xl font-bold text-white">{counts.responding}</p>
            <p className="mt-1 text-xs text-slate-500">Incidents currently in progress</p>
          </Card>
        </div>
      </section>

      <Card
        header={
          <div className="flex w-full flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-sm font-semibold text-white">Assigned incidents</h2>
              <p className="mt-0.5 text-xs text-slate-400">Live assignments saved in Supabase for your signed-in volunteer account</p>
            </div>
            <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter assigned incidents">
              {[
                { id: 'ALL', label: `All (${tasks.length})` },
                { id: 'PENDING', label: `Pending (${counts.pending})` },
                { id: 'RESPONDING', label: `Responding (${counts.responding})` },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setStatusFilter(tab.id)}
                  aria-pressed={statusFilter === tab.id}
                  className={`rounded-lg px-2.5 py-1 text-xs font-medium transition-colors ${
                    statusFilter === tab.id
                      ? 'bg-teal-500 text-slate-950'
                      : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>
        }
        bodyClassName="p-0"
      >
        {queueNotice && (
          <div role="status" className="mx-4 mt-4 rounded-lg border border-emerald-500/25 bg-emerald-500/10 px-3 py-2.5 text-xs text-emerald-300 sm:mx-5">
            {queueNotice}
          </div>
        )}

        {isLoading ? (
          <div className="p-6 text-sm text-slate-400">Loading assigned incidents…</div>
        ) : filteredTasks.length === 0 ? (
          <EmptyState
            icon={ClipboardCheck}
            title="No assigned tasks"
            description={loadError ? 'Resolve the loading error above and refresh assignments.' : 'No active incidents are currently assigned to this volunteer account.'}
            className="m-5"
          />
        ) : (
          <div className="divide-y divide-slate-800">
            {filteredTasks.map((task) => (
              <button
                key={task.assignmentId}
                type="button"
                onClick={() => {
                  setSelectedId(task.id)
                  setFeedback('')
                }}
                className="w-full px-4 py-4 text-left transition-colors hover:bg-slate-800/40 focus:outline-none focus-visible:bg-slate-800/60 sm:px-5"
                aria-label={`View assigned incident ${task.id}, ${task.type}`}
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs text-slate-500">{task.id}</span>
                      <span className={`text-xs font-semibold ${PRIORITY_STYLES[task.priority] || 'text-slate-400'}`}>
                        {task.priority}
                      </span>
                    </div>
                    <h3 className="mt-1.5 text-sm font-semibold text-slate-100">{task.type}</h3>
                    <div className="mt-2 grid gap-x-4 gap-y-1 text-xs text-slate-400 sm:grid-cols-2">
                      <span className="flex min-w-0 items-center gap-1.5">
                        <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span className="truncate">{task.zone} · {task.locationName || 'Location unavailable'}</span>
                      </span>
                      <span className="flex items-center gap-1.5">
                        <CalendarClock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span>Assigned: {formatAssignmentTime(task.assignedAt, task.status)}</span>
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center justify-between gap-3 sm:justify-end">
                    <StatusBadge status={task.status} />
                    <span className="text-xs font-medium text-teal-300">View details</span>
                  </div>
                </div>
              </button>
            ))}
          </div>
        )}
      </Card>

      <VolunteerMissingPersonSection volunteerId={user?.id} />

      <VolunteerTaskModal
        task={selectedTask ? { ...selectedTask, volunteerName } : null}
        isOpen={Boolean(selectedTask)}
        isLoading={actionLoading}
        onClose={closeModal}
        onAccept={handleAccept}
        onAcknowledge={handleAcknowledge}
        onStart={handleStart}
        onComplete={handleComplete}
        feedback={feedback}
      />
    </div>
  )
}