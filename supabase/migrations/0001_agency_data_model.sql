-- Billable: core data model (agencies, people, invites, lessons, assignments, progress)
-- Run this once in the Supabase SQL Editor for your project.

create extension if not exists pgcrypto;

-- =========================================================
-- TABLES
-- =========================================================

create table public.agencies (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  created_at timestamptz not null default now()
);

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  agency_id uuid references public.agencies (id) on delete set null,
  role text check (role in ('owner', 'member')),
  full_name text,
  job_title text,
  created_at timestamptz not null default now()
);
create index profiles_agency_id_idx on public.profiles (agency_id);

create table public.agency_invites (
  id uuid primary key default gen_random_uuid(),
  agency_id uuid not null references public.agencies (id) on delete cascade,
  email text,
  token text not null unique default encode(gen_random_bytes(16), 'hex'),
  role text not null default 'member' check (role in ('owner', 'member')),
  invited_by uuid references public.profiles (id) on delete set null,
  status text not null default 'pending' check (status in ('pending', 'accepted', 'revoked')),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default (now() + interval '14 days')
);
create index agency_invites_agency_id_idx on public.agency_invites (agency_id);

create table public.lessons (
  id text primary key, -- slug, e.g. 'cv-screening'
  title text not null,
  description text,
  category text,
  kind text check (kind in ('training', 'workflow', 'prompt')),
  est_minutes int,
  time_saved_label text,
  is_published boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.lesson_assignments (
  id uuid primary key default gen_random_uuid(),
  agency_id uuid not null references public.agencies (id) on delete cascade,
  lesson_id text not null references public.lessons (id) on delete cascade,
  assigned_to uuid not null references public.profiles (id) on delete cascade,
  assigned_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  unique (lesson_id, assigned_to)
);
create index lesson_assignments_agency_id_idx on public.lesson_assignments (agency_id);
create index lesson_assignments_assigned_to_idx on public.lesson_assignments (assigned_to);

create table public.lesson_progress (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  lesson_id text not null references public.lessons (id) on delete cascade,
  status text not null default 'not_started' check (status in ('not_started', 'in_progress', 'done')),
  current_step int,
  started_at timestamptz,
  completed_at timestamptz,
  updated_at timestamptz not null default now(),
  unique (user_id, lesson_id)
);
create index lesson_progress_user_id_idx on public.lesson_progress (user_id);

-- =========================================================
-- KEEP updated_at CURRENT ON lesson_progress
-- =========================================================

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger lesson_progress_set_updated_at
  before update on public.lesson_progress
  for each row execute function public.set_updated_at();

-- =========================================================
-- AUTO-CREATE A PROFILE ROW WHEN SOMEONE SIGNS UP
-- =========================================================

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, new.raw_user_meta_data ->> 'full_name');
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- =========================================================
-- HELPER FUNCTIONS (used inside RLS policies below)
-- security definer = runs with elevated rights, bypassing RLS,
-- so it can safely look up the caller's own agency/role without recursion.
-- =========================================================

create or replace function public.current_agency_id()
returns uuid
language sql
security definer set search_path = public
stable
as $$
  select agency_id from public.profiles where id = auth.uid();
$$;

create or replace function public.current_role()
returns text
language sql
security definer set search_path = public
stable
as $$
  select role from public.profiles where id = auth.uid();
$$;

-- =========================================================
-- ACTIONS THAT CHANGE WHICH AGENCY SOMEONE BELONGS TO
-- These run as security definer, and are the ONLY way a profile's
-- agency_id/role can change (no direct table policy allows it),
-- so joining an agency always goes through validated logic.
-- =========================================================

create or replace function public.create_agency(agency_name text)
returns uuid
language plpgsql
security definer set search_path = public
as $$
declare
  new_agency_id uuid;
begin
  if auth.uid() is null then
    raise exception 'Not authenticated';
  end if;

  if exists (select 1 from public.profiles where id = auth.uid() and agency_id is not null) then
    raise exception 'You already belong to an agency.';
  end if;

  insert into public.agencies (name) values (agency_name) returning id into new_agency_id;

  update public.profiles
  set agency_id = new_agency_id, role = 'owner'
  where id = auth.uid();

  return new_agency_id;
end;
$$;
grant execute on function public.create_agency(text) to authenticated;

create or replace function public.redeem_invite(invite_token text)
returns uuid
language plpgsql
security definer set search_path = public
as $$
declare
  inv record;
