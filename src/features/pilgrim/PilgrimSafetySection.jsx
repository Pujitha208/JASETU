import { useState } from 'react'
import { QrCode, UserPlus, Users, SearchAlert, CheckCircle2 } from 'lucide-react'
import Card from '../../components/ui/Card'
import Button from '../../components/ui/Button'
import {
  buildPilgrimQrPayload,
  registerPilgrim,
  reportMissingPerson,
  uploadMissingPersonPhoto,
  validatePhotoFile,
} from '../../services/pilgrimSafetyRepository'

function QrPassSvg({ value }) {
  const str = String(value || '')
  const size = 21
  const cells = []
  for (let r = 0; r < size; r += 1) {
    for (let c = 0; c < size; c += 1) {
      const isFinder =
        (r < 7 && c < 7) || (r < 7 && c >= size - 7) || (r >= size - 7 && c < 7)
      const hash = ((str.charCodeAt((r * size + c) % Math.max(1, str.length)) || 7) + r * 3 + c * 5) % 2 === 0
      if (isFinder || hash) {
        cells.push(<rect key={`${r}-${c}`} x={c * 4} y={r * 4} width="4" height="4" fill="#0f172a" />)
      }
    }
  }
  return (
    <svg
      viewBox={`0 0 ${size * 4} ${size * 4}`}
      className="h-24 w-24 rounded-lg bg-white p-1.5"
      role="img"
      aria-label="Pilgrim QR Digital Pass"
    >
      {cells}
    </svg>
  )
}

