import { Users, Clock } from 'lucide-react'
import Card from '../../components/ui/Card'
import StatusBadge from '../../components/ui/StatusBadge'

export default function ResponderAndActivitySection({ responders, activity }) {
  return (
    <div className="space-y-6">
      {/* Responder Summary */}
      <Card
        header={
          <>
            <div className="flex items-center gap-2">
              <Users className="w-4 h-4 text-teal-400" />
              <h3 className="text-sm font-semibold text-white">
                Responder Summary
              </h3>
            </div>
            <span className="text-[11px] text-slate-400">Simulated</span>
          </>
        }
      >
        <div className="grid grid-cols-3 gap-3">
          {(responders || []).map((item) => (
            <div
              key={item.label}
              className="p-3 rounded-lg bg-slate-950/50 border border-slate-800 text-center space-y-1.5"
            >
              <p className="text-xl font-bold text-white">{item.count}</p>
              <p className="text-xs text-slate-400">{item.label}</p>
              <StatusBadge status={item.status} />
            </div>
          ))}
        </div>
      </Card>

      {/* Recent Activity - Supabase Data */}
      <Card
        header={
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-teal-400" />
            <h3 className="text-sm font-semibold text-white">
              Recent Activity
            </h3>
          </div>
        }
        bodyClassName="p-0"
      >
        {(activity || []).length > 0 ? (
          <ul className="divide-y divide-slate-800">
            {activity.map((entry) => (
              <li
                key={entry.id}
                className="px-5 py-3.5 flex items-start justify-between gap-3"
              >
                <p className="text-xs text-slate-200 leading-relaxed">
                  {entry.text}
                </p>
                <span className="text-[11px] text-slate-500 shrink-0">
                  {entry.time}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="px-5 py-6 text-center text-sm text-slate-400">
            No recent activity available.
          </p>
        )}
      </Card>
    </div>
  )
}