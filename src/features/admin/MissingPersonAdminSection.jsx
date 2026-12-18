import { useCallback, useEffect, useMemo, useState } from 'react'
import { CheckCircle2, Search, ShieldCheck, Users } from 'lucide-react'
import Card from '../../components/ui/Card'
import Button from '../../components/ui/Button'
import StatusBadge from '../../components/ui/StatusBadge'
import {
  assignMissingPersonVolunteer,
  computePilgrimSafetyStats,
  findPossibleMatches,
  getSignedMissingPersonPhotoUrl,
  listMissingPersonCases,
  listPilgrims,
  listVolunteerProfiles,
  verifyMissingPersonMatch,
} from '../../services/pilgrimSafetyRepository'

export default function MissingPersonAdminSection({ volunteers = [] }) {
  const [pilgrims, setPilgrims] = useState([])
  const [cases, setCases] = useState([])
  const [fallbackVolunteers, setFallbackVolunteers] = useState([])
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [feedback, setFeedback] = useState('')
  const [busyId, setBusyId] = useState(null)
  const [selectedVolunteerByCase, setSelectedVolunteerByCase] = useState({})
  const [signedPhotoByCase, setSignedPhotoByCase] = useState({})

  const loadData = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const [pRows, cRows, vRows] = await Promise.all([
        listPilgrims(),
        listMissingPersonCases(),
        listVolunteerProfiles().catch(() => []),
      ])
      setPilgrims(pRows)
      setCases(cRows)
      setFallbackVolunteers(vRows)
    } catch (err) {
      setError(err?.message || 'Unable to load pilgrim safety records.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadData()
  }, [loadData])

  const stats = useMemo(
    () => computePilgrimSafetyStats({ pilgrims, cases }),
    [pilgrims, cases]
  )

  const filteredCases = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return cases
    return cases.filter(
      (c) =>
        String(c.person_name || '').toLowerCase().includes(q) ||
        String(c.case_code || '').toLowerCase().includes(q) ||
        String(c.last_seen_location || '').toLowerCase().includes(q)
    )
  }, [cases, search])

  const handleVerify = async (caseId, pilgrimId, decision) => {
    setBusyId(caseId)
    setError('')
    try {
      await verifyMissingPersonMatch(caseId, pilgrimId, decision, 'Human verification via Admin Dashboard')
      await loadData()
    } catch (err) {
      setError(err?.message || 'Verification failed.')
    } finally {
      setBusyId(null)
    }
  }

  const handleAssignVolunteer = async (caseId) => {
    const volunteerId = selectedVolunteerByCase[caseId]
    if (!caseId || !volunteerId) {
      setError('Please select a volunteer before assigning.')
      return
    }
    setBusyId(caseId)
    setError('')
    setFeedback('')
    try {
      await assignMissingPersonVolunteer(caseId, volunteerId)
      setFeedback('Volunteer assigned to missing person case.')
      await loadData()
    } catch (err) {
      setError(err?.message || 'Unable to assign volunteer.')
    } finally {
      setBusyId(null)
    }
  }

  return (
    <Card id="pilgrim-safety" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Users className="h-4 w-4 text-emerald-400" />
          <h3 className="text-sm font-semibold text-white">
            Pilgrim Registration &amp; Missing Person Operations
          </h3>
        </div>
        <div className="relative">
          <Search className="absolute left-2.5 top-2 h-3.5 w-3.5 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search cases..."
            className="rounded-lg border border-slate-700 bg-slate-900 pl-8 pr-3 py-1.5 text-xs text-slate-100"
          />
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
        <div className="rounded-lg border border-slate-800 bg-slate-900/60 p-2.5">
          <p className="text-slate-400">Registered Pilgrims</p>
          <p className="text-lg font-bold text-white">{stats.totalPilgrims}</p>
        </div>
        <div className="rounded-lg border border-slate-800 bg-slate-900/60 p-2.5">
          <p className="text-slate-400">Families</p>
          <p className="text-lg font-bold text-white">{stats.totalFamilies}</p>
        </div>
        <div className="rounded-lg border border-slate-800 bg-slate-900/60 p-2.5">
          <p className="text-slate-400">Missing Cases</p>
          <p className="text-lg font-bold text-amber-300">{stats.totalMissingCases}</p>
        </div>
        <div className="rounded-lg border border-slate-800 bg-slate-900/60 p-2.5">
          <p className="text-slate-400">Found / Verified</p>
          <p className="text-lg font-bold text-emerald-300">{stats.totalFoundCases}</p>
        </div>
      </div>

      {error && (
        <p className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">
          {error}
        </p>
      )}
      {feedback && (
        <p className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-200">
          {feedback}
        </p>
      )}

      {loading ? (
        <p className="text-xs text-slate-400">Loading pilgrim safety records...</p>
      ) : filteredCases.length === 0 ? (
        <p className="text-xs text-slate-400">No missing person cases recorded.</p>
      ) : (
        <div className="space-y-2">
          {filteredCases.map((c) => {
            const matches = findPossibleMatches(c, pilgrims)
            const topMatch = matches[0]?.pilgrim || null
            return (
              <div
                key={c.id}
                className="rounded-xl border border-slate-800 bg-slate-900/50 p-3 text-xs space-y-2"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="font-mono text-slate-400 mr-2">{c.case_code}</span>
                    <span className="font-semibold text-white">{c.person_name}</span>
                    <span className="text-slate-400 ml-2">Last seen: {c.last_seen_location}</span>
                  </div>
                  <StatusBadge status={c.status === 'Found' ? 'RESOLVED' : 'ASSIGNED'} />
                </div>
                {c.status !== 'Found' && c.status !== 'Closed' && (
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <select
                      aria-label={`Select volunteer for ${c.case_code}`}
                      value={selectedVolunteerByCase[c.id] || c.assigned_volunteer_id || ''}
                      onChange={(e) =>
                        setSelectedVolunteerByCase((prev) => ({ ...prev, [c.id]: e.target.value }))
                      }
                      className="rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs text-slate-100"
                    >
                      <option value="">Select volunteer...</option>
                      {(volunteers.length > 0 ? volunteers : fallbackVolunteers).map((v) => (
                        <option key={v.id} value={v.id}>
                          {v.name || v.full_name || v.email || v.id}
                        </option>
                      ))}
                    </select>
                    <Button
                      size="sm"
                      variant="secondary"
                      disabled={busyId === c.id}
                      onClick={() => handleAssignVolunteer(c.id)}
                    >
                      Assign Volunteer
                    </Button>
                    {c.photo_url && (
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={async () => {
                          const url = await getSignedMissingPersonPhotoUrl(c.photo_url)
                          if (url) {
                            setSignedPhotoByCase((prev) => ({ ...prev, [c.id]: url }))
                          } else {
                            setError('Unable to load protected photo.')
                          }
                        }}
                      >
                        View Photo
                      </Button>
                    )}
                  </div>
                )}
                {signedPhotoByCase[c.id] && (
                  <img
                    src={signedPhotoByCase[c.id]}
                    alt={`Case ${c.case_code}`}
                    className="h-24 w-24 rounded-lg object-cover border border-slate-700"
                  />
                )}
                {topMatch && c.status !== 'Found' && c.status !== 'Closed' && (
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-500/25 bg-amber-500/10 px-2.5 py-2">
                    <span className="flex items-center gap-1.5 text-amber-200">
                      <ShieldCheck className="h-3.5 w-3.5" />
                      Possible Match: {topMatch.full_name} ({topMatch.pilgrim_code}) — Requires Human Verification
                    </span>
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        disabled={busyId === c.id}
                        onClick={() => handleVerify(c.id, topMatch.id, 'confirmed')}
                      >
                        <CheckCircle2 className="h-3.5 w-3.5 mr-1" />
                        Confirm Found
                      </Button>
                      <Button
                        size="sm"
                        variant="secondary"
                        disabled={busyId === c.id}
                        onClick={() => handleVerify(c.id, topMatch.id, 'rejected')}
                      >
                        Reject
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}
    </Card>
  )
}
