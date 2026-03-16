/*
  # Add Quote Numbering and DecoNetwork Tracking

  1. Changes to `quote_requests`
    - `quote_number` (integer, unique) - Auto-incrementing number for WP-Web:XXXXX format
    - `dn_quote_sent` (boolean, default false) - Whether quote has been sent from DecoNetwork
    - `dn_number` (text) - The DecoNetwork quote/order number

  2. Sequence
    - `quote_requests_quote_number_seq` starting at 1, used to auto-assign quote numbers

  3. Indexes
    - Index on `quote_number` for fast lookup
    - Index on `dn_quote_sent` for filtering

  4. Notes
    - Existing rows will not get a quote_number (NULL), only new inserts via the edge function will
    - The WP-Web:00001 format is constructed in the application layer from the integer
*/

CREATE SEQUENCE IF NOT EXISTS quote_requests_quote_number_seq START WITH 1 INCREMENT BY 1;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'quote_requests' AND column_name = 'quote_number'
  ) THEN
    ALTER TABLE quote_requests ADD COLUMN quote_number integer UNIQUE DEFAULT NULL;
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'quote_requests' AND column_name = 'dn_quote_sent'
  ) THEN
    ALTER TABLE quote_requests ADD COLUMN dn_quote_sent boolean DEFAULT false;
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'quote_requests' AND column_name = 'dn_number'
  ) THEN
    ALTER TABLE quote_requests ADD COLUMN dn_number text DEFAULT '';
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_quote_requests_quote_number ON quote_requests(quote_number);
CREATE INDEX IF NOT EXISTS idx_quote_requests_dn_quote_sent ON quote_requests(dn_quote_sent);
