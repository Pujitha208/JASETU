import Card from '../../components/ui/Card'
import StatusBadge from '../../components/ui/StatusBadge'

const BAR_COLORS = {
  NORMAL: 'bg-emerald-500',
  BUSY: 'bg-amber-500',
  HIGH_OCCUPANCY: 'bg-orange-500',
  RESTRICTED: 'bg-red-500',
}

export default function ZoneOverviewSection({ zones }) {
  return (
    <Card
      header={
        <>
          <div>
            <h3 className="text-sm font-semibold text-white">
              Zone Overview &amp; Occupancy (Simulated)
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Static prototype figures — not live sensor telemetry
            </p>
          </div>
          <span className="text-xs text-slate-400">4 Zones</span>
        </>
      }
    >
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {zones.map((zone) => {
          const barColor = BAR_COLORS[zone.status] || 'bg-teal-500'
          return (
            <div
              key={zone.id}
              className="p-4 rounded-lg border border-slate-800 bg-slate-950/50 space-y-3"
            >
              <div className="flex items-start justify-between gap-2">
                <h4 className="text-sm font-semibold text-slate-100 leading-snug">
                  {zone.name}
                </h4>
                <StatusBadge status={zone.status} />
              </div>

              <div className="flex items-baseline justify-between text-xs">
                <span className="text-slate-400">
                  {zone.occupancy.toLocaleString()} / {zone.capacity.toLocaleString()}
                </span>
                <span className="font-semibold text-white">{zone.percentage}%</span>
              </div>

              <div
                className="w-full h-2 bg-slate-800 rounded-full overflow-hidden"
                role="progressbar"
                aria-valuenow={zone.percentage}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label={`${zone.name} simulated occupancy ${zone.percentage}%`}
              >
                <div
                  className={`h-full rounded-full ${barColor}`}
                  style={{ width: `${zone.percentage}%` }}
                />
              </div>
            </div>
          )
        })}
      </div>
    </Card>
  )
}
