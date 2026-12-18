import { lazy, Suspense, useEffect, useMemo, useState } from 'react'
import {
  AlertTriangle,
  Droplets,
  HeartPulse,
  HelpCircle,
  MapPin,
  Toilet,
} from 'lucide-react'
import Card from '../components/ui/Card'
import LoadingState from '../components/ui/LoadingState'
import StatusBadge from '../components/ui/StatusBadge'
import { SIMULATED_ZONES } from '../features/admin/mockAdminData'
import IncidentReportForm from '../features/pilgrim/IncidentReportForm'
import SafeRouteBanner from '../features/pilgrim/SafeRouteBanner'
import PilgrimSafetySection from '../features/pilgrim/PilgrimSafetySection'
import {
  isMetricStale,
  listCrowdDiversions,
  listPublicZoneDensity,
  subscribeToCrowdUpdates,
} from '../services/crowdIntelligenceRepository'

const EventMapSection = lazy(() => import('../features/admin/EventMapSection'))
import { getSupabaseClient } from '../lib/supabase'
import useIncidents from '../hooks/useIncidents'

import {
  SIMULATED_EVENT,
  SIMULATED_FACILITIES,
} from '../features/pilgrim/mockPilgrimData'

const FACILITY_ICONS = {
  'Medical help': HeartPulse,
  'Drinking water': Droplets,
  'Toilets': Toilet,
  'Help desk': HelpCircle,
}

