import { lazy, Suspense } from 'react'
import { Routes, Route } from 'react-router-dom'
import MainLayout from '../components/layout/MainLayout'
import AppShell from '../components/layout/AppShell'
import NotFoundPage from '../pages/NotFoundPage'

const LandingPage = lazy(() => import('../pages/LandingPage'))
const LoginPage = lazy(() => import('../pages/LoginPage'))
const AdminPage = lazy(() => import('../pages/AdminPage'))
const VolunteerPage = lazy(() => import('../pages/VolunteerPage'))
const PilgrimPage = lazy(() => import('../pages/PilgrimPage'))

function RouteFallback() {
  return <div className="min-h-[40vh] flex items-center justify-center text-sm text-slate-400" role="status">Loading…</div>
}
import ProtectedRoute from '../components/layout/ProtectedRoute'

export default function AppRouter() {
  return (
    <Suspense fallback={<RouteFallback />}>
    <Routes>
      <Route element={<MainLayout />}>
        <Route path="/" element={<LandingPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/pilgrim" element={<PilgrimPage />} />
      </Route>

      <Route element={<ProtectedRoute allowedRoles={['volunteer']} />}>
        <Route element={<MainLayout />}>
          <Route path="/volunteer" element={<VolunteerPage />} />
        </Route>
      </Route>

      <Route element={<ProtectedRoute allowedRoles={['admin']} />}>
        <Route element={<AppShell title="Admin Command Center" />}>
          <Route path="/admin" element={<AdminPage />} />
        </Route>
      </Route>

      <Route element={<MainLayout />}>
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
    </Suspense>
  )
}
