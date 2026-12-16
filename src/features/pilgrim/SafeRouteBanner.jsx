import { Navigation, ShieldCheck } from 'lucide-react'
import { isDiversionActive } from '../../services/crowdIntelligenceRepository.js'

export default function SafeRouteBanner({ diversions = [], zones = [], loading = false }) {
  const zoneNames = new Map(zones.map((z) => [z.id, z.name]))
  const activeDiversions = (diversions || []).filter((d) => isDiversionActive(d))

  if (loading) {
    return (
      <div className="rounded-xl border border-slate-800 bg-slate-900/70 px-4 py-3 text-xs text-slate-400">
        Checking live safe-route advisories...
      </div>
    )
  }

  if (activeDiversions.length === 0) {
    return (
      <div className="flex items-start gap-3 rounded-xl border border-emerald-500/25 bg-emerald-500/10 px-4 py-3 text-xs text-emerald-200">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
        <div>
          <p className="font-semibold text-emerald-100">All routes normal</p>
          <p className="mt-0.5 text-emerald-200/80">
            No active crowd diversions. Follow on-site signage and volunteer guidance.
          </p>
        </div>
      </div>
    )
  }

  return (
    <div
      role="region"
      aria-label="Safe route advisories"
      className="space-y-2 rounded-xl border border-amber-500/30 bg-amber-500/10 p-4"
    >
      <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-amber-300">
        <Navigation className="h-4 w-4" />
        <span>Active Safe Route Guidance</span>
      </div>
      <ul className="space-y-2 text-xs text-amber-100">
        {activeDiversions.map((d) => (
          <li key={d.id} className="rounded-lg border border-amber-500/20 bg-slate-950/40 p-2.5">
            <p className="font-semibold">
              From {zoneNames.get(d.from_zone_id) || 'Congested Area'} →{' '}
              {zoneNames.get(d.to_zone_id) || 'Alternative Zone'}
            </p>
            <p className="mt-0.5 text-amber-200/90">{d.recommended_route}</p>
            <p className="mt-1 text-[11px] text-amber-300/70">
              Updated: {d.created_at ? new Date(d.created_at).toLocaleString() : 'Recently'}
            </p>
          </li>
        ))}
      </ul>
    </div>
  )
}
