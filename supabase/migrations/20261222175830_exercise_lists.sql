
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
