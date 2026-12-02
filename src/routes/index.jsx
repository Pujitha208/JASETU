// INACTIVE FILE — not used by the active application.
// The active router is src/app/router.jsx, mounted via src/main.jsx → src/app/App.jsx.
// This file only defines routes for "/" and "*" and is missing all protected routes.
// Retained to avoid breaking git history. Do not import this file.
import { Routes, Route } from 'react-router-dom'
import MainLayout from '../components/layout/MainLayout'
import LandingPage from '../pages/LandingPage'
import NotFound from '../pages/NotFound'

export default function AppRoutes() {
  return (
    <Routes>
      <Route element={<MainLayout />}>
        <Route path="/" element={<LandingPage />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  )
}
