# JASETU — Crowd Safety & Incident Coordination Platform

**Live Frontend:** https://jasetu-crowd-safety.vercel.app  
**Camera AI Backend:** https://jasetu-camera-ai.onrender.com (`/api/health`)  
**Repository:** https://github.com/Pujitha208/JASETU (`feature/supabase-backend-integration`)

---

## 1. Project Overview
JASETU is a web-first, responsive crowd safety and incident coordination platform designed for large public and religious gatherings. It connects **Pilgrims**, **Volunteers**, and **Admins** in real time using Supabase (PostgreSQL, Auth, RLS, Realtime) and a FastAPI + YOLO Camera AI service for recorded-footage crowd analysis.

## 2. Problem Statement & Objectives
- **Problem:** Large gatherings lack unified real-time incident reporting, structured volunteer dispatch, and zone-level crowd diversion guidance.
- **Objectives:**
  1. Enable anonymous public incident reporting without exposing internal operational data.
  2. Provide role-based Admin and Volunteer dashboards with real-time assignment and timeline tracking.
  3. Monitor zone-wise crowd density, detect overcrowding, and publish Admin-approved safe route diversions.
  4. Integrate recorded-video/drone Camera AI crowd analysis into zone metrics.

## 3. System Architecture
```mermaid
flowchart LR
  P["Pilgrim Portal (/pilgrim)"] -->|"RPC: report_public_incident, get_public_zone_density"| SB["Supabase (Auth, PostgreSQL, RLS, Realtime)"]
  A["Admin Dashboard (/admin)"] -->|"RPCs & RLS-protected tables"| SB
  V["Volunteer Dashboard (/volunteer)"] -->|"RPCs: acknowledge, update status"| SB
  A -->|"Recorded video upload / analytics"| CAI["Camera AI (FastAPI + YOLOv8 on Render)"]
  CAI -->|"CAMERA_AI metrics"| A
```

## 4. Features & Modules
- **Public / Pilgrim Portal (`/pilgrim`):** Live event/zone/facility display, `SafeRouteBanner` (Admin-approved active diversions), public zone density (`LOW`/`MEDIUM`/`HIGH`/`CRITICAL` without exposing raw counts), MapLibre incident map, and anonymous `report_public_incident` submission.
- **Admin Dashboard (`/admin`):** Operations overview, Event & Facility management, Incident Management & Timeline, Volunteer Management & Assignment (`admin_assign_volunteer`), Persistent Notifications, Smart Crowd Intelligence (`CrowdDiversionSection`, `CrowdAnalyticsSection` with 1h/6h/24h trends), and Camera AI (`CameraIntelligenceSection`).
- **Volunteer Dashboard (`/volunteer`):** Assigned incident queue, status workflow (`Acknowledge → Responding → Completed`), read-only `IncidentTimeline`, and real-time notifications.
- **Authentication & RBAC (`/login`):** Supabase Auth + `public.profiles` role lookup (`admin`, `volunteer`) with `ProtectedRoute` guards.

## 5. Technology Stack
- **Frontend:** React 19, Vite, Tailwind CSS, MapLibre GL, Lucide Icons, `@supabase/supabase-js` (hosted on Vercel).
- **Backend / Database:** Supabase PostgreSQL, Row Level Security (RLS), `SECURITY DEFINER` RPCs, Database Triggers, Supabase Realtime.
- **Camera AI:** Python 3.11, FastAPI, Uvicorn, Ultralytics YOLOv8, OpenCV (Dockerized on Render).

## 6. Database Design & Security
- **Core Tables:** `profiles`, `events`, `zones`, `facilities`, `volunteer_profiles`, `incidents`, `assignments`, `incident_updates`, `notifications`, `zone_crowd_metrics`, `crowd_diversions`.
- **Security:**
  - RLS enabled on all operational tables; no `service_role` keys in frontend code.
  - `anon` cannot read `incidents`, `notifications`, or `zone_crowd_metrics` (`estimated_count` and `confidence_score` are never exposed publicly).
  - Public density uses `get_public_zone_density(UUID)` (`SECURITY DEFINER`, `SET search_path = ''`).
  - Diversion approval uses `admin_approve_diversion(UUID, TEXT, INTEGER)` enforcing `public.is_admin()`.

## 7. Local Setup & Environment Variables
```powershell
git clone https://github.com/Pujitha208/JASETU.git
cd JASETU
git checkout feature/supabase-backend-integration
npm install
npm run dev
```
Required environment variable names (never commit `.env` files):
- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY`
- `VITE_CAMERA_AI_API_URL` (optional; defaults to `http://localhost:8000`)

## 8. Verified Test Results
- `npm test`: **83 passed, 0 failed**
- `npm run lint`: **0 errors** (13 pre-existing warnings)
- `npm run build`: **Passed**
- Camera AI `pytest`: **11 passed, 0 failed** (mocked/unit tests)
- Live Production: `https://jasetu-crowd-safety.vercel.app` (HTTP 200) and `https://jasetu-camera-ai.onrender.com/api/health` (`{"status":"ok","yolo_available":true}`)

## 9. Current Limitations & Future Enhancements
- **Limitations:** Camera AI processes recorded video/drone footage (`prototype_recorded_footage_only: true`) rather than live RTSP streams; Windows Application Control may block local YOLO DLLs (Docker/Linux deployment on Render is used for production).
- **Future Enhancements:** Live RTSP camera stream ingestion, automated diversion expiry notifications, and JASETU SafeConnect (visitor/missing-person reunification).
