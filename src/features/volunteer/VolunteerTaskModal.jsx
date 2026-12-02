import { useEffect, useRef } from 'react'
import { CalendarClock, CheckCircle2, ClipboardList, MapPin, UserRound } from 'lucide-react'
import Button from '../../components/ui/Button'
import StatusBadge from '../../components/ui/StatusBadge'
import { SIMULATED_VOLUNTEER, formatAssignmentTime } from './mockVolunteerData'

const PRIORITY_STYLES = {
  Critical: 'text-red-400',
  High: 'text-orange-400',
  Medium: 'text-amber-400',
  Low: 'text-slate-400',
}

export default function VolunteerTaskModal({
  task,
  isOpen,
  isLoading,
  onClose,
  onAccept,
  onAcknowledge,
  onStart,
  onComplete,
  feedback,
}) {
  const closeButtonRef = useRef(null)
  const dialogRef = useRef(null)

  useEffect(() => {
    if (!isOpen) return

    const previousActive = document.activeElement
    closeButtonRef.current?.focus()

    const handleKeyDown = (event) => {
      if (event.key === 'Escape' && !isLoading) {
        onClose()
        return
      }

      if (event.key === 'Tab' && dialogRef.current) {
        const focusable = dialogRef.current.querySelectorAll(
          'button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
        );
        if (!focusable.length) return

        const first = focusable[0]
        const last = focusable[focusable.length - 1]
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault()
          last.focus()
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault()
          first.focus()
        }
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      if (previousActive instanceof HTMLElement) previousActive.focus()
    }
  }, [isOpen, isLoading, onClose])

  if (!isOpen || !task) return null

  const hasUnsupportedStatus = !['OPEN', 'ASSIGNED', 'RESPONDING', 'RESOLVED'].includes(task.status)
  const canAccept = task.status === 'ASSIGNED' && task.assignmentStatus === 'PENDING_ACKNOWLEDGEMENT'
  const canAcknowledge =
    task.status === 'ASSIGNED' &&
    task.assignmentStatus === 'ACKNOWLEDGED' &&
    !task.incidentAcknowledgedAt
  const canStart =
    task.status === 'ASSIGNED' &&
    task.assignmentStatus === 'ACKNOWLEDGED' &&
    Boolean(task.incidentAcknowledgedAt)
  const canComplete = task.status === 'RESPONDING' && task.assignmentStatus === 'ACKNOWLEDGED'

  return (
    <div
      className="fixed inset-0 z-[60] flex items-end justify-center bg-black/70 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !isLoading) onClose()
      }}
    >
      <section
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="volunteer-task-title"
        className="max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-t-2xl border border-slate-800 bg-slate-900 sm:rounded-2xl"
      >
        <div className="flex items-start justify-between gap-4 border-b border-slate-800 px-5 py-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-teal-400">Simulated assignment</p>
            <h2 id="volunteer-task-title" className="mt-1 text-lg font-semibold text-white">
              {task.id} — {task.type}
            </h2>
          </div>
          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            disabled={isLoading}
            className="rounded-lg p-2 text-slate-400 transition-colors hover:bg-slate-800 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-400 disabled:opacity-50"
            aria-label="Close incident details"
          >
            <span aria-hidden="true">✕</span>
          </button>
        </div>

        <div className="space-y-5 px-5 py-5">
          {feedback && (
            <div role="status" className="flex items-start gap-2 rounded-lg border border-emerald-500/25 bg-emerald-500/10 px-3 py-2.5 text-sm text-emerald-300">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{feedback}</span>
            </div>
          )}

          <p className="text-sm leading-6 text-slate-300">{task.description || 'No description provided.'}</p>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-lg border border-slate-800 bg-slate-950/50 p-3">
              <p className="text-xs text-slate-500">Priority</p>
              <p className={`mt-1 text-sm font-semibold ${PRIORITY_STYLES[task.priority] || 'text-slate-400'}`}>
                {task.priority || 'Unspecified'}
              </p>
            </div>
            <div className="rounded-lg border border-slate-800 bg-slate-950/50 p-3">
              <p className="text-xs text-slate-500">Current status</p>
              <div className="mt-1"><StatusBadge status={task.status} /></div>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="flex min-w-0 items-start gap-2 rounded-lg border border-slate-800 bg-slate-950/50 p-3 text-slate-300">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-teal-400" />
              <div className="min-w-0">
                <p className="font-medium text-white">{task.locationName || 'Location unavailable'}</p>
                <p className="mt-0.5 text-xs text-slate-500">{task.zone || 'Zone not specified'}</p>
              </div>
            </div>
            <div className="flex min-w-0 items-start gap-2 rounded-lg border border-slate-800 bg-slate-950/50 p-3 text-slate-300">
              <UserRound className="mt-0.5 h-4 w-4 shrink-0 text-teal-400" />
              <div>
                <p className="text-xs text-slate-500">Assignment</p>
                <p className="mt-0.5 text-sm text-slate-200">
                  {SIMULATED_VOLUNTEER.name} · {
                    task.assignmentStatus === 'PENDING_ACKNOWLEDGEMENT'
                      ? 'Awaiting acceptance'
                      : 'Accepted'
                  }
                </p>
              </div>
            </div>
            <div className="flex items-start gap-2 rounded-lg border border-slate-800 bg-slate-950/50 p-3 text-slate-300 sm:col-span-2">
              <CalendarClock className="mt-0.5 h-4 w-4 shrink-0 text-teal-400" />
              <div>
                <p className="text-xs text-slate-500">Assigned date and time</p>
                <p className="mt-0.5 text-sm text-slate-200">
                  {formatAssignmentTime(task.assignedAt, task.status)}
                </p>
              </div>
            </div>
          </div>
          <div className="rounded-lg border border-slate-800 bg-slate-950/50 p-3">
            <p className="text-xs text-slate-500">Incident acknowledgement</p>
            <p className="mt-1 text-sm text-slate-200">
              {task.incidentAcknowledgedAt ? 'Acknowledged in this prototype' : 'Not yet acknowledged'}
            </p>
          </div>

          <div className="rounded-lg border border-slate-800 bg-slate-950/50 p-3">
            <div className="flex items-center gap-2">
              <ClipboardList className="h-4 w-4 text-teal-400" />
              <p className="text-xs font-medium text-slate-300">Instructions / notes</p>
            </div>
            <p className="mt-2 text-sm leading-6 text-slate-300">
              {task.instructions || 'Follow on-site guidance and report any relevant updates.'}
            </p>
          </div>

          <p className="rounded-lg border border-amber-500/20 bg-amber-500/10 px-3 py-2.5 text-xs leading-5 text-amber-200">
            These actions update simulated incident state stored in this browser only. They do not dispatch responders or send notifications.
          </p>

          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            {hasUnsupportedStatus && (
              <p role="alert" className="mr-auto text-xs text-red-400">This incident has an unknown status and cannot be updated.</p>
            )}
            {canAccept && (
              <Button type="button" variant="primary" loading={isLoading} disabled={isLoading} onClick={onAccept}>
                Accept assignment
              </Button>
            )}
            {canAcknowledge && (
              <Button type="button" variant="secondary" loading={isLoading} disabled={isLoading} onClick={onAcknowledge}>
                Acknowledge incident
              </Button>
            )}
            {canStart && (
              <Button type="button" variant="primary" loading={isLoading} disabled={isLoading} onClick={onStart}>
                Update status: responding
              </Button>
            )}
            {canComplete && (
              <Button type="button" variant="primary" loading={isLoading} disabled={isLoading} onClick={onComplete}>
                Mark task completed
              </Button>
            )}
            {task.status === 'RESOLVED' && (
              <Button type="button" variant="secondary" onClick={onClose}>
                Done
              </Button>
            )}
          </div>
        </div>
      </section>
    </div>
  )
}