begin
  if auth.uid() is null then
    raise exception 'Not authenticated';
  end if;

  if exists (select 1 from public.profiles where id = auth.uid() and agency_id is not null) then
    raise exception 'You already belong to an agency.';
  end if;

  select * into inv from public.agency_invites
    where token = invite_token and status = 'pending' and expires_at > now();

  if inv is null then
    raise exception 'Invite is invalid or has expired.';
  end if;

  update public.profiles
  set agency_id = inv.agency_id, role = inv.role
  where id = auth.uid();

  update public.agency_invites set status = 'accepted' where id = inv.id;

  return inv.agency_id;
end;
$$;
grant execute on function public.redeem_invite(text) to authenticated;

-- =========================================================
-- ROW LEVEL SECURITY
-- =========================================================

alter table public.agencies enable row level security;
alter table public.profiles enable row level security;
alter table public.agency_invites enable row level security;
alter table public.lessons enable row level security;
alter table public.lesson_assignments enable row level security;
alter table public.lesson_progress enable row level security;

-- agencies: members can see their own agency; only the owner can rename it.
-- (rows are created only via create_agency(), which bypasses RLS)
create policy "agency members can view their agency"
  on public.agencies for select
  using (id = public.current_agency_id());

create policy "owner can update their agency"
  on public.agencies for update
  using (id = public.current_agency_id() and public.current_role() = 'owner')
  with check (id = public.current_agency_id() and public.current_role() = 'owner');

-- profiles: anyone in the same agency can see each other; you can edit your own
-- profile fields; the owner can edit teammates' profiles (e.g. job title).
create policy "agency members can view each other"
  on public.profiles for select
  using (id = auth.uid() or agency_id = public.current_agency_id());

create policy "user can update their own profile"
  on public.profiles for update
  using (id = auth.uid())
  with check (id = auth.uid());

create policy "owner can update teammates in their agency"
  on public.profiles for update
  using (agency_id = public.current_agency_id() and public.current_role() = 'owner')
  with check (agency_id = public.current_agency_id());

-- agency_invites: only the owner manages invites for their own agency.
-- (redemption happens via redeem_invite(), which bypasses RLS)
create policy "owner can view their agency's invites"
  on public.agency_invites for select
  using (agency_id = public.current_agency_id() and public.current_role() = 'owner');

create policy "owner can create invites for their agency"
  on public.agency_invites for insert
  with check (agency_id = public.current_agency_id() and public.current_role() = 'owner');

create policy "owner can revoke their agency's invites"
  on public.agency_invites for update
  using (agency_id = public.current_agency_id() and public.current_role() = 'owner');

-- lessons: public catalog, readable by any signed-in user.
create policy "signed-in users can view published lessons"
  on public.lessons for select
  using (auth.role() = 'authenticated' and is_published = true);

-- lesson_assignments: you can see your own assignments; the owner sees
-- everyone's in their agency and is the only one who can create/remove them.
create policy "see own or (if owner) agency assignments"
  on public.lesson_assignments for select
  using (
    assigned_to = auth.uid()
    or (agency_id = public.current_agency_id() and public.current_role() = 'owner')
  );

create policy "owner can assign training in their agency"
  on public.lesson_assignments for insert
  with check (agency_id = public.current_agency_id() and public.current_role() = 'owner');

create policy "owner can remove assignments in their agency"
  on public.lesson_assignments for delete
  using (agency_id = public.current_agency_id() and public.current_role() = 'owner');

-- lesson_progress: you manage your own progress; the owner can view
-- (not edit) progress for anyone in their agency.
create policy "see own or (if owner) agency progress"
  on public.lesson_progress for select
  using (
    user_id = auth.uid()
    or (
      public.current_role() = 'owner'
      and exists (
        select 1 from public.profiles p
        where p.id = lesson_progress.user_id and p.agency_id = public.current_agency_id()
      )
    )
  );

create policy "user can create their own progress rows"
  on public.lesson_progress for insert
  with check (user_id = auth.uid());

create policy "user can update their own progress rows"
  on public.lesson_progress for update
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

-- =========================================================
-- SEED DATA: the one lesson that's actually built so far
-- =========================================================

insert into public.lessons (id, title, description, category, kind, est_minutes, time_saved_label)
values (
  'cv-screening',
  'Screen CVs against a spec',
  'The safe, bias-checked method for shortlisting fast. Ends in a workflow you run on live roles.',
  'Screening',
  'training',
  15,
  'saves 15 min/role'
);
