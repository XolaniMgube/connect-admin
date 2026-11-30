# Connect Admin v1.0.0

Internal content admin for **AfriConnect Solutions**. Staff use it to manage public website content (portfolio projects, team profiles, and services and pricing) without editing website code. It will be launched from **Connect Hub**.

Data lives in the shared Supabase project **`africonnect-invoicing`**. Sign-in uses the same Supabase Auth accounts as the invoicing app.

## Getting started

```bash
cp .env.example .env.local   # fill in the Supabase URL and publishable key
npm install
npm run dev                  # http://localhost:3000 → /portfolio (sign-in required)
```

The database objects Connect Admin needs come from one migration. Apply it once before the first sign-in (see [Database](#database)).

Checks:

```bash
npm run lint
npx tsc --noEmit
npm run build && npm start
```

Stack: Next.js 16 (App Router, Cache Components), React 19, TypeScript (strict), Tailwind CSS v4, shadcn/ui (Radix), lucide-react, React Hook Form + Zod, Sonner, `@supabase/ssr` + `@supabase/supabase-js`.

## Routes

| Route | Purpose |
| --- | --- |
| `/` | Redirects to `/portfolio` |
| `/login` | Sign in (email and password) |
| `/portfolio` | Project list: table or grid, search, filters (service, status, website, year), sort |
| `/portfolio/new`, `/portfolio/[id]/edit` | Create or edit a project |
| `/team` | Team profiles: grid or table, search, filters (department, status, website), sort |
| `/team/new`, `/team/[id]/edit` | Create or edit a profile |
| `/services` | Services & pricing: search, filters (category, status), sort |
| `/services/new`, `/services/[id]/edit` | Create or edit a service |

## Authentication and access

- Staff sign in with their existing Supabase Auth account (email and password).
- Only accounts allowed by `public.can_manage_content()` get in. In V1 that means employees with the `admin` role in `public.employees`, the same role the invoicing app uses. Anyone else is signed out with a "no access" message.
- To widen access later, change that one function (e.g. point it at a dedicated allow-list table). Every policy goes through it.
- There is no self-service password reset in Connect Admin. Admins reset passwords in the Supabase dashboard.
- Signing out ends the session in this browser only.

**The app's sign-in screen is not the security boundary.** The browser talks to Supabase directly with the publishable key, so Row Level Security decides what each user can read or change:

| Who | Can read | Can change |
| --- | --- | --- |
| Public (anon key, e.g. the websites) | Published, non-archived projects switched on for a site. Active team members and services shown on the website | Nothing |
| Signed-in content managers | Everything in the three content tables | Everything, plus images in `content-images` |
| Other signed-in users | Same as public | Nothing |

The website switches (`show_on_africonnect`, `show_on_website`, …) are display flags. The RLS read policies apply them, but they are not a substitute for access control.

## Features

**Portfolio**
- Create, edit, duplicate, archive or restore, and permanently delete (with confirmation). Archiving is the default, also unpublishes, and can be undone from the toast.
- Inline publish switch. **Global published status is separate from the per-site switches** (AfriConnect, Lumina Cube). A project appears on a site only when it is published, not archived, and that site is switched on.
- Preview before publishing, including unsaved form changes.
- Unique slugs: generated from the name, editable, checked in the form and enforced by the database.
- Cover image upload with required alt text. Projects without an uploaded image use the gradient and label fallback, as on the website. Original `/portfolio/...` paths from the website are kept as references and never loaded here. Missing images fall back to the gradient instead of showing a broken image.

**Team**
- Public profiles only: name, job title, department, short and full bio, photo, social links, display order, active and website visibility.
- Profiles are not user accounts. There are no fields for contact details, ID numbers, HR data or credentials.

**Services & Pricing**
- Name, slug, category, icon, short and full description, features, image, display order, active and website visibility.
- Pricing type: `quote_only`, `starting_from` or `fixed`, with an optional unit. Amounts are ZAR, formatted with `en-ZA` (e.g. `R 1 500`). The database requires an amount unless the service is quote only.
- Optional package tiers with description, inclusions and price (empty means on quote).

**Across the app**
- Responsive layout: collapsible sidebar on desktop, drawer navigation on mobile, filter sheet on phones, sticky save bar on mobile forms.
- Unsaved-change protection on every form, including sign-out.
- Validation messages, success and error toasts, empty, error and not-found states.

## Database

Migration: [`supabase/migrations/20261127120000_connect_admin.sql`](supabase/migrations/20261127120000_connect_admin.sql). It runs in a single transaction and **does not alter any invoicing table**. It reads `public.employees` only through the existing `public.is_admin()`.

It adds:

- `public.can_manage_content()`: the access check used by every policy.
- `portfolio_projects` columns: `featured`, `archived_at`, `updated_at` (kept current by a trigger) and `image_storage_path` (the uploaded cover). The public read policy now also excludes archived projects. Write policies are for content managers only.
- `public.team_members` and `public.services` tables, with RLS.
- A public Storage bucket `content-images` (JPEG, PNG or WebP, 5 MB max), with upload, replace and delete policies for content managers only.

The production project doesn't track migrations, because the invoicing schema was applied as plain SQL. Apply this file the same way, once:

```bash
# from a directory linked to the project (e.g. africonnect-invoicing):
npx supabase db query --remote -f "../connect-admin/supabase/migrations/20261127120000_connect_admin.sql"
```

Or paste it into the Supabase SQL editor. Until it is applied, sign-in shows "Connect Admin's database setup hasn't been applied yet."

`supabase/seed/portfolio-projects.json` is the original portfolio data. It is already in production and kept only for reference.

## Data access

```
src/lib/supabase/client.ts                 Browser Supabase client (publishable key)
src/lib/supabase/errors.ts                 Database, storage and sign-in error messages
src/lib/repositories/types.ts              Repository<T> interface
src/lib/repositories/supabase-collection.ts SupabaseCollection: a table as a subscribable collection
src/lib/repositories/index.ts              portfolio / team / service repositories (+ row normalisation)
src/lib/storage/image-store.ts             Uploads, copies and deletes in the content-images bucket
src/hooks/use-collection.ts                useSyncExternalStore binding for components
src/components/auth/                       AuthProvider, AuthGate, LoginForm
```

- Each collection loads once, applies writes locally from the row Supabase returns, and reloads when the tab regains focus after 30 seconds, so other editors' changes show up.
- A new image is uploaded only when the form is saved. If the save then fails, the upload is deleted. A replaced or removed image is deleted after a successful save, and deleting a record also deletes its image.
- Images are stored as `portfolio/<uuid>.<ext>`, `team/…` or `services/…`. The websites load them by public URL.

## Known limitations

- If two people edit the same record at the same time, the last save wins.
- Changes from other editors appear on focus or reload, not live.
- Nothing is pushed to the live websites. They need to read these tables (and `image_storage_path` from the `content-images` bucket) to show the content.

## Deferred to later versions

- Dashboard or overview page
- Shared media library (V1 uploads one image per record)
- Website and business settings
- Activity history, testimonials, enquiries, website content pages
- Roles beyond "can manage content", and Connect Hub single sign-on
- Portfolio gallery images (beyond a single cover)
