/*
  # Add brand, colour, and size fields to stock_items table

  1. Changes to stock_items table
    - Add `brand` column (text) - Brand name (e.g., Gildan, Epson)
    - Add `colour` column (text) - Color information
    - Add `size` column (text) - Size information

  2. Important Notes
    - All existing data is preserved
    - New fields are nullable with empty string defaults
    - These fields enable better inventory categorization and filtering
*/

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'stock_items' AND column_name = 'brand'
  ) THEN
    ALTER TABLE stock_items ADD COLUMN brand text DEFAULT '';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'stock_items' AND column_name = 'colour'
  ) THEN
    ALTER TABLE stock_items ADD COLUMN colour text DEFAULT '';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'stock_items' AND column_name = 'size'
  ) THEN
    ALTER TABLE stock_items ADD COLUMN size text DEFAULT '';
  END IF;
END $$;
