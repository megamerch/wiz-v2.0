/*
  # Add required-by date to quote requests

  1. Modified Tables
    - `quote_requests`
      - `required_by` (date) - Customer's requested delivery date
      - `delivery_terms_accepted` (boolean) - Whether customer acknowledged delivery terms
  2. Notes
    - Standard lead time is 10-14 working days
    - Dates sooner than 10 days require office approval
*/

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'quote_requests' AND column_name = 'required_by'
  ) THEN
    ALTER TABLE quote_requests ADD COLUMN required_by date;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'quote_requests' AND column_name = 'delivery_terms_accepted'
  ) THEN
    ALTER TABLE quote_requests ADD COLUMN delivery_terms_accepted boolean DEFAULT false;
  END IF;
END $$;
