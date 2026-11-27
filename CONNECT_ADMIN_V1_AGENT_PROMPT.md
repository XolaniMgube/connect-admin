# CONNECT ADMIN — IMPLEMENTATION BRIEF FOR VS CODE AGENT

You are my senior Next.js engineer, product designer, and UX engineer. **Act on this repository and implement the complete first-pass frontend MVP**, not just a plan or a series of suggestions. Work incrementally, and leave the project buildable and runnable. If you encounter a minor ambiguity, choose a sensible solution consistent with the requirements below and document your assumption.

## 1. Product and context

Build **Connect Admin v1.0.0**, the official internal content-management portal for **AfriConnect Solutions** (South African business). It will eventually be launched from **Connect Hub**, a separate app launcher that also links to AfriConnect's Point of Sale and Invoicing apps.

The primary purpose is to let staff manage public website content **without editing website code**:
- Portfolio / projects, including publishing to the **AfriConnect** website and optionally the **Lumina Cube** website.
- Team member public profiles (name, job title, department, photo, short biography, socials, visibility).
- Services and pricing, including packages, descriptions, pricing style and visibility.
- Reusable public-facing images/media, and basic website/contact settings.

**THIS PHASE IS FRONTEND / MOCK-DATA ONLY.** Do not connect to Supabase, production databases, storage providers, email services, or real authentication. No environment variables, service keys, real logins, API route mutations, or schema migrations. Later we'll connect to the existing Supabase project `africonnect-invoicing`. Keep the code ready for that migration through typed models and a repository/data-access abstraction.

Data edits must actually work locally and persist across reloads, using browser-local persistence. Clearly label this as **Demo / Local data**; it is not synchronized or secure. Do not represent mock authentication as a security boundary.

## 2. Tech stack

This repository was bootstrapped with Next.js App Router, TypeScript, Tailwind CSS, ESLint and an `src/` directory, and `shadcn/ui` was initialized. Preserve that setup and follow the currently installed versions and conventions. Use:
- Next.js App Router; TypeScript strict and clean.
- Tailwind for styling; CSS variables for design tokens.
- shadcn/ui components for accessible primitives; install only those needed via the shadcn CLI.
- lucide-react for a consistent icon family.
- React Hook Form + Zod for robust form validation if useful.
- Recharts only if helpful for small, meaningful charts; never manufacture financial/traffic analytics.
- Client-side persistence: typed async repository backed by localStorage for textual records and IndexedDB for local image blobs (e.g. `idb`). Seed only if there is no previously stored data. Do not fill localStorage with large image base64 strings.
- Client components for interactive modules; server components/layouts where appropriate. Avoid unnecessary global state libraries.
- No fake API calls or simulated network loading that can be mistaken for real connections.

## 3. Visual design system — match Connect Hub

The existing Africonnect internal-app aesthetic is premium, professional, restrained, and recognizably branded, **not** a stock monochrome admin template.

Approximate visual tokens (adjust subtly for accessibility and visual quality):
- Primary forest green: `#123C2A` (headers, active elements, brand moments)
- Darker forest: `#0F2D20`
- Lime accent: `#C4EF72` (small highlights and selected states, not body text on white)
- Off-white canvas: `#F7F9F4`
- White cards: `#FFFFFF`
- Sage borders: `#D7E3D2`
- Main text: `#152B20`
- Secondary text: `#647469`

Create a CSS-based logo/wordmark placeholder reading **AfriConnect Solutions** until official logo artwork is supplied. Avoid inventing a final company logo. Typography should use a clean, modern sans-serif (e.g. Geist or Inter). Use consistently spaced, rounded 12–18px surfaces with subtle borders and minimal shadows. Header buttons, forms and cards should feel polished and deliberate. Large hero banners can use a subtle geometric lime grid / connected diamond motif from Connect Hub, but don't repeat a huge banner on every working screen.

Layout: responsive desktop dashboard with **left sidebar**, top toolbar, page header and content area. Collapsible sidebar on desktop, drawer navigation on mobile, breadcrumbs when appropriate, search affordances, profile/avatar placeholder, and a discreet Demo / Local Data indicator. Use tasteful iconography, meaningful empty states and polished dialogs/sheets. Design responsive layouts for desktop, tablet and mobile. Provide keyboard/focus-visible states, accessible contrast, semantic labels, and responsive tables.

