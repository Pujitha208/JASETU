# JASETU – Final Project Status (Development Freeze)

## 1. Project Overview
JASETU is a web-first Crowd Safety & Incident Coordination Platform for large religious gatherings, connecting public **Pilgrims**, **Admins**, and **Volunteers** with Supabase (PostgreSQL, Auth, RLS, Realtime, `SECURITY DEFINER` RPCs) and an optional Python FastAPI + YOLO Camera AI service.

## 2. Completed Modules
- **Public Pilgrim Portal (`/pilgrim`):** Live active events, zones, and facilities (`009_public_pilgrim_read.sql`), MapLibre incident + facility map, and `report_public_incident` RPC (`007_public_incident_reporting.sql`).
- **Authentication & RBAC:** `AuthContext`, `ProtectedRoute`, `LoginPage`, `Navbar`, and `Sidebar` enforcing `public.profiles.role` (`admin` → `/admin`, `volunteer` → `/volunteer`).
- **Admin Command Center (`/admin`):** Live KPIs, `avgResolutionMinutes`, Zone Overview, MapLibre Event Map, Incident Management + `admin_assign_volunteer` RPC (`004`, `008`), Volunteer Management, Event & Facility CRUD, Incident Timeline, and Camera AI Crowd Intelligence.
- **Volunteer Operations (`/volunteer`):** Assigned task queue, atomic `volunteer_acknowledge_assignment` (`005`) and `volunteer_update_response_status` (`006`) RPCs, read-only Incident Timeline, and Realtime updates.
- **Persistent Notifications:** `public.notifications` (`010_notifications.sql`), `SECURITY DEFINER` triggers (`011_notification_triggers.sql`), `NotificationContext`, and `NotificationBell`.
- **Camera AI Backend (`camera-ai/backend`):** FastAPI service with `/api/health`, `/api/ready`, OpenCV frame extraction, YOLO person detection, 3x3 density grid, movement/flow analytics, `Dockerfile`, and frontend **Load Fallback Demo** mode.

## 3. Technology Stack
- **Frontend:** React 19, Vite 8, Tailwind CSS v4, `react-router-dom`, `maplibre-gl`, `@supabase/supabase-js`, `lucide-react`, `oxlint`.
- **Backend / Database:** Supabase (PostgreSQL, Auth, Realtime, RLS, PL/pgSQL `SECURITY DEFINER` RPCs & triggers).
- **Camera AI:** Python 3.11/3.13, FastAPI, OpenCV, Ultralytics YOLO (`yolov8n.pt`), `pytest`.

## 4. Database Migration Status (`001`–`011`)
- **Verified applied:** `002`, `003`, `007`
- **Assumed / pending verification:** `001`, `004`, `005`, `006`
- **Requires manual application in Supabase SQL Editor:** `008`, `009`, `010`, `011` + `supabase_realtime` publication (`incidents`, `assignments`, `incident_updates`, `notifications`). See `SUPABASE_FINAL_MIGRATION_GUIDE.md`.

## 5. Automated Test & Build Results
- `npm run lint` (`oxlint`): **Exited 0** (0 errors)
- `npm run build` (`vite build`): **Exited 0**
- `npm test` (`node --test tests/*.test.js`): **70 passed, 0 failed**
- `pytest tests/` (`camera-ai/backend`): **11 passed, 1 warning** (YOLO detector mocked)

## 6. Known Limitations
- **Windows YOLO Runtime:** `torch_python.dll` is blocked by Windows Application Control (`WinError 4551`) on this host; use Linux/Docker (`camera-ai/backend/Dockerfile`) for real YOLO inference.
- **Vercel CLI:** Installed (`68.9.0`), requires `npx vercel login` browser authorization before CLI deployment.

## 7. Remaining Live Verification & Deployment Requirements
1. Apply `008`–`011` in **Supabase Dashboard → SQL Editor** and enable `supabase_realtime` on `incidents`, `assignments`, `incident_updates`, and `notifications`.
2. Run a live multi-window E2E check (`/pilgrim` → `/admin` → `/volunteer` → `/admin`).
3. Deploy `JASETU-integration` to Vercel (`vercel.json` included) with `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`. See `DEPLOYMENT_CHECKLIST.md`.
