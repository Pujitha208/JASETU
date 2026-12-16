import { useRef, useState } from 'react'
import { AlertTriangle, CheckCircle2 } from 'lucide-react'
import Button from '../../components/ui/Button'
import Card from '../../components/ui/Card'
import { submitPrototypeIncident } from '../../services/prototypeIncidentService'
import useIncidents from '../../hooks/useIncidents'
import { getSupabaseClient } from '../../lib/supabase'
import {
  INCIDENT_CATEGORIES,
  validateIncidentSubmission,
} from '../../lib/incidentValidation'

const INITIAL_FORM = {
  category: '',
  description: '',
  location: '',
  contact: '',
}

export default function IncidentReportForm() {
  const { incidents, addIncident } = useIncidents()
  const isSupabaseConfigured = Boolean(getSupabaseClient())
  const [form, setForm] = useState(INITIAL_FORM)
  const [errors, setErrors] = useState({})
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [confirmation, setConfirmation] = useState(null)
  const submissionLockRef = useRef(false)

  const updateField = (field, value) => {
    setForm((current) => ({ ...current, [field]: value }))
    setErrors((current) => {
      if (!current[field]) return current
      const next = { ...current }
      delete next[field]
      return next
    })
  }

  const validate = () => {
    const result = validateIncidentSubmission(form)
    setErrors(result.errors)
    return result.isValid
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (submissionLockRef.current || isSubmitting || !validate()) return

    const trimmedDescription = form.description.trim().toLowerCase()
    const trimmedLocation = form.location.trim().toLowerCase()
    const isDuplicate = incidents.some(
      (inc) =>
        inc.status !== 'RESOLVED' &&
        inc.type === form.category &&
        String(inc.locationName || '').trim().toLowerCase() === trimmedLocation &&
        String(inc.description || '').trim().toLowerCase() === trimmedDescription
    )
    if (isDuplicate) {
      setErrors({ form: 'A matching active prototype report was already recorded in this session.' })
      return
    }

    submissionLockRef.current = true
    setIsSubmitting(true)
    setConfirmation(null)

    try {
      if (isSupabaseConfigured) {
        const saved = await addIncident({
          category: form.category,
          description: form.description.trim(),
          location: form.location.trim(),
          priority: 'Medium',
        })
        setConfirmation({
          reference: saved?.id || 'Submitted',
          category: saved?.type || form.category,
          location: saved?.locationName || form.location.trim(),
          isLive: true,
        })
        setForm(INITIAL_FORM)
      } else {
        const result = await submitPrototypeIncident({
          category: form.category,
          description: form.description.trim(),
          location: form.location.trim(),
          contact: form.contact.trim() || null,
        }, incidents)
        addIncident(result.incident)
        setConfirmation({
          reference: result.prototypeReference,
          category: result.incident.type,
          location: result.incident.locationName,
          isLive: false,
        })
        setForm(INITIAL_FORM)
      }
    } catch (error) {
      if (error?.validationErrors) {
        setErrors(error.validationErrors)
      } else {
        setErrors({
          form: isSupabaseConfigured
            ? (error?.message || 'Unable to submit incident report. Please try again.')
            : 'The prototype submission could not be completed. Please try again.',
        })
      }
    } finally {
      submissionLockRef.current = false
      setIsSubmitting(false)
    }
  }

  return (
    <Card
      className="h-fit"
      header={
        <div>
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-amber-400" />
            <h2 className="text-sm font-semibold text-white">Report an incident</h2>
          </div>
          <p className="mt-1 text-xs text-slate-400">Prototype reporting interface</p>
        </div>
      }
    >
      {confirmation ? (
        <div role="status" className="py-4 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-500/15">
            <CheckCircle2 className="h-6 w-6 text-emerald-400" />
          </div>
          <h3 className="mt-4 text-base font-semibold text-white">
            {confirmation.isLive ? 'Incident report submitted' : 'Prototype report recorded locally'}
          </h3>
          <p className="mt-2 text-sm leading-6 text-slate-400">
            {confirmation.isLive
              ? 'Your incident has been saved and queued for coordinator review.'
              : 'No report was sent to emergency services or saved to a database.'}
          </p>
          <p className="mt-2 text-xs text-slate-300">
            {confirmation.category} • {confirmation.location}
          </p>
          <p className="mt-2 text-xs font-mono text-teal-400">Reference: {confirmation.reference}</p>
          <Button
            type="button"
            variant="secondary"
            className="mt-5"
            onClick={() => setConfirmation(null)}
          >
            Report another incident
          </Button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} noValidate>
          {errors.form && (
            <div role="alert" className="mb-4 rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">
              {errors.form}
            </div>
          )}

          <div className="space-y-4">
            <div>
              <label htmlFor="incident-category" className="mb-1.5 block text-sm font-medium text-slate-300">
                Incident category
              </label>
              <select
                id="incident-category"
                value={form.category}
                onChange={(event) => updateField('category', event.target.value)}
                disabled={isSubmitting}
                aria-invalid={Boolean(errors.category)}
                aria-describedby={errors.category ? 'incident-category-error' : undefined}
                className={`h-11 w-full rounded-lg border bg-slate-950 px-3 text-sm text-slate-100 outline-none disabled:cursor-not-allowed disabled:opacity-60 ${
                  errors.category
                    ? 'border-red-500/70 focus:ring-2 focus:ring-red-500/40'
                    : 'border-slate-700 focus:border-teal-500 focus:ring-2 focus:ring-teal-500/30'
                }`}
              >
                <option value="">Select category</option>
                {INCIDENT_CATEGORIES.map((category) => (
                  <option key={category} value={category}>{category}</option>
                ))}
              </select>
              {errors.category && <p id="incident-category-error" className="mt-1.5 text-xs text-red-400">{errors.category}</p>}
            </div>

            <div>
              <label htmlFor="incident-description" className="mb-1.5 block text-sm font-medium text-slate-300">
                Short description
              </label>
              <textarea
                id="incident-description"
                rows={4}
                maxLength={500}
                value={form.description}
                onChange={(event) => updateField('description', event.target.value)}
                disabled={isSubmitting}
                aria-invalid={Boolean(errors.description)}
                aria-describedby={errors.description ? 'incident-description-error' : 'incident-description-count'}
                placeholder="Describe what is happening"
                className={`w-full resize-y rounded-lg border bg-slate-950 px-3 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 outline-none disabled:cursor-not-allowed disabled:opacity-60 ${
                  errors.description
                    ? 'border-red-500/70 focus:ring-2 focus:ring-red-500/40'
                    : 'border-slate-700 focus:border-teal-500 focus:ring-2 focus:ring-teal-500/30'
                }`}
              />
              <div className="mt-1.5 flex items-start justify-between gap-3">
                {errors.description ? (
                  <p id="incident-description-error" className="text-xs text-red-400">{errors.description}</p>
                ) : (
                  <span />
                )}
                <p id="incident-description-count" className="shrink-0 text-[11px] text-slate-500">{form.description.length}/500</p>
              </div>
            </div>

            <div>
              <label htmlFor="incident-location" className="mb-1.5 block text-sm font-medium text-slate-300">
                Location or landmark
              </label>
              <div className="mb-2 flex flex-wrap gap-1.5" role="group" aria-label="Quick select zone">
                {['Zone A — Main Ghat', 'Zone B — North Entry', 'Zone C — East Corridor', 'Zone D — South Exit'].map((zoneLabel) => (
                  <button
                    key={zoneLabel}
                    type="button"
                    disabled={isSubmitting}
                    onClick={() => updateField('location', zoneLabel)}
                    className="rounded-md border border-slate-700 bg-slate-900 px-2.5 py-1 text-xs text-slate-300 transition-colors hover:border-teal-500/60 hover:text-white disabled:opacity-50"
                  >
                    {zoneLabel.split(' — ')[0]}
                  </button>
                ))}
              </div>
              <input
                id="incident-location"
                value={form.location}
                onChange={(event) => updateField('location', event.target.value)}
                disabled={isSubmitting}
                aria-invalid={Boolean(errors.location)}
                aria-describedby={errors.location ? 'incident-location-error' : undefined}
                placeholder="Example: Zone A, near the north steps"
                className={`h-11 w-full rounded-lg border bg-slate-950 px-3 text-sm text-slate-100 placeholder:text-slate-500 outline-none disabled:cursor-not-allowed disabled:opacity-60 ${
                  errors.location
                    ? 'border-red-500/70 focus:ring-2 focus:ring-red-500/40'
                    : 'border-slate-700 focus:border-teal-500 focus:ring-2 focus:ring-teal-500/30'
                }`}
              />
              {errors.location && <p id="incident-location-error" className="mt-1.5 text-xs text-red-400">{errors.location}</p>}
            </div>

            <div>
              <label htmlFor="incident-contact" className="mb-1.5 block text-sm font-medium text-slate-300">
                Contact number <span className="text-slate-500">(optional)</span>
              </label>
              <input
                id="incident-contact"
                type="tel"
                value={form.contact}
                onChange={(event) => updateField('contact', event.target.value)}
                disabled={isSubmitting}
                aria-invalid={Boolean(errors.contact)}
                aria-describedby={errors.contact ? 'incident-contact-error' : undefined}
                placeholder="Optional phone number"
                className={`h-11 w-full rounded-lg border bg-slate-950 px-3 text-sm text-slate-100 placeholder:text-slate-500 outline-none disabled:cursor-not-allowed disabled:opacity-60 ${
                  errors.contact
                    ? 'border-red-500/70 focus:ring-2 focus:ring-red-500/40'
                    : 'border-slate-700 focus:border-teal-500 focus:ring-2 focus:ring-teal-500/30'
                }`}
              />
              {errors.contact && <p id="incident-contact-error" className="mt-1.5 text-xs text-red-400">{errors.contact}</p>}
            </div>
          </div>

          <p className="mt-4 text-xs leading-5 text-slate-500">
            This prototype does not send an emergency alert or contact responders.
          </p>

          <Button
            type="submit"
            size="lg"
            loading={isSubmitting}
            disabled={isSubmitting}
            className="mt-5 w-full"
          >
            {isSubmitting
              ? (isSupabaseConfigured ? 'Submitting incident…' : 'Preparing prototype report…')
              : (isSupabaseConfigured ? 'Submit incident report' : 'Submit prototype report')}
          </Button>
        </form>
      )}
    </Card>
  )
}
