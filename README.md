# Connect Admin v1.0.0

Internal content admin for **AfriConnect Solutions**. Staff use it to manage public website content (portfolio projects, team profiles, and services and pricing) without editing website code. It will be launched from **Connect Hub**.

> **V1 is a frontend demo.** All data is stored in the current browser (localStorage and IndexedDB). Nothing is sent to Supabase or the live websites. There is no authentication. The "Demo · Local data" indicator in the top bar says this in the app.

## Getting started

```bash
npm install
npm run dev        # http://localhost:3000 → redirects to /portfolio
```

Checks:

```bash
npm run lint
npx tsc --noEmit
npm run build && npm start
```

Stack: Next.js 16 (App Router, Cache Components), React 19, TypeScript (strict), Tailwind CSS v4, shadcn/ui (Radix), lucide-react, React Hook Form + Zod, Sonner.

## Routes

| Route | Purpose |
| --- | --- |
| `/` | Redirects to `/portfolio` |
| `/portfolio` | Project list: table or grid, search, filters (service, status, website, year), sort |
| `/portfolio/new` | Create a project |
| `/portfolio/[id]/edit` | Edit a project |
| `/team` | Team profiles: grid or table, search, filters (department, status, website), sort |
| `/team/new`, `/team/[id]/edit` | Create or edit a profile |
| `/services` | Services & pricing: search, filters (category, status), sort |
| `/services/new`, `/services/[id]/edit` | Create or edit a service |

## Features

**Portfolio**
- Create, edit, duplicate, archive or restore, and permanently delete (with confirmation). Archiving is the default and can be undone from the toast.
- Inline publish switch. **Global published status is separate from the per-site switches** (AfriConnect, Lumina Cube). A project appears on a site only when it is published *and* that site is switched on.
- Preview before publishing, including unsaved form changes.
- Unique slugs: generated from the name, editable, and checked against every project, including archived ones.
- Cover image upload with required alt text. Projects without an image use the gradient and label fallback, as on the website. Original `/portfolio/...` paths from the website are kept as references and never loaded here, so there are no broken images.
- Editable scope list and "also delivered" items, display order, and featured flag.

**Team**
- Public profiles only: name, job title, department, short and full bio, photo, social links, display order, active and website visibility.
- Three clearly labelled **Sample** profiles. They are not real people. The Sample label is removed once a profile is edited and saved.
- Profiles are not user accounts. The form deliberately has no fields for contact details, ID numbers, HR data or credentials.

**Services & Pricing**
- Name, slug, category, icon, short and full description, features, image, display order, active and website visibility.
- Pricing type: `quote_only`, `starting_from` or `fixed`, with an optional unit. Amounts are ZAR, formatted with `en-ZA` (e.g. `R 1 500`).
- Optional package tiers with description, inclusions and price (empty means on quote).
- Seeded entries are **Sample** and quote-only. No real AfriConnect prices are included.

**Across the app**
- Responsive layout: collapsible sidebar on desktop, drawer navigation on mobile, filter sheet on phones, sticky save bar on mobile forms.
- Unsaved-change protection on every form (in-app navigation and browser unload).
- Validation messages on every field, success and error toasts, empty and not-found states.

## Local storage design

```
src/lib/repositories/types.ts      Repository<T> interface (async CRUD + subscribe)
src/lib/storage/local-collection.ts LocalCollection: localStorage-backed Repository
src/lib/storage/image-store.ts      IndexedDB blob store for images
src/lib/repositories/index.ts       portfolio / team / service repositories + resetLocalData()
src/hooks/use-collection.ts         useSyncExternalStore binding for components
src/data/                           Seed data (portfolio JSON + sample team and services)
```

- Text records are stored as versioned JSON under the `connect-admin:portfolio`, `connect-admin:team` and `connect-admin:services` localStorage keys. They are seeded only when the key is empty.
- Images are stored as Blobs in the IndexedDB database `connect-admin` (store `images`). Records keep only the image id, so no base64 goes into localStorage. Accepted formats are JPEG, PNG and WebP, up to 5 MB each.
- A new image is written only when the form is saved. A replaced or removed image is deleted after the save, and deleting a record also deletes its image.
- Open tabs stay in sync through the `storage` event.

### Resetting demo data

Use **Demo · Local data → Reset to sample data** in the top bar. This restores all three modules to the seed data and clears local images. You can also clear site data for the origin in the browser's developer tools.

## Schema notes

`PortfolioProject` follows `public.portfolio_projects`. These **frontend-only fields are pending schema additions** and do not exist in production yet:

| Field | Purpose |
| --- | --- |
| `featured` | Featured flag |
| `archived_at` | Soft archive |
| `updated_at` | Last edit time |
| `image_id` | Locally uploaded cover (becomes a Storage object path) |

Team members and services have no production tables yet. Their types in `src/types/` are proposals.

## Known limitations

- Data is per-browser and per-device. It is not shared, synced, backed up or secure.
- No authentication or roles. Anyone with the URL can use the app.
- Nothing is published to the live websites.
- Browser storage limits apply, and clearing site data removes everything.

## Deferred to later versions

These were intentionally left out of V1 to keep it minimal:

- Dashboard or overview page
- Shared media library (V1 uploads images per record)
- Website and business settings
- Activity history, testimonials, enquiries, website content pages
- Authentication, roles and Connect Hub single sign-on
- Portfolio gallery images (beyond a single cover)

## Phase 2: Supabase integration plan

The target is the existing Supabase project **`africonnect-invoicing`**.

1. **Schema.** Add the pending portfolio columns above. Create `team_members` and `services` tables (packages as `jsonb` or a child table) from the types in `src/types/`. **Do not modify the invoicing tables.** `portfolio_projects` shares the project with the invoicing app but needs its own RLS policies and admin authorization.
2. **Auth.** Use Supabase Auth for staff sign-in, with an explicit admin role or allow-list checked in RLS.
3. **RLS.**
   - Public websites read only through the publishable (anon) key, with policies such as `is_published = true AND archived_at IS NULL` (plus the per-site flag).
   - Writes are allowed only for authenticated admins.
   - **The website visibility switches are display flags, not access control.** Row Level Security must enforce what is public.
4. **Keys.** Use the publishable key in the browser. Service-role or secret keys stay server-only (Route Handlers or Server Actions) and are never exposed to client code or `NEXT_PUBLIC_*` variables.
5. **Images.** Move to Supabase Storage buckets with matching policies. Replace `imageStore` and `image_id` with storage paths.
6. **Data access.** Implement `Repository<T>` (`src/lib/repositories/types.ts`) with Supabase, and swap the exports in `src/lib/repositories/index.ts`. Update `useCollection` to fetch and subscribe (e.g. via Realtime or refetch on mutation). Page components need no structural changes.
7. **Migration.** Import the 19 seed projects (as drafts) if they are not already in the table, and discard the sample team profiles and services.
# connect-admin
