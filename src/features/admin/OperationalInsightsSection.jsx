import Card from '../../components/ui/Card'

export default function OperationalInsightsSection({ insights }) {
  return (
    <Card
      header={
        <div>
          <h3 className="text-sm font-semibold text-white">Operational Insights (Prototype)</h3>
          <p className="text-xs text-slate-400 mt-0.5">
            Derived resolution metrics, pending zone load, and workload balance
          </p>
        </div>
      }
    >
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-lg border border-slate-800 bg-slate-950/50 p-3">
          <p className="text-[11px] uppercase tracking-wider text-slate-400">Avg Resolution Time</p>
          <p className="mt-1 text-xl font-bold text-white">
            {insights.avgResolutionMinutes !== null ? `${insights.avgResolutionMinutes}m` : 'N/A'}
          </p>
        </div>
        <div className="rounded-lg border border-slate-800 bg-slate-950/50 p-3">
          <p className="text-[11px] uppercase tracking-wider text-slate-400">Highest Volume Zone</p>
          <p className="mt-1 text-xl font-bold text-white">
            {insights.highestVolumeZone ? `${insights.highestVolumeZone.label} (${insights.highestVolumeZone.count})` : 'None'}
          </p>
        </div>
        <div className="rounded-lg border border-slate-800 bg-slate-950/50 p-3">
          <p className="text-[11px] uppercase tracking-wider text-slate-400">Escalated Incidents</p>
          <p className="mt-1 text-xl font-bold text-red-400">{insights.escalatedCount}</p>
        </div>
        <div className="rounded-lg border border-slate-800 bg-slate-950/50 p-3">
          <p className="text-[11px] uppercase tracking-wider text-slate-400">Workload Balance</p>
          <p className="mt-1 text-xl font-bold text-teal-400">
            {insights.workloadImbalance.status}
          </p>
          <p className="text-[11px] text-slate-500">Spread: {insights.workloadImbalance.spread} tasks</p>
        </div>
      </div>

      {insights.pendingByZone.length > 0 && (
        <div className="mt-4 pt-4 border-t border-slate-800">
          <p className="text-xs font-medium text-slate-300 mb-2">Pending Incidents by Zone</p>
          <div className="flex flex-wrap gap-2">
            {insights.pendingByZone.map((z) => (
              <span
                key={z.label}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-950/60 px-2.5 py-1 text-xs text-slate-300"
              >
                <span>{z.label}</span>
                <span className="font-mono font-semibold text-amber-400">{z.count}</span>
              </span>
            ))}
          </div>
        </div>
      )}
    </Card>
  )
}
