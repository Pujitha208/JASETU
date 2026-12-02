# JASETU Supabase Frontend Setup

This document describes the frontend Supabase client and authentication foundation. It does not implement authentication, incident CRUD, realtime, SQL, RLS, roles or database migrations.

## What is implemented

- `@supabase/supabase-js` is installed.
- `src/lib/supabase.js` provides a reusable client and readiness utility.
- Vite environment variables are used for configuration.
- Missing or invalid configuration returns a safe unreadiness state instead of crashing the app.
- The client is not imported by Auth, Incident, Admin, Volunteer or Pilgrim UI flows.
- `.env` patterns are ignored by Git except for `.env.example`.

## Authentication implementation

The existing `authService.js` and `AuthContext` now support:

- Email/password sign-in through Supabase Auth.
- Session restoration on application reload.
- Supabase auth state events to keep context state synchronized.
- Sign-out through Supabase Auth.
- Loading feedback while a session is restored.
- User-facing sign-in error categories for configuration and common authentication failures.

The frontend does not infer roles from the session. Protected routes remain authentication-gated only; role authorization is not implemented.

## What is not implemented

- Incident database operations.
- Assignment database operations.
- Realtime subscriptions.
- Database tables or migrations.
- RLS policies or role storage.
- Backend API contracts.
- Production database connectivity validation.

A real connectivity check is not possible or appropriate until the team agrees on a safe public query/health contract. No database table is queried by this foundation.

## Environment file

Copy `.env.example` to `.env` locally:

```text
VITE_SUPABASE_URL=
VITE_SUPABASE_ANON_KEY=
```

Fill the values only after obtaining them from the team's Supabase project.

Never put a service-role key in either variable.

## Supabase URL

In the Supabase project dashboard, use the project API URL for:

```text
VITE_SUPABASE_URL
```

It should be an HTTPS URL for a real deployed Supabase project.

## Public key

Use the Supabase publishable key when available, or the public anon key for projects that expose it, for:

```text
VITE_SUPABASE_ANON_KEY
```

The public key is browser-visible by design. It is not a substitute for RLS or backend authorization.

## Local development

1. Copy `.env.example` to `.env`.
2. Add only the project URL and public browser key.
3. Restart the Vite development server after changing environment variables.
4. Do not commit `.env` or print its values in logs.
5. Create a test user in Supabase Auth only if the team wants to validate sign-in manually.
6. Open `/login`, enter that account's email/password and verify redirect behavior.

Without environment values, sign-in reports that Supabase is not configured; it does not create a fake session.

Without environment values, the app uses its existing prototype behavior and no Supabase client is created.

## Readiness utility

`src/lib/supabase.js` exports:

- `SUPABASE_CONFIG` — trimmed URL/key values loaded from Vite environment variables.
- `getSupabaseReadiness()` — returns configuration availability and missing/invalid values.
- `getSupabaseClient()` — lazily creates and returns a browser Supabase client only when configuration is complete.

The readiness utility does not make network requests.

## Security

- The browser key is public and must be restricted through backend authorization/RLS.
- Never add a service-role key to `VITE_*` variables.
- Never commit `.env` or use it in deployment screenshots/logs.
- Protected-route checks remain UX controls until real authentication and server authorization agree.
- Frontend authentication guards are not backend security boundaries.
- Prototype incident/contact/location values must not be sent to Supabase until a contract and privacy policy are agreed.

## Before the next integration task

The team must agree:

1. Authentication provider and role storage.
2. Canonical incident fields and status values.
3. Assignment model and lifecycle.
4. Public and authenticated read/write permissions.
5. Pilgrim report creation and contact/location privacy.
6. Realtime scope and fallback behavior.
7. Environment and deployment configuration.

After these decisions, the next task can replace `authService.js` and the prototype incident/volunteer adapters without redesigning the UI.
