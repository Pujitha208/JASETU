import { useEffect, useState } from 'react'
import Card from '../../components/ui/Card'
import StatusBadge from '../../components/ui/StatusBadge'
import { getSupabaseClient } from '../../lib/supabase'

export default function ZoneOverviewSection() {
  const [zones, setZones] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true

    const loadZoneData = async () => {
      const supabase = getSupabaseClient()

      if (!supabase) {
        if (active) {
          setError('Supabase is not configured.')
          setLoading(false)
        }
        return
      }

      try {
        const [zoneResult, volunteerResult, incidentResult] =
          await Promise.all([
            supabase.from('zones').select('id, name, description'),
            supabase.from('volunteer_profiles').select('id, zone_id'),
            supabase
              .from('incidents')
              .select('id, zone_id, status')
              .in('status', [
                'open',
                'assigned',
                'acknowledged',
                'responding',
              ]),
          ])

        if (zoneResult.error) throw zoneResult.error
        if (volunteerResult.error) throw volunteerResult.error
        if (incidentResult.error) throw incidentResult.error

        const volunteers = volunteerResult.data || []
        const incidents = incidentResult.data || []

        const result = (zoneResult.data || []).map((zone) => ({
          ...zone,
          volunteerCount: volunteers.filter(
            (volunteer) => volunteer.zone_id === zone.id
          ).length,
          activeIncidents: incidents.filter(
            (incident) => incident.zone_id === zone.id
          ).length,
        }))

        if (active) {
          setZones(result)
          setError('')
        }
      } catch (err) {
        if (active) {
          setError(err.message || 'Unable to load zone information.')
        }
      } finally {
        if (active) setLoading(false)
      }
    }

    loadZoneData()

    return () => {
      active = false
    }
  }, [])

  return (
    <Card
      header={
        <div>
          <h3 className="text-sm font-semibold text-white">
            Zone Overview
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">
            Live zone information from Supabase
          </p>
        </div>
      }
    >
      {loading ? (
        <p className="text-sm text-slate-400">Loading zone data...</p>
      ) : error ? (
        <p className="text-sm text-red-400">{error}</p>
      ) : zones.length === 0 ? (
        <p className="text-sm text-slate-400">No zones found.</p>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {zones.map((zone) => (
            <div
              key={zone.id}
              className="p-4 rounded-lg border border-slate-800 bg-slate-950/50 space-y-3"
            >
              <div className="flex items-start justify-between gap-2">
                <h4 className="text-sm font-semibold text-slate-100">
                  {zone.name}
                </h4>
                <StatusBadge
                  status={zone.activeIncidents > 0 ? 'BUSY' : 'NORMAL'}
                />
              </div>

              <div className="text-xs text-slate-400">
                Volunteers
                <p className="text-xl font-bold text-white mt-1">
                  {zone.volunteerCount}
                </p>
              </div>

              <div className="text-xs text-slate-400">
                Active Incidents
                <p className="text-xl font-bold text-amber-400 mt-1">
                  {zone.activeIncidents}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}
    </Card>
  )
}