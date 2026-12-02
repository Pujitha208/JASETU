import { useMemo, useRef, useState } from 'react'
import {
  AlertTriangle,
  CalendarClock,
  ClipboardCheck,
  MapPin,
} from 'lucide-react'
import Card from '../components/ui/Card'
import EmptyState from '../components/ui/EmptyState'
import StatusBadge from '../components/ui/StatusBadge'
import VolunteerTaskModal from '../features/volunteer/VolunteerTaskModal'
import {
  SIMULATED_ASSIGNMENT_DETAILS,
  SIMULATED_VOLUNTEER,
  formatAssignmentTime,
} from '../features/volunteer/mockVolunteerData'
import useIncidents from '../hooks/useIncidents'
import { isValidIncidentTransition } from '../lib/incidentLifecycle'
import { updatePrototypeVolunteerTask } from '../services/prototypeVolunteerService'

const PRIORITY_STYLES = {
  Critical: 'text-red-400',
  High: 'text-orange-400',
  Medium: 'text-amber-400',
  Low: 'text-slate-400',
}

export default function VolunteerPage() {
  const { incidents, updateIncident } = useIncidents()
  const tasks = useMemo(
    () =>
      incidents
        .filter((incident) => incident.status === 'ASSIGNED' || incident.status === 'RESPONDING')
        .map((incident) => ({
          ...incident,
          assignmentStatus: incident.assignmentStatus ||
            (incident.status === 'ASSIGNED' ? 'PENDING_ACKNOWLEDGEMENT' : 'ACKNOWLEDGED'),
          assignedAt:
            incident.assignedAt ||
            SIMULATED_ASSIGNMENT_DETAILS[incident.id]?.assignedAt ||
            null,
          incidentAcknowledgedAt:
            incident.incidentAcknowledgedAt ||
            (incident.status === 'RESPONDING'
              ? incident.assignedAt || SIMULATED_ASSIGNMENT_DETAILS[incident.id]?.assignedAt || 'acknowledged'
              : null),
          instructions:
            SIMULATED_ASSIGNMENT_DETAILS[incident.id]?.instructions ||
            'Follow on-site guidance and report any relevant updates.',
        })),
    [incidents]
  )
  const [selectedId, setSelectedId] = useState(null)
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [isLoading, setIsLoading] = useState(false)
  const [feedback, setFeedback] = useState('')
  const [queueNotice, setQueueNotice] = useState('')
  const updateLockRef = useRef(false)

  const filteredTasks = useMemo(() => {
    if (statusFilter === 'PENDING') return tasks.filter((task) => task.status === 'ASSIGNED')
    if (statusFilter === 'RESPONDING') return tasks.filter((task) => task.status === 'RESPONDING')
    return tasks
  }, [tasks, statusFilter])

  const selectedTask = useMemo(
    () => tasks.find((task) => task.id === selectedId) || null,
    [tasks, selectedId]
  )

  const counts = useMemo(() => ({
    assigned: tasks.filter((task) => task.status === 'ASSIGNED' || task.status === 'RESPONDING').length,
    pending: tasks.filter((task) => task.status === 'ASSIGNED').length,
    completed: incidents.filter((incident) => incident.status === 'RESOLVED').length,
    responding: tasks.some((task) => task.status === 'RESPONDING'),
  }), [incidents, tasks])

  const closeModal = () => {
    if (isLoading) return
    setSelectedId(null)
    setFeedback('')
  }

  const applyUpdate = async ({
    nextStatus,
    assignmentStatus,
    successMessage,
    expectedStatus,
    expectedAssignmentStatus,
    expectedIncidentAcknowledged,
    updates = {},
  }) => {
    if (!selectedTask || isLoading || updateLockRef.current) return
    if (
      selectedTask.status !== expectedStatus ||
      selectedTask.assignmentStatus !== expectedAssignmentStatus ||
      Boolean(selectedTask.incidentAcknowledgedAt) !== expectedIncidentAcknowledged ||
      !isValidIncidentTransition(selectedTask.status, nextStatus, 'volunteer')
    ) {
      setFeedback('This prototype action is not available for the current incident status.')
      return
    }

    updateLockRef.current = true
    setIsLoading(true)
    setFeedback('')

    try {
      await updatePrototypeVolunteerTask(selectedTask.id, nextStatus)
      updateIncident(selectedTask.id, {
        status: nextStatus,
        assignmentStatus,
        ...updates,
      })
      if (nextStatus === 'RESOLVED') {
        setSelectedId(null)
        setFeedback('')
        setQueueNotice(`${selectedTask.id}: ${successMessage} Local prototype state updated only.`)
      } else {
        setFeedback(`${successMessage} Local prototype state updated only.`)
      }
    } catch {
      setFeedback('The prototype update could not be completed. Please try again.')
    } finally {
      updateLockRef.current = false
      setIsLoading(false)
    }
  }

  const handleAccept = () => {
    applyUpdate({
      nextStatus: 'ASSIGNED',
      assignmentStatus: 'ACKNOWLEDGED',
      expectedStatus: 'ASSIGNED',
      expectedAssignmentStatus: 'PENDING_ACKNOWLEDGEMENT',
      expectedIncidentAcknowledged: false,
      updates: { acceptedAt: new Date().toISOString() },
      successMessage: 'Mock assignment accepted.',
    })
  }

  const handleAcknowledge = () => {
    applyUpdate({
      nextStatus: 'ASSIGNED',
      assignmentStatus: 'ACKNOWLEDGED',
      expectedStatus: 'ASSIGNED',
      expectedAssignmentStatus: 'ACKNOWLEDGED',
      expectedIncidentAcknowledged: false,
      updates: { incidentAcknowledgedAt: new Date().toISOString() },
      successMessage: 'Incident acknowledged.',
    })
  }

  const handleStart = () => {
    applyUpdate({
      nextStatus: 'RESPONDING',
      assignmentStatus: 'ACKNOWLEDGED',
      expectedStatus: 'ASSIGNED',
      expectedAssignmentStatus: 'ACKNOWLEDGED',
      expectedIncidentAcknowledged: true,
      successMessage: 'Incident marked as responding.',
    })
  }

  const handleComplete = () => {
    applyUpdate({
      nextStatus: 'RESOLVED',
      assignmentStatus: 'COMPLETED',
      expectedStatus: 'RESPONDING',
      expectedAssignmentStatus: 'ACKNOWLEDGED',
      expectedIncidentAcknowledged: true,
      successMessage: 'Mock task marked completed.',
    })
  }

  const availabilityStatus = counts.responding ? 'BUSY' : 'NORMAL'

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
      <div className="border-b border-slate-800 pb-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
                Welcome, {SIMULATED_VOLUNTEER.name}
              </h1>
              <span className="inline-flex rounded-full border border-amber-500/30 bg-amber-500/15 px-2.5 py-0.5 text-xs font-medium text-amber-300">
                Prototype
              </span>
            </div>
            <p className="mt-1 text-sm text-slate-400">
              {SIMULATED_VOLUNTEER.team} · Your volunteer overview
            </p>
          </div>
          <div className="flex items-start gap-2 rounded-lg border border-amber-500/20 bg-amber-500/10 px-3 py-2 text-xs leading-5 text-amber-200 sm:max-w-sm">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Mock incidents and actions only. Changes stay in this browser and do not dispatch responders or send notifications.</span>
          </div>
        </div>
      </div>

      <section aria-label="Volunteer overview">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-slate-200">Volunteer overview</h2>
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <span>Current availability</span>
            <StatusBadge status={availabilityStatus} />
          </div>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <Card>
            <p className="text-xs font-medium uppercase tracking-wider text-slate-400">Assigned incidents</p>
            <p className="mt-2 text-2xl font-bold text-white">{counts.assigned}</p>
            <p className="mt-1 text-xs text-slate-500">Active mock assignments</p>
          </Card>
          <Card>
            <p className="text-xs font-medium uppercase tracking-wider text-slate-400">Pending tasks</p>
            <p className="mt-2 text-2xl font-bold text-white">{counts.pending}</p>
            <p className="mt-1 text-xs text-slate-500">Assigned, not yet responding</p>
          </Card>
          <Card>
            <p className="text-xs font-medium uppercase tracking-wider text-slate-400">Completed tasks</p>
            <p className="mt-2 text-2xl font-bold text-white">{counts.completed}</p>
            <p className="mt-1 text-xs text-slate-500">Completed in this prototype</p>
          </Card>
          <Card>
            <p className="text-xs font-medium uppercase tracking-wider text-slate-400">Volunteer status</p>
            <div className="mt-2"><StatusBadge status={availabilityStatus} /></div>
            <p className="mt-1 text-xs text-slate-500">
              {counts.responding ? 'Responding to a mock incident' : 'Available in this simulation'}
            </p>
          </Card>
        </div>
      </section>

      <Card
        header={
          <div className="flex w-full flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-sm font-semibold text-white">Assigned incidents</h2>
              <p className="mt-0.5 text-xs text-slate-400">
                Active mock assignments and responding tasks requiring volunteer action
              </p>
            </div>
            <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter assigned incidents">
              {[
                { id: 'ALL', label: `All (${tasks.length})` },
                { id: 'PENDING', label: `Pending (${counts.pending})` },
                { id: 'RESPONDING', label: `Responding (${tasks.filter((t) => t.status === 'RESPONDING').length})` },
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
          <div
            role="status"
            className="mx-4 mt-4 flex items-center justify-between gap-3 rounded-lg border border-emerald-500/25 bg-emerald-500/10 px-3 py-2.5 text-xs text-emerald-300 sm:mx-5"
          >
            <span>{queueNotice}</span>
            <button
              type="button"
              onClick={() => setQueueNotice('')}
              className="shrink-0 rounded px-1.5 py-0.5 text-emerald-200 hover:bg-emerald-500/20"
              aria-label="Dismiss status message"
            >
              Dismiss
            </button>
          </div>
        )}
        {filteredTasks.length === 0 ? (
          <EmptyState
            icon={ClipboardCheck}
            title="No assigned tasks"
            description="There are no active simulated assignments matching the current filter."
            className="m-5"
          />
        ) : (
          <div className="divide-y divide-slate-800">
            {filteredTasks.map((task) => (
              <button
                key={task.id}
                type="button"
                onClick={() => {
                  setSelectedId(task.id)
                  setFeedback('')
                }}
                className="w-full px-4 py-4 text-left transition-colors hover:bg-slate-800/40 focus:outline-none focus-visible:bg-slate-800/60 sm:px-5"
                aria-label={`View details for mock incident ${task.id}, ${task.type}`}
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
                        <span className="truncate">
                          {task.zone
                            ? `${task.zone} · ${task.locationName || 'Location unavailable'}`
                            : task.locationName || 'Location unavailable'}
                        </span>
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

      <VolunteerTaskModal
        task={selectedTask}
        isOpen={Boolean(selectedTask)}
        isLoading={isLoading}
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
