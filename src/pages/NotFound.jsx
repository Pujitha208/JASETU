// INACTIVE FILE — duplicate of src/pages/NotFoundPage.jsx.
// The active router (src/app/router.jsx) uses NotFoundPage for the "*" wildcard route.
// Retained to avoid breaking git history. Do not import or route this file.
import { Link } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'

export default function NotFound() {
  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] text-center px-4">
      <h1 className="text-6xl font-extrabold text-white mb-4">404</h1>
      <p className="text-lg text-primary-300 mb-8">The page you're looking for doesn't exist.</p>
      <Link
        to="/"
        className="inline-flex items-center gap-2 px-5 py-2.5 bg-accent-500 hover:bg-accent-400 text-primary-950 font-semibold rounded-xl transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to Home
      </Link>
    </div>
  )
}
