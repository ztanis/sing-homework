-- Fix 403 on /rest/v1/exercises
-- Root cause: table had RLS policies but no GRANTs for the authenticated role.
-- Run in Supabase SQL Editor if MCP is still read-only.

grant usage on schema public to anon, authenticated, service_role;
grant select, insert, update, delete on table public.exercises to authenticated;
grant all on table public.exercises to service_role;
notify pgrst, 'reload schema';
