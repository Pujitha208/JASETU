import { useEffect, useRef } from 'react'
import { CheckCircle2, MapPin, UserRound } from 'lucide-react'
import Button from '../../components/ui/Button'
import StatusBadge from '../../components/ui/StatusBadge'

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

  const canAcknowledge = task.assignmentStatus === 'PENDING_ACKNOWLEDGEMENT' || task.assignmentStatus === 'AVAILABLE'
  // Only allow starting once the volunteer has acknowledged (assignmentStatus ACKNOWLEDGED).
  // This prevents skipping the acknowledgement step.
  const canStart = task.status === 'ASSIGNED' && task.assignmentStatus === 'ACKNOWLEDGED'
  const canComplete = task.status === 'RESPONDING'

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
              <p className={`mt-1 text-sm font-semibold ${PRIORITY_STYLES[task.priority]}`}>{task.priority}</p>
            </div>
            <div className="rounded-lg border border-slate-800 bg-slate-950/50 p-3">
              <p className="text-xs text-slate-500">Current status</p>
              <div className="mt-1"><StatusBadge status={task.status} /></div>
            </div>
          </div>

          <div className="space-y-2 text-sm">
            <div className="flex items-start gap-2 text-slate-300">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-teal-400" />
              <div>
                <p className="font-medium text-white">{task.locationName}</p>
                <p className="mt-0.5 text-xs text-slate-500">{task.zone}</p>
              </div>
            </div>
            <div className="flex items-start gap-2 text-slate-300">
              <UserRound className="mt-0.5 h-4 w-4 shrink-0 text-teal-400" />
              <div>
                <p className="text-xs text-slate-500">Assignment</p>
                <p className="mt-0.5 text-sm text-slate-200">
                  {task.responder ? 'Prototype volunteer assignment' : 'Available for prototype assignment'}
                </p>
              </div>
            </div>
          </div>

          <p className="rounded-lg border border-amber-500/20 bg-amber-500/10 px-3 py-2.5 text-xs leading-5 text-amber-200">
            These actions update local prototype state only. They are not saved and do not dispatch responders.
          </p>

          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            {hasUnsupportedStatus && (
              <p role="alert" className="mr-auto text-xs text-red-400">This incident has an unknown status and cannot be updated.</p>
            )}
            {canAcknowledge && (
              <Button type="button" variant="secondary" loading={isLoading} disabled={isLoading} onClick={onAcknowledge}>
                Acknowledge assignment
              </Button>
            )}
            {canStart && (
              <Button type="button" variant="primary" loading={isLoading} disabled={isLoading} onClick={onStart}>
                Start responding
              </Button>
            )}
            {canComplete && (
              <Button type="button" variant="primary" loading={isLoading} disabled={isLoading} onClick={onComplete}>
                Complete incident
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
