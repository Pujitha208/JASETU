import { useEffect, useMemo, useState } from 'react'
import { Building2, Edit2, Plus } from 'lucide-react'
import Button from '../../components/ui/Button'
import Card from '../../components/ui/Card'
import EmptyState from '../../components/ui/EmptyState'
import Modal from '../../components/ui/Modal'
import StatusBadge from '../../components/ui/StatusBadge'
import {
  FACILITY_STATUSES,
  createFacility,
  listFacilitiesByEvent,
  updateFacility,
  validateFacilityInput,
} from '../../services/facilityRepository'

const INITIAL_FORM = {
  event_id: '',
  zone_id: '',
  name: '',
  facility_type: '',
  location: '',
  status: 'active',
}

export default function FacilityManagementSection({ events = [], zones = [] }) {
  const [selectedEventId, setSelectedEventId] = useState('')
  const [facilities, setFacilities] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [successMessage, setSuccessMessage] = useState('')
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingFacility, setEditingFacility] = useState(null)
  const [form, setForm] = useState(INITIAL_FORM)
  const [fieldErrors, setFieldErrors] = useState({})
  const [isSaving, setIsSaving] = useState(false)

  const activeEventId = useMemo(() => {
    if (selectedEventId && events.some((e) => e.id === selectedEventId)) {
      return selectedEventId
    }
    const active = events.find((e) => e.status === 'active') || events[0]
    return active?.id || ''
  }, [events, selectedEventId])

  useEffect(() => {
    let active = true
    if (!activeEventId) {
      setFacilities([])
      return
    }

    const load = async () => {
      setLoading(true)
      setError('')
      try {
        const rows = await listFacilitiesByEvent(activeEventId)
        if (active) setFacilities(rows)
      } catch (err) {
        if (active) setError(err?.message || 'Unable to load facilities.')
      } finally {
        if (active) setLoading(false)
      }
    }

    load()
    return () => { active = false }
  }, [activeEventId])

  const eventZones = useMemo(
    () => zones.filter((z) => !z.event_id || z.event_id === (form.event_id || activeEventId)),
    [zones, form.event_id, activeEventId]
  )

  const zoneNames = useMemo(
    () => new Map(zones.map((z) => [z.id, z.name])),
    [zones]
  )

  const openCreate = () => {
    setEditingFacility(null)
    setForm({ ...INITIAL_FORM, event_id: activeEventId })
    setFieldErrors({})
    setError('')
    setIsModalOpen(true)
  }

  const openEdit = (facility) => {
    setEditingFacility(facility)
    setForm({
      event_id: facility.event_id || activeEventId,
      zone_id: facility.zone_id || '',
      name: facility.name || '',
      facility_type: facility.facility_type || '',
      location: facility.location || '',
      status: facility.status || 'active',
    })
    setFieldErrors({})
    setError('')
    setIsModalOpen(true)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setSuccessMessage('')

    const validation = validateFacilityInput(form)
    if (!validation.isValid) {
      setFieldErrors(validation.errors)
      return
    }

    setIsSaving(true)
    try {
      if (editingFacility) {
        const updated = await updateFacility(editingFacility.id, form)
        setFacilities((curr) =>
          curr.map((item) => (item.id === updated.id ? updated : item))
        )
        setSuccessMessage(`Facility "${updated.name}" updated.`)
      } else {
        const created = await createFacility(form)
        if (created.event_id === activeEventId) {
          setFacilities((curr) => [created, ...curr])
        }
        setSuccessMessage(`Facility "${created.name}" created.`)
      }
      setIsModalOpen(false)
    } catch (err) {
      if (err?.validationErrors) setFieldErrors(err.validationErrors)
      setError(err?.message || 'Unable to save facility.')
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <Card
      id="facilities"
      header={
        <div className="flex w-full flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="text-sm font-semibold text-white">Facility Management</h3>
            <p className="mt-0.5 text-xs text-slate-400">
              Manage medical tents, water stations, and help desks per event
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Filter facilities by event"
              value={activeEventId}
              onChange={(e) => setSelectedEventId(e.target.value)}
              className="rounded bg-slate-800 p-2 text-xs text-slate-200"
            >
              {events.length === 0 ? (
                <option value="">No events</option>
              ) : (
                events.map((ev) => (
                  <option key={ev.id} value={ev.id}>{ev.name}</option>
                ))
              )}
            </select>
            <Button
              variant="primary"
              size="sm"
              icon={Plus}
              onClick={openCreate}
              disabled={!activeEventId}
            >
              Add Facility
            </Button>
          </div>
        </div>
      }
    >
      {successMessage && (
        <p role="status" className="mb-3 rounded-lg border border-emerald-500/25 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-300">
          {successMessage}
        </p>
      )}
      {error && (
        <p role="alert" className="mb-3 rounded-lg border border-red-500/25 bg-red-500/10 px-3 py-2 text-xs text-red-300">
          {error}
        </p>
      )}

      {loading ? (
        <p className="text-sm text-slate-400">Loading facilities...</p>
      ) : facilities.length === 0 ? (
        <EmptyState
          icon={Building2}
          title="No facilities for this event"
          description="Add medical, water, or help desk facilities for the selected event."
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {facilities.map((facility) => (
            <div
              key={facility.id}
              className="rounded-lg border border-slate-800 bg-slate-950/50 p-4 space-y-2"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-[11px] font-medium uppercase tracking-wider text-teal-400">
                    {facility.facility_type || 'Facility'}
                  </p>
                  <h4 className="text-sm font-semibold text-white">{facility.name}</h4>
                </div>
                <StatusBadge status={facility.status === 'active' ? 'NORMAL' : 'BUSY'} />
              </div>
              <p className="text-xs text-slate-400">
                Zone: {zoneNames.get(facility.zone_id) || 'Unassigned'}
              </p>
              <p className="text-xs text-slate-300">{facility.location || 'No location'}</p>
              <div className="pt-1">
                <Button variant="secondary" size="sm" icon={Edit2} onClick={() => openEdit(facility)}>
                  Edit
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        isOpen={isModalOpen}
        onClose={() => !isSaving && setIsModalOpen(false)}
        title={editingFacility ? 'Edit Facility' : 'Add Facility'}
      >
        <form onSubmit={handleSubmit} className="space-y-3" noValidate>
          <div>
            <label htmlFor="facility-event" className="mb-1 block text-xs font-medium text-slate-300">
              Event
            </label>
            <select
              id="facility-event"
              value={form.event_id}
              onChange={(e) => setForm((c) => ({ ...c, event_id: e.target.value, zone_id: '' }))}
              className="w-full rounded bg-slate-800 p-2 text-sm text-slate-100"
            >
              <option value="">Select event</option>
              {events.map((ev) => (
                <option key={ev.id} value={ev.id}>{ev.name}</option>
              ))}
            </select>
            {fieldErrors.event_id && <p className="mt-1 text-xs text-red-400">{fieldErrors.event_id}</p>}
          </div>
          <div>
            <label htmlFor="facility-zone" className="mb-1 block text-xs font-medium text-slate-300">
              Zone (Optional)
            </label>
            <select
              id="facility-zone"
              value={form.zone_id}
              onChange={(e) => setForm((c) => ({ ...c, zone_id: e.target.value }))}
              className="w-full rounded bg-slate-800 p-2 text-sm text-slate-100"
            >
              <option value="">Unassigned</option>
              {eventZones.map((z) => (
                <option key={z.id} value={z.id}>{z.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="facility-name" className="mb-1 block text-xs font-medium text-slate-300">
              Facility Name
            </label>
            <input
              id="facility-name"
              type="text"
              value={form.name}
              onChange={(e) => setForm((c) => ({ ...c, name: e.target.value }))}
              className="w-full rounded bg-slate-800 p-2 text-sm text-slate-100"
            />
            {fieldErrors.name && <p className="mt-1 text-xs text-red-400">{fieldErrors.name}</p>}
          </div>
          <div>
            <label htmlFor="facility-type" className="mb-1 block text-xs font-medium text-slate-300">
              Facility Type
            </label>
            <input
              id="facility-type"
              type="text"
              placeholder="e.g. Medical help, Drinking water, Help desk"
              value={form.facility_type}
              onChange={(e) => setForm((c) => ({ ...c, facility_type: e.target.value }))}
              className="w-full rounded bg-slate-800 p-2 text-sm text-slate-100"
            />
            {fieldErrors.facility_type && <p className="mt-1 text-xs text-red-400">{fieldErrors.facility_type}</p>}
          </div>
          <div>
            <label htmlFor="facility-location" className="mb-1 block text-xs font-medium text-slate-300">
              Location
            </label>
            <input
              id="facility-location"
              type="text"
              value={form.location}
              onChange={(e) => setForm((c) => ({ ...c, location: e.target.value }))}
              className="w-full rounded bg-slate-800 p-2 text-sm text-slate-100"
            />
            {fieldErrors.location && <p className="mt-1 text-xs text-red-400">{fieldErrors.location}</p>}
          </div>
          <div>
            <label htmlFor="facility-status" className="mb-1 block text-xs font-medium text-slate-300">
              Status
            </label>
            <select
              id="facility-status"
              value={form.status}
              onChange={(e) => setForm((c) => ({ ...c, status: e.target.value }))}
              className="w-full rounded bg-slate-800 p-2 text-sm text-slate-100"
            >
              {FACILITY_STATUSES.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setIsModalOpen(false)} disabled={isSaving}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" loading={isSaving} disabled={isSaving}>
              {editingFacility ? 'Save Facility' : 'Create Facility'}
            </Button>
          </div>
        </form>
      </Modal>
    </Card>
  )
}
