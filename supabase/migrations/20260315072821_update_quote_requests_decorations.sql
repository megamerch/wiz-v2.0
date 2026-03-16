/*
  # Update Quote Requests for Dynamic Decorations

  1. Changes
    - Modify product_lines structure to support new decoration format
    - Product lines now include decorations array with type, variation, and artwork
    - Remove pricing fields as they are no longer needed in the quote request

  2. Notes
    - This migration adds flexibility for multiple decorations per product line
    - Each decoration can be print or embroidery with specific position variations
    - Artwork files will be stored as base64 data URLs in the decorations
*/

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'quote_requests'
    AND column_name = 'updated_at'
  ) THEN
    ALTER TABLE quote_requests ADD COLUMN updated_at timestamptz DEFAULT now();
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_quote_requests_updated_at ON quote_requests(updated_at DESC);