## 4. Navigation and routes

Create fully usable routes (redirect `/` to `/dashboard`):
- `/dashboard`: Overview
- `/portfolio`: Portfolio list (table/grid toggle)
- `/portfolio/new`: Create project
- `/portfolio/[id]/edit`: Edit project
- `/team`: Employee profiles
- `/team/new` and `/team/[id]/edit` (or equivalent consistent UI)
- `/services`: Services and pricing
- `/services/new` and `/services/[id]/edit` (or equivalent consistent UI)
- `/media`: Media library
- `/settings`: Website and business public-content settings

Use a clear nav grouping: **Overview**, **Content** (Portfolio, Team, Services, Media), **Configuration** (Website Settings). Put a small About / version label in the sidebar footer: `Connect Admin v1.0.0`. Do not create dead links to future features. Future features (Testimonials, Enquiries, Website Content, Activity History) may appear as a compact “Planned” area or in a roadmap in README, but not as fake working routes.

## 5. Module specifications

### Dashboard
Use real counts computed from the current local mock repository: projects, drafts/published, team profiles visible/hidden, services active/inactive, media files. Show **recent local edit activity**, based on actual edits made in the browser, not fabricated visitors/revenue/analytics. Include quick action buttons: Add Project, Add Team Member, Add Service, Upload Media. A useful `Recently updated` list links to actual items. Show empty states when needed.

### Portfolio (highest priority)
Full CRUD with useful workflows:
- Search by project name; filter by service category, published/draft state, year, and website visibility.
- Table/list and visually rich grid views; thumbnail + gradient fallback if an image is unavailable.
- Create, edit, duplicate, archive/restore, and **permanently delete** with explicit confirmation.
- Preview before publishing, inline publish/unpublish switch, display order, and featured toggle (featured can remain mock-only until schema updated).
- A project can be published on the AfriConnect website, Lumina Cube, or both; keep **global published status** separate from per-site switches. Explain via UI hints that visibility flags control display, not privacy of published records.
- Project form fields MUST reflect our existing portfolio model and eventual Supabase `public.portfolio_projects` table:
  `id`, `name`, `slug` (unique; generated but editable), `service` (`websites`, `brand`, `print`, `business`), `category`, `label`, `gradient_from`, `gradient_to`, `image_path` (or associated local media reference), `image_alt`, `project_year`, `blurb`, `project_url`, `summary`, `scope` (repeatable string list), `also_delivered` (repeatable nested items), `sort_order`, `is_published`, `show_on_africonnect`, `show_on_lumina_cube`, `created_at`.
- Optional frontend-only additional properties (gallery image IDs, featured, archived_at, updated_at) are fine but **document them as pending DB schema additions**; don't falsely imply they exist in production.
- Image picker from Media Library plus direct upload with preview, alt text and removable gallery images; handle missing `/portfolio/...` original paths gracefully.
- Validation, unsaved-change warning, success/error toast and working cancel/return navigation. Archive is the default destructive path; permanent deletion always requires confirmation.

**Seed data:** I will place `connect-admin-portfolio-seed.json` in the repository root or `src/data/`. Locate and load that JSON if present; it contains 19 entries based on our actual `PORTFOLIO_ARCHIVE`. Preserve the original names, slugs, descriptions, category and ordering. The entries start as **drafts**, with both website visibility switches off. The original relative image paths are references only and may not exist in this new app: use designed gradient fallbacks, never broken-image icons. Do not fabricate final URL replacements for `example.com` placeholders.

### Team profiles
- List/card view, search, sort and filters for department, active status and website visibility.
- Create, edit, archive/delete confirmation; profile fields: id, full name, role/job title, department, short bio, longer bio, display picture (from Media Library), professional/social links, display order, active status and `show_on_website`.
- At least 3 clearly labeled **sample team profiles**, no fictional real employee identities or fabricated real biographical claims.
- Public-facing employee profiles are **not** user accounts. No salaries, addresses, ID numbers, HR documentation, admin privileges or employee authentication data in this module.

