# PeopleCore HR

An HR management SaaS built with Next.js (App Router), TypeScript, Tailwind CSS, and Supabase
(Auth, Storage, Postgres with Row Level Security).

## Prerequisites

- Node.js 20+
- A Supabase project (URL, publishable key, and service-role key)

## Local setup

1. Install dependencies:

   ```bash
   npm install
   ```

2. Copy the environment template and fill in your Supabase project credentials:

   ```bash
   cp .env.example .env.local
   ```

   | Variable | Description |
   | --- | --- |
   | `NEXT_PUBLIC_APP_URL` | Base URL of the app, e.g. `http://localhost:3000` — also used as the base for password-reset email links |
   | `NEXT_PUBLIC_APP_NAME` | Display name shown in the header and page titles |
   | `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL |
   | `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Supabase publishable (anon) key — safe for the browser |
   | `SUPABASE_SERVICE_ROLE_KEY` | Supabase service-role key — **server-only**, never exposed to the browser |
   | `SUPABASE_STORAGE_BUCKET` | Storage bucket used for private employee documents (not yet wired up — reserved for a later task) |

   Environment variables are validated with Zod at the point of use (each `src/lib/supabase/*`
   client, `src/scripts/createUser.ts`) rather than in one shared module, so a missing/malformed
   variable fails fast with a clear error the first time it's needed.

3. Apply the database migrations, in order, in your Supabase project's SQL editor:
   - `supabase/migrations/0001_auth_organizations_rbac.sql` — `organizations`, `user_profiles`,
     `organization_memberships`, `audit_logs`, RLS policies, and the `is_org_member` /
     `has_org_role` helper functions.
   - `supabase/migrations/0002_organization_settings.sql` — `departments`, `job_titles`,
     `locations` (+ RLS), broadens the `organizations` update policy to Admin **and** HR, and
     provisions the public `organization-logos` Storage bucket (+ its own RLS policies) for
     company logo uploads.

   `schemaPolicies.sql` at the repo root is a superset covering the rest of the HR domain
   (employees, leave, attendance, onboarding, ...) for later tasks — both are idempotent and safe
   to run together.

4. Create the first organization and Admin user (prompts interactively — nothing is read from env
   vars or hardcoded):

   ```bash
   npm run create-user
   ```

   You'll be asked for an organization name, admin email, and admin password (input hidden).
   Re-running with the same organization name is a no-op (it checks for an existing org first).
   Departments, job titles, and locations aren't seeded — create them from Settings after signing in.

5. Run the dev server:

   ```bash
   npm run dev
   ```

   Open [http://localhost:3000](http://localhost:3000) and sign in at `/login` with the admin
   credentials from step 4. The root route redirects to `/dashboard`, which — like every route
   under the authenticated app shell — requires a signed-in user with an active organization
   membership.

## Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the development server |
| `npm run build` | Production build |
| `npm run start` | Serve a production build |
| `npm run lint` | ESLint |
| `npm run typecheck` | TypeScript project-wide type checking (`tsc --noEmit`) |
| `npm run create-user` | Interactively create the first organization + Admin membership |

## Project structure

See [CLAUDE.md](CLAUDE.md) for the full target project structure, coding rules, and UI/design
system conventions ([DESIGN.md](DESIGN.md)). At a glance:

- `src/app/(auth)` — login, forgot-password, reset-password (redirect to `/dashboard` if already
  signed in, except reset-password which requires the freshly-authenticated recovery session from
  the emailed link)
- `src/app/auth/callback` — Route Handler that exchanges a Supabase auth code (from the
  password-reset email link) for a session
- `src/app/(app)` — the authenticated application (dashboard, people, time off, attendance,
  onboarding, reports, settings), wrapped in the shared sidebar/header layout. Its `layout.tsx`
  calls `requireOrganizationMembership()`, so every nested route is protected; `people`,
  `onboarding`, `reports`, and `settings` (+ its `company`/`departments`/`job-titles`/`locations`
  sub-pages) additionally call `requirePermission(...)` with the matching policy function so
  direct URL access respects role, not just nav visibility
- `src/app/(app)/settings` — company profile (incl. logo upload), and CRUD + deactivate/reactivate
  management for departments, job titles, and locations. Admin and HR only
- `src/app/unauthorized` — shown to authenticated users with no active membership, or without the
  role required for a page
- `src/actions` — Server Actions for mutations: `auth.ts` (login/logout/forgot-password/reset-password),
  `organization.ts` (company settings + logo upload), `departments.ts`, `job-titles.ts`, `locations.ts`
- `src/components` — `layout/` (shell, sidebar, header, `SessionProvider`) and `shared/`
  (cross-feature UI: `PageHeader`, `EmptyState`, `ErrorState`, `LoadingSkeleton`, `StatusBadge`,
  `ConfirmDialog`, `FormField`, `PermissionGuard`, `FileUploader`, `DepartmentSelector`,
  `JobTitleSelector`, `LocationSelector` — the latter three only ever return *active* records)
- `src/lib/supabase` — browser, server, middleware, and admin Supabase clients, each generic over
  `src/types/database.ts`
- `src/lib/auth` — `getCurrentUser`, `getCurrentMembership`, and the `requireAuthenticatedUser` /
  `requireOrganizationMembership` / `requireRole` / `requirePermission` guards
- `src/utils/permissions` — `canManageEmployees`, `canManageLeave`, `canViewReports`,
  `canAccessSettings` (Admin + HR)
- `src/lib/audit` — `recordAuditLog`, used by the auth actions and all settings mutations
- `src/types` / `src/enums` — shared TypeScript types and enum-like unions
- `supabase/migrations` — SQL migrations
- `src/scripts/createUser.ts` — the controlled organization + Admin user creation process from
  step 4 above

## Current limitations

- No self-service signup — users are provisioned only via `npm run create-user` (or, in the future,
  an invitations flow). `accept-invite` isn't built yet.
- One active membership per user is assumed; the header's organization switcher is still a
  disabled placeholder.
- People, Time Off, Attendance, Onboarding, and Reports are still placeholders beyond their
  auth/role guards. Settings (company, departments, job titles, locations) is fully implemented.
- Country is a plain 2-letter code field (no country-name picker); timezone uses a native `<select>`
  populated from `Intl.supportedValuesOf("timeZone")`.
- `departments.department_head_employee_id` has no FK constraint yet (the `employees` table
  doesn't exist until a later task); add it then, per the note in
  `supabase/migrations/0002_organization_settings.sql`.
