-- Connect Admin v1: content tables, access control and image storage.
--
-- Target: the shared Supabase project `africonnect-invoicing`.
-- This migration does not alter any invoicing table. It only reads
-- `public.employees` through the existing `public.is_admin()` function.
--
-- Apply once, e.g.:
--   supabase db query --remote -f supabase/migrations/20261127120000_connect_admin.sql
-- or paste it into the Supabase SQL editor. It runs in one transaction.

begin;

-- ─────────────────────────── Access ───────────────────────────
-- Who may manage website content. V1: employees with the `admin` role.
-- Change this one function to widen access later (e.g. a dedicated
-- allow-list table); every policy below goes through it.

create function public.can_manage_content()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.is_admin();
$$;

revoke execute on function public.can_manage_content() from public, anon;
grant execute on function public.can_manage_content() to authenticated;

create function public.content_touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

revoke execute on function public.content_touch_updated_at() from public, anon, authenticated;

-- ─────────────────────── Portfolio projects ───────────────────────

alter table public.portfolio_projects
  add column featured boolean not null default false,
  add column archived_at timestamptz,
  add column updated_at timestamptz not null default now(),
  -- Cover uploaded in Connect Admin (object path in the `content-images`
  -- bucket). `image_path` keeps the original path on the website.
  add column image_storage_path text;

create trigger portfolio_projects_touch_updated_at
  before update on public.portfolio_projects
  for each row execute function public.content_touch_updated_at();

-- Archived projects are never public, even if their flags are still on.
drop policy "Read published portfolio projects" on public.portfolio_projects;
create policy "Read published portfolio projects" on public.portfolio_projects
  for select to anon, authenticated
  using (is_published and archived_at is null and (show_on_africonnect or show_on_lumina_cube));

create policy "Content managers read portfolio projects" on public.portfolio_projects
  for select to authenticated
  using ((select public.can_manage_content()));
create policy "Content managers add portfolio projects" on public.portfolio_projects
  for insert to authenticated
  with check ((select public.can_manage_content()));
create policy "Content managers change portfolio projects" on public.portfolio_projects
  for update to authenticated
  using ((select public.can_manage_content()))
  with check ((select public.can_manage_content()));
create policy "Content managers delete portfolio projects" on public.portfolio_projects
  for delete to authenticated
  using ((select public.can_manage_content()));

grant insert, update, delete on table public.portfolio_projects to authenticated;

-- ─────────────────────────── Team members ───────────────────────────
-- Public website profiles. Not user accounts: no private or HR data.

create table public.team_members (
  id uuid primary key default gen_random_uuid(),
  full_name text not null check (length(btrim(full_name)) > 0),
  job_title text not null default '',
  department text not null default '',
  short_bio text not null default '',
  bio text not null default '',
  photo_storage_path text,
  photo_alt text not null default '',
  links jsonb not null default '{}'::jsonb check (jsonb_typeof(links) = 'object'),
  sort_order integer not null default 100,
  is_active boolean not null default true,
  show_on_website boolean not null default false,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger team_members_touch_updated_at
  before update on public.team_members
  for each row execute function public.content_touch_updated_at();

alter table public.team_members enable row level security;

create policy "Read public team members" on public.team_members
  for select to anon, authenticated
  using (is_active and show_on_website and archived_at is null);
create policy "Content managers read team members" on public.team_members
  for select to authenticated
  using ((select public.can_manage_content()));
create policy "Content managers add team members" on public.team_members
  for insert to authenticated
  with check ((select public.can_manage_content()));
create policy "Content managers change team members" on public.team_members
  for update to authenticated
  using ((select public.can_manage_content()))
  with check ((select public.can_manage_content()));
create policy "Content managers delete team members" on public.team_members
  for delete to authenticated
  using ((select public.can_manage_content()));

revoke all on table public.team_members from anon, authenticated;
grant select on table public.team_members to anon;
grant select, insert, update, delete on table public.team_members to authenticated;

-- ─────────────────────────── Services ───────────────────────────

create table public.services (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(btrim(name)) > 0),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  category text not null check (category in ('websites', 'brand', 'print', 'business')),
  icon text not null default 'globe',
  short_description text not null default '',
  description text not null default '',
  features text[] not null default '{}',
  image_storage_path text,
  image_alt text not null default '',
  pricing_model text not null default 'quote_only'
    check (pricing_model in ('quote_only', 'starting_from', 'fixed')),
  price numeric(12, 2) check (price >= 0),
  price_unit text not null default '',
  currency text not null default 'ZAR' check (currency = 'ZAR'),
  packages jsonb not null default '[]'::jsonb check (jsonb_typeof(packages) = 'array'),
  sort_order integer not null default 100,
  is_active boolean not null default true,
  show_on_website boolean not null default false,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint services_price_required check (pricing_model = 'quote_only' or price is not null)
);

create trigger services_touch_updated_at
  before update on public.services
  for each row execute function public.content_touch_updated_at();

alter table public.services enable row level security;

create policy "Read public services" on public.services
  for select to anon, authenticated
  using (is_active and show_on_website and archived_at is null);
create policy "Content managers read services" on public.services
  for select to authenticated
  using ((select public.can_manage_content()));
create policy "Content managers add services" on public.services
  for insert to authenticated
  with check ((select public.can_manage_content()));
create policy "Content managers change services" on public.services
  for update to authenticated
  using ((select public.can_manage_content()))
  with check ((select public.can_manage_content()));
create policy "Content managers delete services" on public.services
  for delete to authenticated
  using ((select public.can_manage_content()));

revoke all on table public.services from anon, authenticated;
grant select on table public.services to anon;
grant select, insert, update, delete on table public.services to authenticated;

-- ─────────────────────────── Images ───────────────────────────
-- Public bucket: the websites load images by public URL. Only content
-- managers can add, replace or delete files.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('content-images', 'content-images', true, 5242880,
        array['image/jpeg', 'image/png', 'image/webp']);

create policy "Content managers read content images" on storage.objects
  for select to authenticated
  using (bucket_id = 'content-images' and (select public.can_manage_content()));
create policy "Content managers add content images" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'content-images' and (select public.can_manage_content()));
create policy "Content managers change content images" on storage.objects
  for update to authenticated
  using (bucket_id = 'content-images' and (select public.can_manage_content()))
  with check (bucket_id = 'content-images' and (select public.can_manage_content()));
create policy "Content managers delete content images" on storage.objects
  for delete to authenticated
  using (bucket_id = 'content-images' and (select public.can_manage_content()));

commit;
