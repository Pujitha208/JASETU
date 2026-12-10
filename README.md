# JASETU — Crowd Safety & Incident Coordination Platform

React 19 + Vite frontend integrated with Supabase (PostgreSQL, Auth, RLS, Realtime, `SECURITY DEFINER` RPCs) and an optional Python FastAPI + YOLO Camera AI service.

---

## Architecture

- **Frontend (`JASETU-integration/src/`):**
  - **Public Routes:** `/` (`LandingPage`), `/pilgrim` (`PilgrimPage` + `IncidentReportForm` via `report_public_incident` RPC), `/login` (`LoginPage`).
  - **Protected Routes (`ProtectedRoute` + `profiles.role` RBAC):**
    - `/admin` (`role === 'admin'`): KPIs, Zone Overview, MapLibre Event Map, Incident Management + `admin_assign_volunteer` RPC, Volunteer Management, Event & Facility Management, Incident Timeline (`incident_updates` + Realtime), Camera AI Crowd Intelligence.
    - `/volunteer` (`role === 'volunteer'`): Assigned tasks, atomic `volunteer_acknowledge_assignment` & `volunteer_update_response_status` RPCs, Incident Timeline, Realtime updates.
- **Database & Migrations (`jasetu backend/database/migrations/`):**
  - `001_profiles_security.sql` — `profiles` RLS & column privileges
  - `002_core_tables.sql` — `events`, `zones`, `facilities`, `volunteer_profiles`, `incidents`, `assignments`, `incident_updates`
  - `003_rls_security.sql` — Table RLS policies & grants
  - `004_admin_assign_volunteer.sql` — `admin_assign_volunteer` RPC
  - `005_volunteer_acknowledge.sql` — `volunteer_acknowledge_assignment` RPC
  - `006_volunteer_response.sql` — `volunteer_update_response_status` RPC
  - `007_public_incident_reporting.sql` — `report_public_incident` RPC (public `/pilgrim` reporting)
  - `008_admin_profiles_select.sql` — `is_admin()` + Admin `SELECT` policy on `profiles`
  - `009_public_pilgrim_read.sql` — Public `anon` `SELECT` for active `events`, `zones`, and active `facilities`
- **Camera AI (`JASETU-integration/camera-ai/backend/`):**
  - FastAPI service (`main.py`) with OpenCV frame extraction, YOLO person detection (`yolov8n.pt`), 3x3 density grid, and movement/flow analytics.

---

## Environment Variables

Copy `.env.example` to `.env` in `JASETU-integration/`:

```env
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-public-anon-key
VITE_CAMERA_AI_API_URL=http://localhost:8000
```

Never place a Supabase `service_role` key in any `VITE_*` variable.

---

## Setup & Run Commands

### Frontend (`JASETU-integration/`)
```bash
npm install
npm run dev      # http://localhost:5173
npm run lint     # oxlint
npm run build    # production build to dist/
npm test         # Node built-in test runner
```

### Camera AI Backend (`JASETU-integration/camera-ai/backend/`)
```bash
python -m venv venv
.\venv\Scripts\activate
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
pytest tests/
```

### Deployment
- `vercel.json` provides SPA rewrite rules (`/(.*) -> /index.html`).
- Ensure `supabase_realtime` publication includes `public.incidents`, `public.assignments`, and `public.incident_updates`.
