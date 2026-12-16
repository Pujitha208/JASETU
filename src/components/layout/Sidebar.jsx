import { Link, useLocation } from 'react-router-dom'
import {
  Shield,
  LayoutDashboard,
  Map,
  AlertTriangle,
  Users,
  X,
} from 'lucide-react'

const NAV_ITEMS = [
  { label: 'Dashboard', to: '/admin', icon: LayoutDashboard, activeMatch: '/admin' },
  { label: 'Event Map', to: '/admin#map', icon: Map },
  { label: 'Incidents', to: '/admin#incidents', icon: AlertTriangle },
  { label: 'Volunteers', to: '/admin#volunteers', icon: Users },
]

export default function Sidebar({ isOpen, onClose }) {
  const location = useLocation()

  const navContent = (
    <div className="flex flex-col h-full bg-slate-900 border-r border-slate-800 w-64">
      {/* Brand */}
      <div className="h-16 px-5 flex items-center justify-between border-b border-slate-800">
        <Link to="/" className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-teal-500 flex items-center justify-center">
            <Shield className="w-4 h-4 text-slate-950" strokeWidth={2.5} />
          </div>
          <div>
            <span className="text-base font-bold tracking-tight text-white block leading-none">
              JASETU
            </span>
            <span className="text-[10px] font-medium text-teal-400 uppercase tracking-wider">
              Operations
            </span>
          </div>
        </Link>

        <button
          type="button"
          onClick={onClose}
          className="lg:hidden p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors"
          aria-label="Close navigation menu"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Navigation */}
      <nav aria-label="Operations navigation" className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {NAV_ITEMS.map((item) => {
          const isActive = item.activeMatch
            ? location.pathname === item.activeMatch && !location.hash
            : false
          const Icon = item.icon

          return (
            <Link
              key={item.label}
              to={item.to}
              onClick={onClose}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                isActive
                  ? 'bg-teal-500/15 text-teal-400 border border-teal-500/20'
                  : 'text-slate-300 hover:text-white hover:bg-slate-800/70 border border-transparent'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{item.label}</span>
            </Link>
          )
        })}
      </nav>

      {/* Footer note */}
      <div className="p-4 border-t border-slate-800">
        <p className="text-xs text-slate-500">
          Prototype Shell • Simulated UI
        </p>
      </div>
    </div>
  )

  return (
    <>
      {/* Desktop sidebar */}
      <aside className="hidden lg:block shrink-0">{navContent}</aside>

      {/* Mobile drawer */}
      {isOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-xs"
            onClick={onClose}
            aria-hidden="true"
          />
          <aside className="relative z-10 flex">{navContent}</aside>
        </div>
      )}
    </>
  )
}
