import { useCallback, useEffect, useState } from 'react'
import { CheckCircle2, MapPin, SearchAlert } from 'lucide-react'
import Card from '../../components/ui/Card'
import Button from '../../components/ui/Button'
import StatusBadge from '../../components/ui/StatusBadge'
import {
  listVolunteerMissingPersonCases,
  updateVolunteerMissingPersonCase,
  VOLUNTEER_CASE_STATUSES,
} from '../../services/pilgrimSafetyRepository'

export default function VolunteerMissingPersonSection({ volunteerId }) {
  const [cases, setCases] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [busyId, setBusyId] = useState(null)

  const loadCases = useCallback(async () => {
    if (!volunteerId) {
      setCases([])
      setLoading(false)
      return
    }
    setLoading(true)
    setError('')
    try {
      const rows = await listVolunteerMissingPersonCases(volunteerId)
      setCases(rows)
    } catch (err) {
      setError(err?.message || 'Unable to load assigned missing person cases.')
    } finally {
      setLoading(false)
    }
  }, [volunteerId])

  useEffect(() => {
    loadCases()
  }, [loadCases])

  const handleStatusUpdate = async (caseId, nextStatus) => {
    setBusyId(caseId)
    setError('')
    try {
      await updateVolunteerMissingPersonCase(caseId, nextStatus)
      await loadCases()
    } catch (err) {
      setError(err?.message || 'Unable to update case status.')
    } finally {
      setBusyId(null)
    }
  }

  return (
    <Card className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <SearchAlert className="h-4 w-4 text-amber-400" />
          <h3 className="text-sm font-semibold text-white">
            Assigned Missing Person Cases
          </h3>
        </div>
        <Button size="sm" variant="secondary" onClick={loadCases} disabled={loading}>
          Refresh
        </Button>
      </div>

      {error && (
        <p className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">
          {error}
        </p>
      )}

      {loading ? (
        <p className="text-xs text-slate-400">Loading assigned cases...</p>
      ) : cases.length === 0 ? (
        <p className="text-xs text-slate-400">No missing person cases assigned to your account.</p>
      ) : (
        <div className="space-y-3">
          {cases.map((c) => (
            <div
              key={c.id}
              className="rounded-xl border border-slate-800 bg-slate-900/60 p-3 text-xs space-y-2"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="font-mono text-slate-400 mr-2">{c.case_code}</span>
                  <span className="font-semibold text-white">{c.person_name}</span>
                  {c.approximate_age != null && (
                    <span className="text-slate-400 ml-2">Age ~{c.approximate_age}</span>
                  )}
                </div>
                <StatusBadge status={c.volunteer_status === 'Completed' ? 'RESOLVED' : 'ASSIGNED'} />
              </div>
              <p className="flex items-center gap-1.5 text-slate-300">
                <MapPin className="h-3.5 w-3.5 text-teal-400" />
                Last seen: {c.last_seen_location}
              </p>
              <div className="flex flex-wrap gap-1.5 pt-1">
                {VOLUNTEER_CASE_STATUSES.map((status) => (
                  <Button
                    key={status}
                    size="sm"
                    variant={c.volunteer_status === status ? 'primary' : 'secondary'}
                    disabled={busyId === c.id}
                    onClick={() => handleStatusUpdate(c.id, status)}
                  >
                    {status === 'Completed' && <CheckCircle2 className="h-3 w-3 mr-1" />}
                    {status}
                  </Button>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </Card>
  )
}
