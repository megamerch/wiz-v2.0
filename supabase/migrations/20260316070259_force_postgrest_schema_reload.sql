/*
  # Force PostgREST schema cache reload for quote_requests

  1. Problem
    - PostgREST returns 404 "Could not find the table 'public.quote_requests' in the schema cache"
    - Table exists and has proper grants, but PostgREST's cached schema doesn't include it
    - Previous NOTIFY pgrst commands have not resolved the issue

  2. Fix
    - Add a comment on the table to force a schema change event
    - Re-grant all necessary permissions
    - Send multiple reload signals to PostgREST
    
  3. Security
    - No RLS changes, existing policies remain intact
    - Grants are standard Supabase API permissions
*/

COMMENT ON TABLE public.quote_requests IS 'Stores customer quote requests submitted via the contact form';

GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.quote_requests TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.quote_requests TO authenticated;
GRANT ALL ON public.quote_requests TO service_role;

GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO anon, authenticated, service_role;

NOTIFY pgrst, 'reload schema';
NOTIFY pgrst, 'reload config';