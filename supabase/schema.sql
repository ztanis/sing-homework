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

-- A practice link grants read access to one exercise, never to the library.
alter table public.exercises add column if not exists share_id uuid not null default gen_random_uuid();
create unique index if not exists exercises_share_id_idx on public.exercises (share_id);

create or replace function public.shared_exercise(link_id uuid)
returns table (name text, description text, variants jsonb, pieces jsonb)
language sql stable security definer set search_path = ''
as $$
  select e.name, e.description, e.variants, e.pieces
  from public.exercises as e where e.share_id = link_id;
$$;

revoke all on function public.shared_exercise(uuid) from public;
grant execute on function public.shared_exercise(uuid) to anon, authenticated;

notify pgrst, 'reload schema';

-- Only the owner sees membership IDs. The public RPC returns practice content.
create table if not exists public.exercise_lists (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  share_id uuid not null unique default gen_random_uuid(),
  name text not null check (length(btrim(name)) > 0),
  members text[] not null check (cardinality(members) > 0)
);
alter table public.exercise_lists enable row level security;
revoke all on public.exercise_lists from public, anon, authenticated;
grant select, delete, insert(name,members), update(name,members) on public.exercise_lists to authenticated;
drop policy if exists list_owner on public.exercise_lists;
create policy list_owner on public.exercise_lists for all to authenticated
using (user_id = auth.uid()) with check (user_id = auth.uid());

create or replace function public.validate_list_members()
returns trigger language plpgsql set search_path = '' as $$
begin
  if cardinality(new.members) <> (select count(distinct m) from unnest(new.members) m)
    or exists (
      select 1 from unnest(new.members) m
      where m !~ '^preset:[a-z0-9-]+$'
        and not exists (select 1 from public.exercises e where e.id::text=m and e.user_id=new.user_id)
    ) then raise exception 'Invalid list members'; end if;
  return new;
end;
$$;
drop trigger if exists validate_members on public.exercise_lists;
create trigger validate_members before insert or update on public.exercise_lists
for each row execute function public.validate_list_members();

create or replace function public.shared_list(link_id uuid)
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('owner',coalesce(auth.uid()=l.user_id,false),'name',l.name,'members',(
    select jsonb_agg(case when m.ref like 'preset:%' then to_jsonb(m.ref)
      when e.id is not null then jsonb_build_object('name',e.name,'description',e.description,
        'variants',e.variants,'pieces',e.pieces) else null end order by m.position)
    from unnest(l.members) with ordinality m(ref,position)
    left join public.exercises e on e.id::text=m.ref and e.user_id=l.user_id
  )) from public.exercise_lists l where l.share_id=link_id;
$$;
revoke all on function public.shared_list(uuid) from public;
grant execute on function public.shared_list(uuid) to anon, authenticated;
notify pgrst, 'reload schema';
