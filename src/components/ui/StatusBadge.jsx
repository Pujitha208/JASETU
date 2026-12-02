const STATUS_STYLES = {
  OPEN: 'bg-red-500/15 text-red-400 border-red-500/30',
  ASSIGNED: 'bg-amber-500/15 text-amber-400 border-amber-500/30',
  ACKNOWLEDGED: 'bg-teal-500/15 text-teal-400 border-teal-500/30',
  RESPONDING: 'bg-blue-500/15 text-blue-400 border-blue-500/30',
  RESOLVED: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
  NORMAL: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
  BUSY: 'bg-amber-500/15 text-amber-400 border-amber-500/30',
  HIGH_OCCUPANCY: 'bg-orange-500/15 text-orange-400 border-orange-500/30',
  RESTRICTED: 'bg-red-500/15 text-red-400 border-red-500/30',
}

const STATUS_LABELS = {
  OPEN: 'Open',
  ASSIGNED: 'Assigned',
  ACKNOWLEDGED: 'Acknowledged',
  RESPONDING: 'Responding',
  RESOLVED: 'Resolved',
  NORMAL: 'Normal',
  BUSY: 'Busy',
  HIGH_OCCUPANCY: 'High Occupancy',
  RESTRICTED: 'Restricted',
}

export default function StatusBadge({ status = 'NORMAL', className = '' }) {
  const style = STATUS_STYLES[status] || 'bg-slate-800 text-slate-300 border-slate-700'
  const label = STATUS_LABELS[status] || status

  return (
    <span
      title="Prototype status label (simulated)"
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${style} ${className}`}
    >
      {label}
    </span>
  )
}
