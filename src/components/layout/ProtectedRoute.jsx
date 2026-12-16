import { Navigate, Outlet, useLocation } from 'react-router-dom'
import useAuth from '../../hooks/useAuth'
import { getRoleHomePath } from '../../lib/accessControl'
import ErrorState from '../ui/ErrorState'
import LoadingState from '../ui/LoadingState'

export default function ProtectedRoute({ allowedRoles, children }) {
  const { session, role, profileError, isLoading } = useAuth()
  const location = useLocation()

  if (isLoading) {
    return <LoadingState message="Restoring your session..." className="min-h-[60vh]" />
  }

  if (!session) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />
  }

  if (Array.isArray(allowedRoles) && allowedRoles.length > 0) {
    if (!role) {
      return (
        <ErrorState
          title="Access unavailable"
          message={profileError || 'Your account profile or role could not be verified.'}
          className="m-6 min-h-[50vh]"
        />
      )
    }

    if (!allowedRoles.includes(role)) {
      return <Navigate to={getRoleHomePath(role)} replace />
    }
  }

  return children ?? <Outlet />
}
