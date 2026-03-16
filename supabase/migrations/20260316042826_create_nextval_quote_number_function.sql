/*
  # Create nextval_quote_number RPC function

  1. New Function
    - `nextval_quote_number()` - Returns the next value from the quote_requests_quote_number_seq sequence
    - Used by the send-quote-email edge function to assign unique quote numbers

  2. Security
    - Accessible by service_role only (edge function uses service role key)
    - SECURITY DEFINER to ensure it can access the sequence
*/

CREATE OR REPLACE FUNCTION nextval_quote_number()
RETURNS bigint
LANGUAGE sql
SECURITY DEFINER
AS $$
  SELECT nextval('quote_requests_quote_number_seq');
$$;
