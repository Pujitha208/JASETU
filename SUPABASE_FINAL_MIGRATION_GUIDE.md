# JASETU – Final Supabase Migration Guide (`001`–`011`)

> **Important:** Do not assume a migration is applied merely because its file exists. Run the verification queries below in **Supabase Dashboard → SQL Editor** before applying pending migrations.

---

## 1. Migration Status & Dependency Order

| Order | File | Purpose | Dependencies | Status |
|---|---|---|---|---|
| 1 | `001_profiles_security.sql` | `profiles` RLS & column privileges | `public.profiles` table | **Assumed applied** *(not verified via `anon`)* |
| 2 | `002_core_tables.sql` | Core tables (`events`, `zones`, `facilities`, `volunteer_profiles`, `incidents`, `assignments`, `incident_updates`) | `public.profiles` | **Verified applied** *(live `anon` `42501`)* |
| 3 | `003_rls_security.sql` | Table RLS policies & role grants | `002` | **Verified applied** *(live `anon` `42501`)* |
| 4 | `004_admin_assign_volunteer.sql` | `admin_assign_volunteer` RPC | `002`, `003` | **Pending verification** |
| 5 | `005_volunteer_acknowledge.sql` | `volunteer_acknowledge_assignment` RPC | `002`, `003` | **Pending verification** |
| 6 | `006_volunteer_response.sql` | `volunteer_update_response_status` RPC | `002`, `003` | **Pending verification** |
| 7 | `007_public_incident_reporting.sql` | `report_public_incident` RPC (`anon` + `authenticated`) | `002`, `003` | **Verified applied** *(per user confirmation)* |
| 8 | `008_admin_profiles_select.sql` | `is_admin()` + Admin `SELECT` policy on `profiles` | `001` | **Requires manual application** |
| 9 | `009_public_pilgrim_read.sql` | `anon` `SELECT` on active `events`, `zones`, active `facilities` | `002`, `003` | **Requires manual application** |
| 10 | `010_notifications.sql` | `public.notifications` table + user-scoped RLS | `002` | **Requires manual application** |
| 11 | `011_notification_triggers.sql` | `SECURITY DEFINER` triggers on `incidents` & `assignments` | `002`, `010` | **Requires manual application** |

---

## 2. Manual Application Steps (Supabase SQL Editor)

Execute in exact order:
1. `jasetu backend/database/migrations/008_admin_profiles_select.sql`
2. `jasetu backend/database/migrations/009_public_pilgrim_read.sql`
3. `jasetu backend/database/migrations/010_notifications.sql`
4. `jasetu backend/database/migrations/011_notification_triggers.sql`

### Enable Realtime Publication
```sql
ALTER PUBLICATION supabase_realtime
ADD TABLE public.incidents, public.assignments, public.incident_updates, public.notifications;
```

---

## 3. Read-Only Verification Queries

```sql
-- 1. Verify tables
SELECT tablename
FROM pg_tables
WHERE schemaname = 'public'
ORDER BY tablename;

-- 2. Verify RPC & trigger functions
SELECT routine_name
FROM information_schema.routines
WHERE routine_schema = 'public'
  AND routine_type = 'FUNCTION'
ORDER BY routine_name;

-- 3. Verify triggers
SELECT trigger_name, event_object_table, action_timing, event_manipulation
FROM information_schema.triggers
WHERE trigger_schema = 'public'
ORDER BY event_object_table, trigger_name;

-- 4. Verify RLS policies
SELECT tablename, policyname, cmd, roles
FROM pg_policies
WHERE schemaname = 'public'
ORDER BY tablename, policyname;

-- 5. Verify Realtime publication
SELECT schemaname, tablename
FROM pg_publication_tables
WHERE pubname = 'supabase_realtime'
ORDER BY tablename;
```