export default function PilgrimSafetySection({ activeEventId = null }) {
  const [tab, setTab] = useState('register')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [registeredPass, setRegisteredPass] = useState(null)
  const [reportedCase, setReportedCase] = useState(null)

  const [pilgrimForm, setPilgrimForm] = useState({
    full_name: '',
    age: '',
    gender: '',
    mobile_number: '',
    emergency_contact: '',
    special_assistance: '',
    family_code: '',
  })

  const [missingForm, setMissingForm] = useState({
    person_name: '',
    approximate_age: '',
    last_seen_location: '',
    clothing_description: '',
    identifying_details: '',
    reporter_contact: '',
  })
  const [photoFile, setPhotoFile] = useState(null)
  const [photoPreview, setPhotoPreview] = useState('')

  const handleRegister = async (e) => {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      const res = await registerPilgrim({ ...pilgrimForm, event_id: activeEventId })
      setRegisteredPass({ ...res, ...pilgrimForm })
      setPilgrimForm({
        full_name: '',
        age: '',
        gender: '',
        mobile_number: '',
        emergency_contact: '',
        special_assistance: '',
        family_code: res.family_code || '',
      })
    } catch (err) {
      setError(err?.message || 'Unable to register pilgrim.')
    } finally {
      setBusy(false)
    }
  }

  const handleReportMissing = async (e) => {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      let photoPath = null
      if (photoFile) {
        photoPath = await uploadMissingPersonPhoto(photoFile)
      }
      const res = await reportMissingPerson({
        ...missingForm,
        photo_url: photoPath,
        event_id: activeEventId,
      })
      setReportedCase(res)
      setPhotoFile(null)
      setPhotoPreview('')
      setMissingForm({
        person_name: '',
        approximate_age: '',
        last_seen_location: '',
        clothing_description: '',
        identifying_details: '',
        reporter_contact: '',
      })
    } catch (err) {
      setError(err?.message || 'Unable to submit missing person report.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Card className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <QrCode className="h-4 w-4 text-emerald-400" />
          <h3 className="text-sm font-semibold text-white">
            Pilgrim Safety &amp; Missing Person Assistance
          </h3>
        </div>
        <div className="flex gap-2">
          <Button
            type="button"
            variant={tab === 'register' ? 'primary' : 'secondary'}
            size="sm"
            onClick={() => { setTab('register'); setError('') }}
          >
            <UserPlus className="h-3.5 w-3.5 mr-1" />
            Register / QR Pass
          </Button>
          <Button
            type="button"
            variant={tab === 'missing' ? 'primary' : 'secondary'}
            size="sm"
            onClick={() => { setTab('missing'); setError('') }}
          >
            <SearchAlert className="h-3.5 w-3.5 mr-1" />
            Report Missing Person
          </Button>
        </div>
      </div>

      {error && (
        <p className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">
          {error}
        </p>
      )}

      {tab === 'register' ? (
        <form onSubmit={handleRegister} className="grid gap-3 sm:grid-cols-2 text-xs">
          <input
            type="text"
            placeholder="Full name *"
            value={pilgrimForm.full_name}
            onChange={(e) => setPilgrimForm((p) => ({ ...p, full_name: e.target.value }))}
            required
            className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-slate-100"
          />
          <input
            type="number"
            min="0"
            max="120"
            placeholder="Age"
            value={pilgrimForm.age}
            onChange={(e) => setPilgrimForm((p) => ({ ...p, age: e.target.value }))}
            className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-slate-100"
          />
          <input
            type="tel"
            placeholder="Mobile number *"
            value={pilgrimForm.mobile_number}
            onChange={(e) => setPilgrimForm((p) => ({ ...p, mobile_number: e.target.value }))}
            required
            className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-slate-100"
          />
          <input
            type="tel"
            placeholder="Emergency contact *"
            value={pilgrimForm.emergency_contact}
            onChange={(e) => setPilgrimForm((p) => ({ ...p, emergency_contact: e.target.value }))}
            required
            className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-slate-100"
          />
          <input
            type="text"
            placeholder="Family / Group ID (optional, e.g. JST-FAM-101)"
            value={pilgrimForm.family_code}
            onChange={(e) => setPilgrimForm((p) => ({ ...p, family_code: e.target.value }))}
            className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-slate-100"
          />
          <input
            type="text"
            placeholder="Special assistance (optional)"
            value={pilgrimForm.special_assistance}
            onChange={(e) => setPilgrimForm((p) => ({ ...p, special_assistance: e.target.value }))}
            className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-slate-100"
          />
          <div className="sm:col-span-2 flex items-center justify-between gap-2">
            <span className="text-[11px] text-slate-400">
              No Aadhaar numbers or ID documents are collected.
            </span>
            <Button type="submit" disabled={busy}>
              {busy ? 'Registering...' : 'Generate Pilgrim ID & QR Pass'}
            </Button>
          </div>
        </form>
      ) : (
        <form onSubmit={handleReportMissing} className="grid gap-3 sm:grid-cols-2 text-xs">
          <input
            type="text"
            placeholder="Missing person's name *"
            value={missingForm.person_name}
            onChange={(e) => setMissingForm((p) => ({ ...p, person_name: e.target.value }))}
            required
            className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-slate-100"
          />
          <input
            type="number"
            min="0"
            max="120"
            placeholder="Approximate age"
            value={missingForm.approximate_age}
            onChange={(e) => setMissingForm((p) => ({ ...p, approximate_age: e.target.value }))}
            className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-slate-100"
          />
          <input
            type="text"
            placeholder="Last-seen location *"
            value={missingForm.last_seen_location}
            onChange={(e) => setMissingForm((p) => ({ ...p, last_seen_location: e.target.value }))}
            required
            className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-slate-100"
          />
          <input
            type="tel"
            placeholder="Reporter contact *"
            value={missingForm.reporter_contact}
            onChange={(e) => setMissingForm((p) => ({ ...p, reporter_contact: e.target.value }))}
            required
            className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-slate-100"
          />
          <input
            type="text"
            placeholder="Clothing description"
            value={missingForm.clothing_description}
            onChange={(e) => setMissingForm((p) => ({ ...p, clothing_description: e.target.value }))}
            className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-slate-100 sm:col-span-2"
          />
          <div className="sm:col-span-2 space-y-2">
            <label className="block text-[11px] text-slate-400">
              Optional recent photograph (JPEG, PNG, WebP, max 5 MB — stored privately)
            </label>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={(e) => {
                const f = e.target.files?.[0] || null
                const check = validatePhotoFile(f)
                if (!check.isValid) {
                  setError(check.error)
                  setPhotoFile(null)
                  setPhotoPreview('')
                  return
                }
                setError('')
                setPhotoFile(f)
                setPhotoPreview(f ? URL.createObjectURL(f) : '')
              }}
              className="block w-full text-xs text-slate-300 file:mr-3 file:rounded-lg file:border-0 file:bg-slate-800 file:px-3 file:py-1.5 file:text-xs file:text-slate-200"
            />
            {photoPreview && (
              <img
                src={photoPreview}
                alt="Missing person preview"
                className="h-20 w-20 rounded-lg object-cover border border-slate-700"
              />
            )}
          </div>
          <div className="sm:col-span-2 flex justify-end">
            <Button type="submit" disabled={busy}>
              {busy ? 'Submitting...' : 'Submit Missing Person Report'}
            </Button>
          </div>
        </form>
      )}

      {registeredPass && tab === 'register' && (
        <div className="flex flex-wrap items-center gap-4 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs">
          <QrPassSvg value={buildPilgrimQrPayload(registeredPass)} />
          <div className="space-y-1">
            <p className="flex items-center gap-1.5 font-semibold text-emerald-200">
              <CheckCircle2 className="h-4 w-4" />
              Digital Pilgrim Pass Issued
            </p>
            <p className="text-slate-200">
              Pilgrim ID: <span className="font-mono font-semibold">{registeredPass.pilgrim_code}</span>
            </p>
            {registeredPass.family_code && (
              <p className="flex items-center gap-1 text-slate-300">
                <Users className="h-3.5 w-3.5" />
                Family ID: <span className="font-mono">{registeredPass.family_code}</span>
              </p>
            )}
          </div>
        </div>
      )}

      {reportedCase && tab === 'missing' && (
        <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-100">
          <p className="font-semibold">
            Missing Person Case Registered: <span className="font-mono">{reportedCase.case_code}</span>
          </p>
          <p className="mt-0.5 text-amber-200/80">
            Status: {reportedCase.status}. Authorized staff will review and verify any possible matches.
          </p>
        </div>
      )}
    </Card>
  )
}
