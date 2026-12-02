import { useMemo, useRef, useState } from 'react'
import { AlertTriangle, ClipboardCheck, MapPin, UserRound } from 'lucide-react'
import Card from '../components/ui/Card'
import EmptyState from '../components/ui/EmptyState'
import StatusBadge from '../components/ui/StatusBadge'
import VolunteerTaskModal from '../features/volunteer/VolunteerTaskModal'
import { SIMULATED_VOLUNTEER } from '../features/volunteer/mockVolunteerData'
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
  // Derive assignment status for each incident, then filter to only tasks that
  // require volunteer action: ASSIGNED (pending acknowledgement or acknowledged)
  // and RESPONDING. OPEN incidents have no assignment and must not appear here.
  const tasks = incidents
    .map((incident) => ({
      ...incident,
      assignmentStatus:
        incident.assignmentStatus ||
        (incident.status === 'ASSIGNED'
          ? 'PENDING_ACKNOWLEDGEMENT'
          : incident.status === 'RESPONDING'
            ? 'ACKNOWLEDGED'
            : incident.status === 'OPEN'
              ? 'AVAILABLE'
              : 'COMPLETED'),
    }))
    .filter((task) => task.status === 'ASSIGNED' || task.status === 'RESPONDING')
  const [selectedId, setSelectedId] = useState(null)
  const [isLoading, setIsLoading] = useState(false)
  const [feedback, setFeedback] = useState('')
  const updateLockRef = useRef(false)

  const selectedTask = useMemo(
    () => tasks.find((task) => task.id === selectedId) || null,
    [tasks, selectedId]
  )

  const counts = useMemo(() => ({
    active: tasks.length,
    acknowledging: tasks.filter((task) => task.assignmentStatus === 'PENDING_ACKNOWLEDGEMENT').length,
    responding: tasks.filter((task) => task.status === 'RESPONDING').length,
  }), [tasks])

  const closeModal = () => {
    if (isLoading) return
    setSelectedId(null)
    setFeedback('')
  }

  const applyUpdate = async (nextStatus, assignmentStatus, successMessage) => {
    if (!selectedTask || isLoading || updateLockRef.current) return
    if (!isValidIncidentTransition(selectedTask.status, nextStatus, 'volunteer')) {
      setFeedback('This prototype status transition is not allowed.')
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
      })
      setFeedback(`${successMessage} Local prototype state updated only.`)
    } catch {
      setFeedback('The prototype update could not be completed. Please try again.')
    } finally {
      updateLockRef.current = false
      setIsLoading(false)
    }
  }

  const handleAcknowledge = () => {
    applyUpdate('ASSIGNED', 'ACKNOWLEDGED', 'Assignment acknowledged.')
  }

  const handleStart = () => {
    applyUpdate('RESPONDING', 'ACKNOWLEDGED', 'Incident marked as responding.')
  }

  const handleComplete = () => {
    applyUpdate('RESOLVED', 'COMPLETED', 'Incident marked as resolved.')
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
      <div className="mb-6 border-b border-slate-800 pb-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">Volunteer Operations</h1>
              <span className="inline-flex rounded-full border border-amber-500/30 bg-amber-500/15 px-2.5 py-0.5 text-xs font-medium text-amber-300">
                Prototype
              </span>
            </div>
            <p className="mt-1 text-sm text-slate-400">
              {SIMULATED_VOLUNTEER.team} • {SIMULATED_VOLUNTEER.name}
            </p>
          </div>
          <div className="flex items-start gap-2 rounded-lg border border-amber-500/20 bg-amber-500/10 px-3 py-2 text-xs leading-5 text-amber-200">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>Simulated assignments and status changes only. Authentication and backend authorization are pending.</span>
          </div>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <p className="text-xs font-medium uppercase tracking-wider text-slate-400">Active tasks</p>
          <p className="mt-2 text-2xl font-bold text-white">{counts.active}</p>
        </Card>
        <Card>
          <p className="text-xs font-medium uppercase tracking-wider text-slate-400">Awaiting acknowledgement</p>
          <p className="mt-2 text-2xl font-bold text-white">{counts.acknowledging}</p>
        </Card>
        <Card>
          <p className="text-xs font-medium uppercase tracking-wider text-slate-400">Responding</p>
          <p className="mt-2 text-2xl font-bold text-white">{counts.responding}</p>
        </Card>
      </div>

      <Card
        className="mt-6"
        header={
          <div>
            <h2 className="text-sm font-semibold text-white">Assigned incidents</h2>
            <p className="mt-0.5 text-xs text-slate-400">Simulated local task list</p>
          </div>
        }
        bodyClassName="p-0"
      >
        {tasks.length === 0 ? (
          <EmptyState
            icon={ClipboardCheck}
            title="No assigned tasks"
            description="There are no active simulated assignments at this time."
            className="m-5"
          />
        ) : (
          <div className="divide-y divide-slate-800">
            {tasks.map((task) => (
              <button
                key={task.id}
                type="button"
                onClick={() => {
                  setSelectedId(task.id)
                  setFeedback('')
                }}
                className="w-full px-4 py-4 text-left transition-colors hover:bg-slate-800/40 focus:outline-none focus-visible:bg-slate-800/60 sm:px-5"
                aria-label={`Open simulated incident ${task.id}, ${task.type}`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs text-slate-500">{task.id}</span>
                      <span className={`text-xs font-semibold ${PRIORITY_STYLES[task.priority]}`}>{task.priority}</span>
                    </div>
                    <h3 className="mt-1.5 text-sm font-semibold text-slate-100">{task.type}</h3>
                    <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-400">
                      <span className="flex items-center gap-1.5"><MapPin className="h-3.5 w-3.5" />{task.locationName}</span>
                      <span className="flex items-center gap-1.5"><UserRound className="h-3.5 w-3.5" />{task.assignmentStatus === 'PENDING_ACKNOWLEDGEMENT' ? 'Awaiting acknowledgement' : task.status === 'RESPONDING' ? 'Responding' : 'Acknowledged'}</span>
                    </div>
                  </div>
                  <StatusBadge status={task.status} />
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
        onAcknowledge={handleAcknowledge}
        onStart={handleStart}
        onComplete={handleComplete}
        feedback={feedback}
      />
    </div>
  )
}
