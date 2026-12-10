# JASETU – Final Deployment Checklist

> **Status:** Ready for staging/production deployment after completing the Supabase SQL steps below.

---

## 1. Environment Variables (Vercel / Hosting)

Set these in your hosting provider's environment settings (never commit `.env`):

| Variable | Required | Purpose |
|---|---|---|
| `VITE_SUPABASE_URL` | Yes | Supabase project API URL (`https://<ref>.supabase.co`) |
| `VITE_SUPABASE_ANON_KEY` | Yes | Supabase public `anon` / publishable key |
| `VITE_CAMERA_AI_API_URL` | Optional | FastAPI Camera AI base URL (defaults to `http://localhost:8000`) |

- **Security:** Never set `SUPABASE_SERVICE_ROLE_KEY` in any `VITE_*` variable.

---

## 2. Supabase Database Migrations (Manual SQL Editor)

Apply in **Supabase Dashboard → SQL Editor** in order (if not already applied):

1. `jasetu backend/database/migrations/008_admin_profiles_select.sql`
   - Adds `public.is_admin()` (`SECURITY DEFINER`, `SET search_path = ''`) and Admin `SELECT` RLS policy on `public.profiles`.
2. `jasetu backend/database/migrations/009_public_pilgrim_read.sql`
   - Grants `anon` `SELECT` on active `events`, `zones`, and active `facilities`.

### Realtime Publication
Verify in **Database → Publications (`supabase_realtime`)** or run:
```sql
ALTER PUBLICATION supabase_realtime ADD TABLE public.incidents, public.assignments, public.incident_updates;
```

---

## 3. Frontend Build & SPA Routing

- **Build command:** `npm run build` (outputs to `dist/`)
- **SPA Rewrite:** `JASETU-integration/vercel.json` rewrites `/(.*)` → `/index.html` so direct navigation to `/pilgrim`, `/login`, `/admin`, and `/volunteer` does not 404.

---

## 4. Pre-Deployment Verification

- [ ] `npm run lint` passes with 0 errors
- [ ] `npm run build` succeeds
- [ ] `npm test` passes (67/67 unit tests)
- [ ] `.env` is excluded by `.gitignore` and no secrets are committed
- [ ] Live smoke test completed: `/pilgrim` public report → `/admin` assign volunteer → `/volunteer` acknowledge/respond/resolve → Realtime updates verified
