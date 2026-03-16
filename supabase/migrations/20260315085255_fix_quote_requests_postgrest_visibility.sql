/*
  # Fix quote_requests table visibility in PostgREST

  1. Problem
    - The `quote_requests` table exists but PostgREST schema cache does not recognize it
    - This causes "Could not find the table 'public.quote_requests' in the schema cache" errors

  2. Fix
    - Re-grant proper permissions on the table to anon and authenticated roles
    - Notify PostgREST to reload its schema cache
    
  3. Security
    - RLS remains enabled, no policy changes
    - Grants are standard Supabase permissions needed for API access
*/

GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.quote_requests TO anon, authenticated;
NOTIFY pgrst, 'reload schema';
