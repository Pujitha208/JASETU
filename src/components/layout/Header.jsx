import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Bell, LogOut, Menu, User } from 'lucide-react'
import useAuth from '../../hooks/useAuth'
import useIncidents from '../../hooks/useIncidents'

export default function Header({ title = 'Command Center', onMenuClick }) {
  const { profile, role, logout } = useAuth()
  const { incidents } = useIncidents()
  const activeCount = (incidents || []).filter((i) => i.status !== 'RESOLVED').length
  const navigate = useNavigate()
  const [isLoggingOut, setIsLoggingOut] = useState(false)

  const handleLogout = async () => {
    if (isLoggingOut) return
    setIsLoggingOut(true)
    try {
      await logout()
      navigate('/login', { replace: true })
    } catch {
      navigate('/login', { replace: true })
    } finally {
      setIsLoggingOut(false)
    }
  }
  return (
    <header className="h-16 bg-slate-900/90 border-b border-slate-800 px-4 sm:px-6 flex items-center justify-between gap-4 shrink-0">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onMenuClick}
          className="lg:hidden p-2 text-slate-300 hover:text-white rounded-lg hover:bg-slate-800 transition-colors"
          aria-label="Open navigation menu"
        >
          <Menu className="w-5 h-5" />
        </button>
        <h1 className="text-lg font-semibold text-white truncate">{title}</h1>
      </div>

      <div className="flex items-center gap-2 sm:gap-3">
        <div
          role="status"
          aria-label={`${activeCount} active incidents`}
          title={`${activeCount} active incident(s)`}
          className="relative p-2 text-slate-300"
        >
          <Bell className="w-5 h-5" />
          {activeCount > 0 && (
            <span className="absolute top-1 right-1 min-w-[16px] h-4 px-1 rounded-full bg-teal-500 text-[10px] font-bold text-slate-950 flex items-center justify-center">
              {activeCount}
            </span>
          )}
        </div>

        {/* Profile */}
        <div className="flex items-center gap-2.5 pl-2 sm:pl-3 border-l border-slate-800">
          <div className="w-8 h-8 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center">
            <User className="w-4 h-4 text-slate-300" />
          </div>
          <div className="hidden sm:block text-left">
            <p className="text-xs font-medium text-slate-200 leading-none">
              {profile?.full_name || 'Authenticated account'}
            </p>
            <p className="text-[11px] text-slate-400 mt-0.5 capitalize">
              {role || 'Supabase session'}
            </p>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            disabled={isLoggingOut}
            className="ml-1 inline-flex h-8 items-center gap-1.5 rounded-lg px-2 text-xs text-slate-400 transition-colors hover:bg-slate-800 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-400 disabled:cursor-not-allowed disabled:opacity-50"
            aria-label="Sign out"
          >
            <LogOut className="h-4 w-4" />
            <span className="hidden md:inline">{isLoggingOut ? 'Signing out…' : 'Sign out'}</span>
          </button>
        </div>
      </div>
    </header>
  )
}
