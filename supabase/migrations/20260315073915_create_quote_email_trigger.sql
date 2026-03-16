/*
  # Create trigger to send quote emails

  1. Changes
    - Create trigger function to call edge function when new quote is inserted
    - Create trigger on quote_requests table
  
  2. Security
    - Function executes with security definer permissions
    - Only triggers on INSERT operations
*/

CREATE OR REPLACE FUNCTION trigger_send_quote_email()
RETURNS TRIGGER
SECURITY DEFINER
SET search_path = public
LANGUAGE plpgsql
AS $$
BEGIN
  PERFORM
    net.http_post(
      url := current_setting('app.settings.supabase_url') || '/functions/v1/send-quote-email',
      headers := jsonb_build_object(
        'Content-Type', 'application/json',
        'Authorization', 'Bearer ' || current_setting('app.settings.supabase_service_role_key')
      ),
      body := jsonb_build_object('record', to_jsonb(NEW))
    );
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_quote_request_created ON quote_requests;

CREATE TRIGGER on_quote_request_created
  AFTER INSERT ON quote_requests
  FOR EACH ROW
  EXECUTE FUNCTION trigger_send_quote_email();
