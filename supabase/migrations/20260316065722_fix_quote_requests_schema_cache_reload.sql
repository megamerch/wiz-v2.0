/*
  # Fix quote_requests PostgREST schema cache visibility

  1. Problem
    - PostgREST schema cache does not recognize `quote_requests` table
    - Results in "Could not find table" errors when inserting via the API

  2. Fix
    - Re-grant all necessary permissions to anon and authenticated roles
    - Grant USAGE on the public schema
    - Grant USAGE on default sequences
    - Notify PostgREST to reload its schema cache

  3. Security
    - RLS remains enabled, no policy changes
    - Grants are standard Supabase permissions required for API access
*/

GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;
GRANT ALL ON ALL TABLES IN SCHEMA public TO anon, authenticated, service_role;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO anon, authenticated, service_role;
GRANT ALL ON ALL ROUTINES IN SCHEMA public TO anon, authenticated, service_role;

NOTIFY pgrst, 'reload schema';
