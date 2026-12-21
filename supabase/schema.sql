-- Run this in the Supabase SQL Editor (Dashboard → SQL → New query).
-- Creates the exercises table and RLS so each user only sees their own rows.

create table if not exists public.exercises (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null,
  description text,
  variants jsonb,
  pieces jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists exercises_user_id_idx on public.exercises (user_id);

alter table public.exercises enable row level security;

grant usage on schema public to anon, authenticated, service_role;
grant select, insert, update, delete on table public.exercises to authenticated;
grant all on table public.exercises to service_role;

drop policy if exists "Users can select own exercises" on public.exercises;
create policy "Users can select own exercises"
  on public.exercises
  for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Users can insert own exercises" on public.exercises;
create policy "Users can insert own exercises"
  on public.exercises
  for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Users can update own exercises" on public.exercises;
create policy "Users can update own exercises"
  on public.exercises
  for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete own exercises" on public.exercises;
create policy "Users can delete own exercises"
  on public.exercises
  for delete
  to authenticated
  using (auth.uid() = user_id);

notify pgrst, 'reload schema';
