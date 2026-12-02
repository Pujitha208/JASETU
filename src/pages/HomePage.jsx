// INACTIVE FILE — not routed by the active application.
// The active router (src/app/router.jsx) uses LandingPage at "/" instead.
// Retained to avoid breaking git history. Do not import or route this file.
import { Link } from 'react-router-dom'
import { Shield } from 'lucide-react'

export default function HomePage() {
  return (
    <div className="min-h-[75vh] flex flex-col items-center justify-center px-4 text-center">
      <div className="w-12 h-12 rounded-xl bg-accent-500/15 border border-accent-500/30 flex items-center justify-center mb-6">
        <Shield className="w-6 h-6 text-accent-400" />
      </div>
      <h1 className="text-3xl sm:text-4xl font-bold text-white tracking-tight">
        JASETU
      </h1>
      <p className="mt-3 text-primary-300 max-w-md">
        Crowd safety and incident coordination platform for large religious gatherings.
      </p>

      <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
        <Link
          to="/login"
          className="px-4 py-2 text-sm font-medium bg-accent-500 hover:bg-accent-400 text-primary-950 rounded-lg transition-colors"
        >
          Login
        </Link>
        <Link
          to="/admin"
          className="px-4 py-2 text-sm font-medium border border-primary-700 hover:border-primary-500 text-primary-200 rounded-lg transition-colors"
        >
          Admin
        </Link>
        <Link
          to="/volunteer"
          className="px-4 py-2 text-sm font-medium border border-primary-700 hover:border-primary-500 text-primary-200 rounded-lg transition-colors"
        >
          Volunteer
        </Link>
        <Link
          to="/pilgrim"
          className="px-4 py-2 text-sm font-medium border border-primary-700 hover:border-primary-500 text-primary-200 rounded-lg transition-colors"
        >
          Pilgrim
        </Link>
      </div>
    </div>
  )
}