### Services and pricing
- Searchable list/cards with category and active-status filters.
- Create/edit/archive services with name, category, icon, short/long description, optional feature/inclusions checklist, image, display order and website visibility.
- Pricing options: `fixed`, `starting_from`, `quote_only`; optionally a unit, currency `ZAR`, published price and one or more package tiers (title, short description, inclusions, value).
- Format amounts using `en-ZA`, ZAR/R conventions. No invented prices presented as real Africonnect prices. Seed demonstrative service entries as explicitly **sample/draft** with quote-only or placeholder prices.
- No invoicing integration at this stage; the existing invoicing app remains separate.

### Media library
- Working select/upload via drag and drop or file-picker, preview thumbnails, search/filter by type and date, reusable selection dialog in forms.
- Persist image Blobs with IndexedDB, structured metadata separately. Use browser-created preview URLs when loaded; revoke object URLs appropriately. Images should survive a refresh in the same browser/device.
- Validate MIME type (JPEG, PNG, WebP; optionally SVG only if safely handled) and file-size limits, show friendly errors. Support rename, alt text, replace, delete. Block deletion or clearly warn if an image is referenced by published content. Include storage-usage estimate **for local demo media only**, not Supabase quotas.
- This is *not* real Supabase Storage; say so clearly.

### Website settings
- Editable AfriConnect public business settings: company display name, tagline, short public introduction, contact email, phone, general location, social media links, website URL; optional color/brand settings where useful.
- Functional save/reset with local persistence and validation.
- No controls for production DNS, domain configuration or real website publishing in this phase.

## 6. Architecture / folder conventions

Use a maintainable structure, for example:
```
src/
  app/(admin)/dashboard/page.tsx
  app/(admin)/portfolio/...etc
  components/layout/
  components/dashboard/
  components/portfolio/
  components/team/
  components/services/
  components/media/
  components/ui/
  lib/repositories/
  lib/storage/
  lib/validation/
  lib/utils/
  types/
  data/
```
Use a shared layout and sidebar, reusable form fields, status badges, table actions, filters, image picker, confirmation dialogs and empty states. Keep schema-shaped types separate from UI view models where necessary. Use repository interfaces so Supabase can later replace the mock implementation without rewriting page components.

## 7. Design / engineering quality bar

- Prioritize the feeling of a usable real product: coherent navigation, responsive layout, good density, deliberate whitespace, trustworthy copy, and clear status feedback.
- No placeholder-only pages, dead Save buttons, simulated successful uploads, or broken routes.
- No real cloud writes; every mock mutation is honest and browser-local.
- No hardcoded dashboards with numbers inconsistent with the current stored dataset.
- Robust input validation, deduplicated slugs, accessible modals, confirmation for destructive actions, and helpful empty/loading/error states.
- Ensure the `npm run lint`, `npx tsc --noEmit`, and `npm run build` commands pass. Fix errors, do not suppress them with broad `any`, blanket eslint-disable or `@ts-ignore`.
- Create README with setup, features, routes, mock storage design, sample reset process, known limitations, and **Phase 2 Supabase integration plan**. Mention `portfolio_projects` is in the same existing Supabase project as the invoicing app, but must have its own secure RLS and admin authorization when connected. Don't edit invoicing tables.
- In README note that website visibility is not a substitute for row access controls; when real Supabase is connected, use publishable keys for read-only public content, secure writes with Supabase Auth + RLS, and keep service-role/secret keys server-only.

## 8. Execution order and deliverables

Implement in this order (but do not stop at design-only):
1. Inspect the scaffold, install needed components/libraries, set theme tokens and app-shell layout.
2. Create typed data models, seed loader, browser-local repository and media storage helpers.
3. Build dashboard and complete portfolio CRUD flows first.
4. Build team, services/pricing, media, and website settings management.
5. Polish mobile/responsive behavior, dialogs, validation, error/toast/empty states and light accessibility.
6. Run lint, type check and production build. Repair all issues.
7. Summarize built routes, commands to launch, demo data/reset instructions, and anything intentionally deferred.

**Do the implementation now.** Create/edit the files in this repository. Do not reply with only architecture or ask me to write files for you. Where details are missing, choose high-quality defaults while keeping the intent and scope above.
