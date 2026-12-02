import { useState } from 'react'
import Card from '../../components/ui/Card'
import Modal from '../../components/ui/Modal'
import StatusBadge from '../../components/ui/StatusBadge'

const PRIORITY_STYLES = {
  Critical: 'text-red-400 font-semibold',
  High: 'text-orange-400 font-medium',
  Medium: 'text-amber-400 font-medium',
  Low: 'text-slate-400',
}

export default function RecentIncidentsSection({ incidents }) {
  const [selected, setSelected] = useState(null)

  return (
    <Card
      header={
        <>
          <div>
            <h3 className="text-sm font-semibold text-white">
              Recent Incidents (Simulated)
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Prototype incident log — read-only demonstration
            </p>
          </div>
          <span className="text-xs text-slate-400">{incidents.length} items</span>
        </>
      }
      bodyClassName="p-0"
    >
      {/* Desktop / Tablet table */}
      <div className="hidden md:block overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-slate-800 text-xs font-medium text-slate-400 uppercase tracking-wider">
              <th className="py-3 px-5">Incident ID</th>
              <th className="py-3 px-5">Type</th>
              <th className="py-3 px-5">Location</th>
              <th className="py-3 px-5">Priority</th>
              <th className="py-3 px-5">Status</th>
              <th className="py-3 px-5 text-right">Time</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800 text-sm">
            {incidents.map((inc) => (
              <tr
                key={inc.id}
                onClick={() => setSelected(inc)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault()
                    setSelected(inc)
                  }
                }}
                tabIndex={0}
                role="button"
                aria-label={`View recent incident ${inc.id}`}
                className="hover:bg-slate-800/30 transition-colors cursor-pointer"
              >
                <td className="py-3.5 px-5 font-mono text-xs text-slate-300">
                  {inc.id}
                </td>
                <td className="py-3.5 px-5 font-medium text-slate-100">
                  {inc.type}
                </td>
                <td className="py-3.5 px-5 text-slate-300">
                  {inc.locationName || inc.zone || 'Unspecified'}
                </td>
                <td className={`py-3.5 px-5 text-xs ${PRIORITY_STYLES[inc.priority] || 'text-slate-300'}`}>
                  {inc.priority}
                </td>
                <td className="py-3.5 px-5">
                  <StatusBadge status={inc.status} />
                </td>
                <td className="py-3.5 px-5 text-right text-xs text-slate-400">
                  {inc.time}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Mobile card list */}
      <div className="md:hidden divide-y divide-slate-800">
        {incidents.map((inc) => (
          <button
            key={inc.id}
            type="button"
            onClick={() => setSelected(inc)}
            className="w-full p-4 space-y-2 text-left hover:bg-slate-800/30 transition-colors"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-xs text-slate-400">{inc.id}</span>
              <StatusBadge status={inc.status} />
            </div>
            <p className="text-sm font-medium text-slate-100">{inc.type}</p>
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span>{inc.locationName || inc.zone || 'Unspecified'} • <span className={PRIORITY_STYLES[inc.priority]}>{inc.priority}</span></span>
              <span>{inc.time}</span>
            </div>
          </button>
        ))}
      </div>

      {selected && (
        <Modal
          isOpen={Boolean(selected)}
          onClose={() => setSelected(null)}
          title={`Incident ${selected.id}`}
        >
          <div className="space-y-2.5 text-sm">
            <p><strong>Category:</strong> {selected.type}</p>
            <p><strong>Priority:</strong> <span className={PRIORITY_STYLES[selected.priority]}>{selected.priority}</span></p>
            <p><strong>Location:</strong> {selected.locationName || selected.zone || 'Unspecified'}</p>
            <p><strong>Status:</strong> <StatusBadge status={selected.status} /></p>
            <p><strong>Reported:</strong> {selected.time || 'Just now'}</p>
            <p className="pt-1 text-slate-300">{selected.description || 'No description provided.'}</p>
          </div>
        </Modal>
      )}
    </Card>
  )
}
