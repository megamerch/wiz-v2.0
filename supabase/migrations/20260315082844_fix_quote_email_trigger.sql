/*
  # Fix quote email trigger to enable pg_net extension

  1. Changes
    - Enable pg_net extension for HTTP requests
    - Drop and recreate trigger function with proper extension
  
  2. Security
    - Function executes with security definer permissions
    - Only triggers on INSERT operations
*/

-- Enable pg_net extension if not already enabled
CREATE EXTENSION IF NOT EXISTS pg_net SCHEMA extensions;

-- Drop existing trigger and function
DROP TRIGGER IF EXISTS on_quote_request_created ON quote_requests;
DROP FUNCTION IF EXISTS trigger_send_quote_email();

-- Recreate the function using the extensions.http_post
CREATE OR REPLACE FUNCTION trigger_send_quote_email()
RETURNS TRIGGER
SECURITY DEFINER
SET search_path = public
LANGUAGE plpgsql
AS $$
DECLARE
  supabase_url text;
  service_role_key text;
BEGIN
  -- Get Supabase URL and service role key from vault or use environment
  supabase_url := current_setting('app.settings.supabase_url', true);
  service_role_key := current_setting('app.settings.supabase_service_role_key', true);
  
  -- If settings are not available, skip the HTTP call
  IF supabase_url IS NOT NULL AND service_role_key IS NOT NULL THEN
    PERFORM
      extensions.http_post(
        url := supabase_url || '/functions/v1/send-quote-email',
        headers := jsonb_build_object(
          'Content-Type', 'application/json',
          'Authorization', 'Bearer ' || service_role_key
        ),
        body := jsonb_build_object('record', to_jsonb(NEW))
      );
  END IF;
  
  RETURN NEW;
END;
$$;

-- Recreate the trigger
CREATE TRIGGER on_quote_request_created
  AFTER INSERT ON quote_requests
  FOR EACH ROW
  EXECUTE FUNCTION trigger_send_quote_email();
