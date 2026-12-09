-- Evermore HQ database setup
-- Run this once in Supabase → SQL Editor → New query → paste → Run.
-- Safe to run again: it won't duplicate anything.

-- 1. Who is allowed in. Only these emails can read or change hub data.
create table if not exists public.hub_members (
  email text primary key
);
insert into public.hub_members (email) values
  ('shanda@itsevermoremedia.com'),
  ('summer@itsevermoremedia.com')
on conflict do nothing;

-- Nobody can read or edit the members list from the website (no policies = locked).
alter table public.hub_members enable row level security;

create or replace function public.is_hub_member()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.hub_members
    where email = lower(coalesce(auth.jwt() ->> 'email', ''))
  );
$$;

-- 2. Everything in the hub (tasks, events, notes, clients, handoffs, ideas, wins) lives in one table.
create table if not exists public.hub_items (
  col        text not null check (col in ('tasks','events','notes','clients','handoffs','ideas','wins')),
  id         text not null check (char_length(id) between 1 and 100),
  data       jsonb not null default '{}'::jsonb check (octet_length(data::text) < 100000),
  updated_by text,
  updated_at timestamptz not null default now(),
  primary key (col, id)
);

-- Keeps deleted rows' ids in live updates, so deletes show up instantly on the other person's screen.
alter table public.hub_items replica identity full;

create or replace function public.hub_touch()
returns trigger
language plpgsql
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;
drop trigger if exists hub_items_touch on public.hub_items;
create trigger hub_items_touch before insert or update on public.hub_items
  for each row execute function public.hub_touch();

-- 3. Access rules: signed-in team members only. Everyone else gets nothing.
alter table public.hub_items enable row level security;

drop policy if exists "hub members can read"   on public.hub_items;
drop policy if exists "hub members can add"    on public.hub_items;
drop policy if exists "hub members can edit"   on public.hub_items;
drop policy if exists "hub members can delete" on public.hub_items;

create policy "hub members can read"   on public.hub_items for select to authenticated using (public.is_hub_member());
create policy "hub members can add"    on public.hub_items for insert to authenticated with check (public.is_hub_member());
create policy "hub members can edit"   on public.hub_items for update to authenticated using (public.is_hub_member()) with check (public.is_hub_member());
create policy "hub members can delete" on public.hub_items for delete to authenticated using (public.is_hub_member());

-- 4. Live updates between your two screens.
do $$
begin
  alter publication supabase_realtime add table public.hub_items;
exception
  when duplicate_object then null;
end;
$$;
