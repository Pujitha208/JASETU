export const PROTECTED_ROUTE_PATHS = ['/admin', '/volunteer']

export function isProtectedRoute(pathname) {
  if (typeof pathname !== 'string') return false
  const [cleanPathname] = pathname.split(/[?#]/)
  return PROTECTED_ROUTE_PATHS.some((path) => cleanPathname === path || cleanPathname.startsWith(`${path}/`))
}

export function getRoleHomePath(role) {
  if (role === 'admin') return '/admin'
  if (role === 'volunteer') return '/volunteer'
  return '/'
}

export function canAccessRoute(pathname, role) {
  if (typeof pathname !== 'string') return false
  const [cleanPathname] = pathname.split(/[?#]/)
  if (cleanPathname === '/admin' || cleanPathname.startsWith('/admin/')) {
    return role === 'admin'
  }
  if (cleanPathname === '/volunteer' || cleanPathname.startsWith('/volunteer/')) {
    return role === 'volunteer'
  }
  return true
}

export function getPostLoginPath(returnTo, role = 'admin') {
  const fallback = getRoleHomePath(role)
  if (typeof returnTo !== 'string' || !returnTo.startsWith('/') || returnTo.startsWith('//')) {
    return fallback
  }

  const [pathname] = returnTo.split(/[?#]/)
  if (isProtectedRoute(pathname) && canAccessRoute(pathname, role)) return returnTo

  return fallback
}
