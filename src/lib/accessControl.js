export const PROTECTED_ROUTE_PATHS = ['/admin', '/volunteer']

export function isProtectedRoute(pathname) {
  if (typeof pathname !== 'string') return false
  const [cleanPathname] = pathname.split(/[?#]/)
  return PROTECTED_ROUTE_PATHS.some((path) => cleanPathname === path || cleanPathname.startsWith(`${path}/`))
}

export function getPostLoginPath(returnTo) {
  if (typeof returnTo !== 'string' || !returnTo.startsWith('/') || returnTo.startsWith('//')) {
    return '/admin'
  }

  const [pathname] = returnTo.split(/[?#]/)
  if (isProtectedRoute(pathname)) return returnTo

  return '/admin'
}
