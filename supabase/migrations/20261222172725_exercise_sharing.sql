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