export default function PilgrimPage() {
  const { incidents } = useIncidents()
  const isSupabaseConfigured = Boolean(getSupabaseClient())
  const [liveEvent, setLiveEvent] = useState(null)
  const [liveZones, setLiveZones] = useState([])
  const [liveFacilities, setLiveFacilities] = useState([])
  const [liveDiversions, setLiveDiversions] = useState([])
  const [liveZoneDensity, setLiveZoneDensity] = useState([])
  const [loading, setLoading] = useState(isSupabaseConfigured)
  const [loadError, setLoadError] = useState('')

  useEffect(() => {
    let active = true
    const client = getSupabaseClient()
    if (!client) {
      setLoading(false)
      return
    }

    const loadPublicData = async () => {
      setLoading(true)
      setLoadError('')
      try {
        const { data: eventsData, error: eventErr } = await client
          .from('events')
          .select('id, name, description, location, status')
          .eq('status', 'active')
          .order('created_at', { ascending: false })
          .limit(1)

        if (eventErr) throw eventErr
        const activeEv = eventsData?.[0] || null

        const [zonesRes, facilitiesRes] = await Promise.all([
          activeEv
            ? client.from('zones').select('id, event_id, name, description').eq('event_id', activeEv.id)
            : client.from('zones').select('id, event_id, name, description'),
          activeEv
            ? client
                .from('facilities')
                .select('id, event_id, zone_id, name, facility_type, location, latitude, longitude, status')
                .eq('event_id', activeEv.id)
                .eq('status', 'active')
            : Promise.resolve({ data: [], error: null }),
        ])

        if (zonesRes.error) throw zonesRes.error
        if (facilitiesRes.error) throw facilitiesRes.error
        if (!active) return

        setLiveEvent(activeEv)
        setLiveZones(zonesRes.data || [])
        setLiveFacilities(facilitiesRes.data || [])
        if (activeEv) {
          const [divRows, densityRows] = await Promise.all([
            listCrowdDiversions(activeEv.id).catch(() => []),
            listPublicZoneDensity(activeEv.id).catch(() => []),
          ])
          if (active) {
            setLiveDiversions(divRows)
            setLiveZoneDensity(densityRows)
          }
        }
      } catch (err) {
        if (active) setLoadError(err?.message || 'Unable to load live venue information.')
      } finally {
        if (active) setLoading(false)
      }
    }

    loadPublicData()
    return () => { active = false }
  }, [])

  useEffect(() => {
    if (!liveEvent?.id) return undefined
    let active = true
    const refreshCrowd = async () => {
      const [divRows, densityRows] = await Promise.all([
        listCrowdDiversions(liveEvent.id).catch(() => null),
        listPublicZoneDensity(liveEvent.id).catch(() => null),
      ])
      if (!active) return
      if (divRows) setLiveDiversions(divRows)
      if (densityRows) setLiveZoneDensity(densityRows)
    }
    const unsubscribe = subscribeToCrowdUpdates(liveEvent.id, {
      onMetricChange: refreshCrowd,
      onDiversionChange: refreshCrowd,
    })
    return () => {
      active = false
      unsubscribe()
    }
  }, [liveEvent?.id])

  const zoneNames = useMemo(
    () => new Map(liveZones.map((z) => [z.id, z.name])),
    [liveZones]
  )

  const displayEvent = liveEvent
    ? { name: liveEvent.name, area: liveEvent.location || 'Active Event' }
    : SIMULATED_EVENT

  const displayZones = liveZones.length > 0 ? liveZones : (isSupabaseConfigured ? [] : SIMULATED_ZONES)
  const displayFacilities = liveFacilities.length > 0
    ? liveFacilities.map((f) => ({
        id: f.id,
        name: f.name,
        category: f.facility_type || 'Facility',
        zone: zoneNames.get(f.zone_id) || 'Venue',
        location: f.location || 'On-site',
      }))
    : (isSupabaseConfigured ? [] : SIMULATED_FACILITIES)

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
      <div className="mb-6 border-b border-slate-800 pb-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
                Pilgrim Assistance
              </h1>
              <span className="inline-flex rounded-full border border-teal-500/30 bg-teal-500/15 px-2.5 py-0.5 text-xs font-medium text-teal-300">
                {isSupabaseConfigured ? 'Live Portal' : 'Prototype'}
              </span>
            </div>
            <p className="mt-1 text-sm text-slate-400">
              {displayEvent.name} • {displayEvent.area}
            </p>
          </div>
          <div className="flex items-start gap-2 rounded-lg border border-amber-500/20 bg-amber-500/10 px-3 py-2 text-xs leading-5 text-amber-200">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>For life-threatening emergencies, contact on-site security or local emergency services immediately.</span>
          </div>
        </div>
      </div>

      {loadError && (
        <p role="alert" className="mb-4 rounded-lg border border-amber-500/25 bg-amber-500/10 px-3 py-2 text-xs text-amber-300">
          {loadError}
        </p>
      )}

      <div className="mb-6">
        <SafeRouteBanner diversions={liveDiversions} zones={liveZones} loading={loading} />

        <PilgrimSafetySection activeEventId={liveEvent?.id || null} />

        {liveZoneDensity.length > 0 && (
          <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {liveZoneDensity.map((z) => {
              const stale = isMetricStale(z.recorded_at)
              return (
                <div
                  key={z.zone_id}
                  className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-900/60 px-3 py-2 text-xs"
                >
                  <div>
                    <p className="font-semibold text-slate-100">
                      {zoneNames.get(z.zone_id) || 'Venue Zone'}
                    </p>
                    <p className="text-[11px] text-slate-400">
                      Movement: {z.movement_level || 'LOW'}
                      {stale ? ' · Stale update' : ''}
                    </p>
                  </div>
                  <span className="rounded-full border border-slate-700 bg-slate-800 px-2 py-0.5 text-[11px] font-medium text-slate-200">
                    {z.density_level}
                  </span>
                </div>
              )
            })}
          </div>
        )}
      </div>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className="min-w-0 space-y-6">
          <Suspense fallback={<LoadingState message="Loading event map…" className="min-h-[360px]" />}>
            <EventMapSection incidents={incidents} zones={liveZones} facilities={liveFacilities} />
          </Suspense>

          <Card
            header={
              <div>
                <h2 className="text-sm font-semibold text-white">Event Zones</h2>
                <p className="mt-0.5 text-xs text-slate-400">
                  {isSupabaseConfigured ? 'Registered venue zones' : 'Simulated prototype occupancy'}
                </p>
              </div>
            }
          >
            {loading ? (
              <p className="text-sm text-slate-400">Loading zones...</p>
            ) : displayZones.length === 0 ? (
              <p className="text-sm text-slate-400">No zones configured for the active event.</p>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2">
                {displayZones.map((zone) => (
                  <div key={zone.id} className="rounded-lg border border-slate-800 bg-slate-950/50 p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h3 className="text-sm font-semibold text-slate-100">{zone.name}</h3>
                        <p className="mt-1 text-xs text-slate-400">
                          {zone.description || (zone.occupancy != null ? `${zone.occupancy.toLocaleString()} / ${zone.capacity.toLocaleString()} people` : 'Active venue zone')}
                        </p>
                      </div>
                      <StatusBadge status={zone.status || 'NORMAL'} />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>

          <Card
            header={
              <div>
                <h2 className="text-sm font-semibold text-white">Available Facilities</h2>
                <p className="mt-0.5 text-xs text-slate-400">
                  {isSupabaseConfigured ? 'Active medical, water, and help desk locations' : 'Prototype locations only'}
                </p>
              </div>
            }
          >
            {loading ? (
              <p className="text-sm text-slate-400">Loading facilities...</p>
            ) : displayFacilities.length === 0 ? (
              <p className="text-sm text-slate-400">No active facilities listed for this event.</p>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2">
                {displayFacilities.map((facility) => {
                  const Icon = FACILITY_ICONS[facility.category] || MapPin
                  return (
                    <div key={facility.id} className="rounded-lg border border-slate-800 bg-slate-950/50 p-4">
                      <div className="flex items-start gap-3">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-teal-500/10 text-teal-400">
                          <Icon className="h-4 w-4" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-medium uppercase tracking-wider text-teal-400">{facility.category}</p>
                          <h3 className="mt-1 text-sm font-semibold text-slate-100">{facility.name}</h3>
                          <p className="mt-1 text-xs leading-5 text-slate-400">{facility.zone} • {facility.location}</p>
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </Card>
        </div>

        <aside className="min-w-0">
          <IncidentReportForm />
        </aside>
      </div>
    </div>
  )
}
