/*
  # Simplify quote trigger to use supabase.functions.invoke

  1. Changes
    - Remove HTTP trigger (which requires configuration)
    - Keep table structure for quote requests
    - Email will be sent via edge function invoked from frontend
  
  2. Notes
    - This is more reliable and doesn't require database configuration
    - Frontend will call the edge function after successful insert
*/

-- Drop the existing trigger and function
DROP TRIGGER IF EXISTS on_quote_request_created ON quote_requests;
DROP FUNCTION IF EXISTS trigger_send_quote_email();

-- No trigger needed - frontend will handle calling the edge function
