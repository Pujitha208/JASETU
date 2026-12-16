import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { LayoutDashboard, LogOut, Shield, Menu, X } from 'lucide-react'
import useAuth from '../../hooks/useAuth'
import { getRoleHomePath } from '../../lib/accessControl'
import NotificationBell from './NotificationBell'

export default function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false)
  const { session, role, logout } = useAuth()
  const dashboardPath = getRoleHomePath(role)
  const navigate = useNavigate()

  const handleLogout = async () => {
    try {
      await logout()
    } finally {
      setMobileOpen(false)
      navigate('/login', { replace: true })
    }
  }

  const navLinks = [
    { label: 'Features', href: '#features' },
    { label: 'How It Works', href: '#how-it-works' },
    { label: 'Contact', href: '#contact' },
  ]

  return (
    <header className="sticky top-0 z-50 bg-primary-950/80 backdrop-blur-xl border-b border-primary-800/50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-2.5 group">
            <div className="relative">
              <div className="w-9 h-9 bg-accent-500 rounded-lg flex items-center justify-center group-hover:bg-accent-400 transition-colors">
                <Shield className="w-5 h-5 text-primary-950" strokeWidth={2.5} />
              </div>
              <div className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 bg-safe-400 rounded-full border-2 border-primary-950" />
            </div>
            <div>
              <span className="text-lg font-bold tracking-tight text-white">JASETU</span>
              <span className="hidden sm:block text-[10px] leading-none text-primary-400 font-medium tracking-wider uppercase -mt-0.5">
                Crowd Safety
              </span>
            </div>
          </Link>

          {/* Desktop nav */}
          <nav className="hidden md:flex items-center gap-1">
            {navLinks.map((link) => (
              <a
                key={link.label}
                href={link.href}
                className="px-4 py-2 text-sm text-primary-300 hover:text-white rounded-lg hover:bg-primary-800/50 transition-colors"
              >
                {link.label}
              </a>
            ))}
            <div className="ml-4 flex items-center gap-3">
              {session ? (
                <>
                  <NotificationBell />
                  <Link
                    to={dashboardPath}
                    className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium bg-accent-500 hover:bg-accent-400 text-primary-950 rounded-lg transition-colors"
                  >
                    <LayoutDashboard className="h-4 w-4" />
                    Dashboard
                  </Link>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-accent-400 hover:text-accent-300 transition-colors"
                  >
                    <LogOut className="h-4 w-4" />
                    Sign out
                  </button>
                </>
              ) : (
                <>
                  <Link
                    to="/login"
                    className="px-4 py-2 text-sm font-medium text-accent-400 hover:text-accent-300 transition-colors"
                  >
                    Sign In
                  </Link>
                  <Link
                    to="/login"
                    className="px-4 py-2 text-sm font-semibold bg-accent-500 hover:bg-accent-400 text-primary-950 rounded-lg transition-colors"
                  >
                    Get Started
                  </Link>
                </>
              )}
            </div>
          </nav>

          {/* Mobile menu button */}
          <button
            onClick={() => setMobileOpen(!mobileOpen)}
            className="md:hidden p-2 text-primary-300 hover:text-white rounded-lg hover:bg-primary-800/50 transition-colors"
            aria-label="Toggle navigation"
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        {/* Mobile nav */}
        {mobileOpen && (
          <div className="md:hidden py-4 border-t border-primary-800/50">
            <nav className="flex flex-col gap-1">
              {navLinks.map((link) => (
                <a
                  key={link.label}
                  href={link.href}
                  onClick={() => setMobileOpen(false)}
                  className="px-4 py-2.5 text-sm text-primary-300 hover:text-white rounded-lg hover:bg-primary-800/50 transition-colors"
                >
                  {link.label}
                </a>
              ))}
              <div className="mt-3 pt-3 border-t border-primary-800/50 flex flex-col gap-2">
                {session ? (
                  <>
                    <Link
                      to={dashboardPath}
                      onClick={() => setMobileOpen(false)}
                      className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold bg-accent-500 hover:bg-accent-400 text-primary-950 text-center rounded-lg transition-colors"
                    >
                      <LayoutDashboard className="h-4 w-4" />
                      Dashboard
                    </Link>
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-accent-400 rounded-lg hover:bg-primary-800/50 transition-colors"
                    >
                      <LogOut className="h-4 w-4" />
                      Sign out
                    </button>
                  </>
                ) : (
                  <>
                    <Link
                      to="/login"
                      onClick={() => setMobileOpen(false)}
                      className="px-4 py-2.5 text-sm font-medium text-accent-400 text-center rounded-lg hover:bg-primary-800/50 transition-colors"
                    >
                      Sign In
                    </Link>
                    <Link
                      to="/login"
                      onClick={() => setMobileOpen(false)}
                      className="px-4 py-2.5 text-sm font-semibold bg-accent-500 hover:bg-accent-400 text-primary-950 text-center rounded-lg transition-colors"
                    >
                      Get Started
                    </Link>
                  </>
                )}
              </div>
            </nav>
          </div>
        )}
      </div>
    </header>
  )
}
