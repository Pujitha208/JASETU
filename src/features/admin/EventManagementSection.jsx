import { useState } from 'react'
import { Calendar, Edit2, Plus } from 'lucide-react'
import Button from '../../components/ui/Button'
import Card from '../../components/ui/Card'
import EmptyState from '../../components/ui/EmptyState'
import Modal from '../../components/ui/Modal'
import StatusBadge from '../../components/ui/StatusBadge'
import {
  EVENT_STATUSES,
  createEvent,
  updateEvent,
  validateEventInput,
} from '../../services/eventRepository'

const INITIAL_FORM = {
  name: '',
  description: '',
  location: '',
  start_date: '',
  end_date: '',
  status: 'active',
}

const toInputDateTime = (iso) => {
  if (!iso) return ''
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''
  return date.toISOString().slice(0, 16)
}

const formatDisplayDate = (iso) => {
  if (!iso) return 'Not set'
  const date = new Date(iso)
  return Number.isNaN(date.getTime()) ? 'Not set' : date.toLocaleString()
}

export default function EventManagementSection({
  events = [],
  loading = false,
  error = '',
  onEventsChange,
}) {
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingEvent, setEditingEvent] = useState(null)
  const [form, setForm] = useState(INITIAL_FORM)
  const [fieldErrors, setFieldErrors] = useState({})
  const [submitError, setSubmitError] = useState('')
  const [successMessage, setSuccessMessage] = useState('')
  const [isSaving, setIsSaving] = useState(false)

  const openCreate = () => {
    setEditingEvent(null)
    setForm(INITIAL_FORM)
    setFieldErrors({})
    setSubmitError('')
    setIsModalOpen(true)
  }

  const openEdit = (ev) => {
    setEditingEvent(ev)
    setForm({
      name: ev.name || '',
      description: ev.description || '',
      location: ev.location || '',
      start_date: toInputDateTime(ev.start_date),
      end_date: toInputDateTime(ev.end_date),
      status: ev.status || 'active',
    })
    setFieldErrors({})
    setSubmitError('')
    setIsModalOpen(true)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSubmitError('')
    setSuccessMessage('')

    const validation = validateEventInput(form)
    if (!validation.isValid) {
      setFieldErrors(validation.errors)
      return
    }

    setIsSaving(true)
    try {
      if (editingEvent) {
        const updated = await updateEvent(editingEvent.id, form)
        onEventsChange?.((curr) =>
          curr.map((item) => (item.id === updated.id ? updated : item))
        )
        setSuccessMessage(`Event "${updated.name}" updated.`)
      } else {
        const created = await createEvent(form)
        onEventsChange?.((curr) => [created, ...curr])
        setSuccessMessage(`Event "${created.name}" created.`)
      }
      setIsModalOpen(false)
    } catch (err) {
      if (err?.validationErrors) setFieldErrors(err.validationErrors)
      setSubmitError(err?.message || 'Unable to save event.')
    } finally {
      setIsSaving(false)
    }
  }

  const toggleActiveStatus = async (ev) => {
    setSubmitError('')
    setSuccessMessage('')
    const nextStatus = ev.status === 'active' ? 'completed' : 'active'
    try {
      const updated = await updateEvent(ev.id, {
        ...ev,
        status: nextStatus,
      })
      onEventsChange?.((curr) =>
        curr.map((item) => (item.id === updated.id ? updated : item))
      )
      setSuccessMessage(`Event "${updated.name}" marked ${nextStatus}.`)
    } catch (err) {
      setSubmitError(err?.message || 'Unable to update event status.')
    }
  }

  return (
    <Card
      id="events"
      header={
        <div className="flex w-full flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="text-sm font-semibold text-white">Event Management</h3>
            <p className="mt-0.5 text-xs text-slate-400">
              Create, edit, and activate gathering events
            </p>
          </div>
          <Button variant="primary" size="sm" icon={Plus} onClick={openCreate}>
            New Event
          </Button>
        </div>
      }
    >
      {successMessage && (
        <p role="status" className="mb-3 rounded-lg border border-emerald-500/25 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-300">
          {successMessage}
        </p>
      )}
      {(error || submitError) && (
        <p role="alert" className="mb-3 rounded-lg border border-red-500/25 bg-red-500/10 px-3 py-2 text-xs text-red-300">
          {error || submitError}
        </p>
      )}

      {loading ? (
        <p className="text-sm text-slate-400">Loading events...</p>
      ) : events.length === 0 ? (
        <EmptyState
          icon={Calendar}
          title="No events found"
          description="Create an active event to coordinate zones, facilities, and incidents."
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {events.map((ev) => (
            <div
              key={ev.id}
              className="rounded-lg border border-slate-800 bg-slate-950/50 p-4 space-y-2.5"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h4 className="text-sm font-semibold text-white">{ev.name}</h4>
                  <p className="text-xs text-slate-400">{ev.location || 'Location not set'}</p>
                </div>
                <StatusBadge status={ev.status === 'active' ? 'NORMAL' : 'BUSY'} />
              </div>
              {ev.description && (
                <p className="text-xs text-slate-300">{ev.description}</p>
              )}
              <div className="text-[11px] text-slate-400 space-y-0.5">
                <p>Start: {formatDisplayDate(ev.start_date)}</p>
                <p>End: {formatDisplayDate(ev.end_date)}</p>
                <p>Status: <span className="uppercase text-slate-200">{ev.status}</span></p>
              </div>
              <div className="flex flex-wrap gap-2 pt-1">
                <Button variant="secondary" size="sm" icon={Edit2} onClick={() => openEdit(ev)}>
                  Edit
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => toggleActiveStatus(ev)}
                >
                  {ev.status === 'active' ? 'Deactivate' : 'Activate'}
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        isOpen={isModalOpen}
        onClose={() => !isSaving && setIsModalOpen(false)}
        title={editingEvent ? 'Edit Event' : 'Create Event'}
      >
        <form onSubmit={handleSubmit} className="space-y-3" noValidate>
          <div>
            <label htmlFor="event-name" className="mb-1 block text-xs font-medium text-slate-300">
              Event Name
            </label>
            <input
              id="event-name"
              type="text"
              value={form.name}
              onChange={(e) => setForm((c) => ({ ...c, name: e.target.value }))}
              className="w-full rounded bg-slate-800 p-2 text-sm text-slate-100"
            />
            {fieldErrors.name && <p className="mt-1 text-xs text-red-400">{fieldErrors.name}</p>}
          </div>
          <div>
            <label htmlFor="event-location" className="mb-1 block text-xs font-medium text-slate-300">
              Location
            </label>
            <input
              id="event-location"
              type="text"
              value={form.location}
              onChange={(e) => setForm((c) => ({ ...c, location: e.target.value }))}
              className="w-full rounded bg-slate-800 p-2 text-sm text-slate-100"
            />
          </div>
          <div>
            <label htmlFor="event-description" className="mb-1 block text-xs font-medium text-slate-300">
              Description
            </label>
            <textarea
              id="event-description"
              rows={2}
              value={form.description}
              onChange={(e) => setForm((c) => ({ ...c, description: e.target.value }))}
              className="w-full rounded bg-slate-800 p-2 text-sm text-slate-100"
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="event-start" className="mb-1 block text-xs font-medium text-slate-300">
                Start Date
              </label>
              <input
                id="event-start"
                type="datetime-local"
                value={form.start_date}
                onChange={(e) => setForm((c) => ({ ...c, start_date: e.target.value }))}
                className="w-full rounded bg-slate-800 p-2 text-sm text-slate-100"
              />
              {fieldErrors.start_date && <p className="mt-1 text-xs text-red-400">{fieldErrors.start_date}</p>}
            </div>
            <div>
              <label htmlFor="event-end" className="mb-1 block text-xs font-medium text-slate-300">
                End Date
              </label>
              <input
                id="event-end"
                type="datetime-local"
                value={form.end_date}
                onChange={(e) => setForm((c) => ({ ...c, end_date: e.target.value }))}
                className="w-full rounded bg-slate-800 p-2 text-sm text-slate-100"
              />
              {fieldErrors.end_date && <p className="mt-1 text-xs text-red-400">{fieldErrors.end_date}</p>}
            </div>
          </div>
          <div>
            <label htmlFor="event-status" className="mb-1 block text-xs font-medium text-slate-300">
              Status
            </label>
            <select
              id="event-status"
              value={form.status}
              onChange={(e) => setForm((c) => ({ ...c, status: e.target.value }))}
              className="w-full rounded bg-slate-800 p-2 text-sm text-slate-100"
            >
              {EVENT_STATUSES.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>
          {submitError && <p role="alert" className="text-xs text-red-400">{submitError}</p>}
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setIsModalOpen(false)} disabled={isSaving}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" loading={isSaving} disabled={isSaving}>
              {editingEvent ? 'Save Event' : 'Create Event'}
            </Button>
          </div>
        </form>
      </Modal>
    </Card>
  )
}
