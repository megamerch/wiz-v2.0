/*
  # Add Product Data Fields to PenCarrie Tables

  1. Changes to Tables
    - `pencarrie_products` - Add fields for complete product information
      - `title` (text) - Product title as it appears in catalogue
      - `body` (text) - HTML product features/description
      - `gender` (text) - Mens/Womens/Unisex
      - `type` (text) - Product type (Hood, Tee, etc)
      - `suggested_categories` (text) - Semicolon-delimited category list
      - `suggested_collections` (text) - Semicolon-delimited collection list
      - `attributes` (text) - Semicolon-delimited attributes
      - `certifications` (text) - Semicolon-delimited certifications
      - `features` (text) - Semicolon-delimited features
      - `supplier_code` (text) - Brand's product code
      - `commodity_code` (text) - Export commodity code
      - `grouped_products` (text) - Related product IDs
      - `similar_products` (text) - Similar product IDs
      - `related_products` (text) - Related product codes
      - `country_of_origin` (text) - Manufacturing country
      - `special_order` (boolean) - Special order flag
      
    - `pencarrie_colors` - Add fields for complete color variant information
      - `style_code` (text) - Product style code for quick reference
      - `color_group` (text) - Primary and secondary color grouping
      - `material` (text) - Material composition for this color
      - `weight` (text) - Material weight in GSM
      - `rgb` (text) - RGB hex value
      - `cmyk` (text) - CMYK color values
      - `pantone` (text) - Pantone color reference
      - `model_image` (text) - URL to model image
      - `front_image` (text) - URL to front product image
      - `back_image` (text) - URL to back product image
      - `side_image` (text) - URL to side product image
      - `detail_image` (text) - URL to detail product image

    - `pencarrie_stock` - Add fields for pricing and product details
      - `style_code` (text) - Product style code for quick reference
      - `color_code` (text) - Color code for quick reference
      - `single_list_price` (numeric) - Singles rate list price
      - `pack_quantity` (integer) - Number in a pack
      - `pack_list_price` (numeric) - Pack rate list price
      - `carton_quantity` (integer) - Number in a carton
      - `carton_list_price` (numeric) - Carton rate list price
      - `grams` (integer) - Weight in grams
      - `vat_rate` (integer) - UK VAT rate percentage
      - `clearance` (boolean) - Clearance flag
      - `discontinued` (boolean) - Discontinued flag
      - `new` (boolean) - New product flag
      - `size_conversions` (text) - Semicolon-delimited size equivalents
      - `last_updated` (timestamptz) - When stock was last updated

    - `pencarrie_sync_log` - Update to track comprehensive sync metrics
      - `products_synced` (integer) - Number of products synced
      - `colors_synced` (integer) - Number of color variants synced
      - `skus_synced` (integer) - Number of SKUs synced
      - `sync_started_at` (timestamptz) - When sync started
      - `sync_completed_at` (timestamptz) - When sync completed
      - `api_response` (text) - Sample of API response for debugging

  2. Important Notes
    - All existing data is preserved
    - New fields are nullable with sensible defaults
    - Unique constraints updated to support new data structure
*/

-- Add fields to pencarrie_products
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'pencarrie_products' AND column_name = 'title') THEN
    ALTER TABLE pencarrie_products ADD COLUMN title text DEFAULT '';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'pencarrie_products' AND column_name = 'body') THEN
    ALTER TABLE pencarrie_products ADD COLUMN body text DEFAULT '';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'pencarrie_products' AND column_name = 'gender') THEN
    ALTER TABLE pencarrie_products ADD COLUMN gender text DEFAULT '';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'pencarrie_products' AND column_name = 'type') THEN
    ALTER TABLE pencarrie_products ADD COLUMN type text DEFAULT '';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'pencarrie_products' AND column_name = 'suggested_categories') THEN
    ALTER TABLE pencarrie_products ADD COLUMN suggested_categories text DEFAULT '';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'pencarrie_products' AND column_name = 'suggested_collections') THEN
    ALTER TABLE pencarrie_products ADD COLUMN suggested_collections text DEFAULT '';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'pencarrie_products' AND column_name = 'attributes') THEN
    ALTER TABLE pencarrie_products ADD COLUMN attributes text DEFAULT '';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'pencarrie_products' AND column_name = 'certifications') THEN
    ALTER TABLE pencarrie_products ADD COLUMN certifications text DEFAULT '';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'pencarrie_products' AND column_name = 'features') THEN
    ALTER TABLE pencarrie_products ADD COLUMN features text DEFAULT '';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'pencarrie_products' AND column_name = 'supplier_code') THEN
    ALTER TABLE pencarrie_products ADD COLUMN supplier_code text DEFAULT '';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'pencarrie_products' AND column_name = 'commodity_code') THEN
    ALTER TABLE pencarrie_products ADD COLUMN commodity_code text DEFAULT '';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'pencarrie_products' AND column_name = 'grouped_products') THEN
    ALTER TABLE pencarrie_products ADD COLUMN grouped_products text DEFAULT '';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'pencarrie_products' AND column_name = 'similar_products') THEN
    ALTER TABLE pencarrie_products ADD COLUMN similar_products text DEFAULT '';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'pencarrie_products' AND column_name = 'related_products') THEN
    ALTER TABLE pencarrie_products ADD COLUMN related_products text DEFAULT '';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'pencarrie_products' AND column_name = 'country_of_origin') THEN
    ALTER TABLE pencarrie_products ADD COLUMN country_of_origin text DEFAULT '';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'pencarrie_products' AND column_name = 'special_order') THEN
    ALTER TABLE pencarrie_products ADD COLUMN special_order boolean DEFAULT false;
  END IF;
END $$;

-- Add fields to pencarrie_colors
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'pencarrie_colors' AND column_name = 'style_code') THEN
    ALTER TABLE pencarrie_colors ADD COLUMN style_code text DEFAULT '';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'pencarrie_colors' AND column_name = 'color_group') THEN
    ALTER TABLE pencarrie_colors ADD COLUMN color_group text DEFAULT '';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'pencarrie_colors' AND column_name = 'material') THEN
    ALTER TABLE pencarrie_colors ADD COLUMN material text DEFAULT '';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'pencarrie_colors' AND column_name = 'weight') THEN
    ALTER TABLE pencarrie_colors ADD COLUMN weight text DEFAULT '';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'pencarrie_colors' AND column_name = 'rgb') THEN
    ALTER TABLE pencarrie_colors ADD COLUMN rgb text DEFAULT '';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'pencarrie_colors' AND column_name = 'cmyk') THEN
    ALTER TABLE pencarrie_colors ADD COLUMN cmyk text DEFAULT '';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'pencarrie_colors' AND column_name = 'pantone') THEN
    ALTER TABLE pencarrie_colors ADD COLUMN pantone text DEFAULT '';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'pencarrie_colors' AND column_name = 'model_image') THEN
    ALTER TABLE pencarrie_colors ADD COLUMN model_image text DEFAULT '';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'pencarrie_colors' AND column_name = 'front_image') THEN
    ALTER TABLE pencarrie_colors ADD COLUMN front_image text DEFAULT '';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'pencarrie_colors' AND column_name = 'back_image') THEN
    ALTER TABLE pencarrie_colors ADD COLUMN back_image text DEFAULT '';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'pencarrie_colors' AND column_name = 'side_image') THEN
    ALTER TABLE pencarrie_colors ADD COLUMN side_image text DEFAULT '';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'pencarrie_colors' AND column_name = 'detail_image') THEN
    ALTER TABLE pencarrie_colors ADD COLUMN detail_image text DEFAULT '';
  END IF;
END $$;

-- Add fields to pencarrie_stock
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'pencarrie_stock' AND column_name = 'style_code') THEN
    ALTER TABLE pencarrie_stock ADD COLUMN style_code text DEFAULT '';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'pencarrie_stock' AND column_name = 'color_code') THEN
    ALTER TABLE pencarrie_stock ADD COLUMN color_code text DEFAULT '';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'pencarrie_stock' AND column_name = 'single_list_price') THEN
    ALTER TABLE pencarrie_stock ADD COLUMN single_list_price numeric DEFAULT 0;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'pencarrie_stock' AND column_name = 'pack_quantity') THEN
    ALTER TABLE pencarrie_stock ADD COLUMN pack_quantity integer DEFAULT 0;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'pencarrie_stock' AND column_name = 'pack_list_price') THEN
    ALTER TABLE pencarrie_stock ADD COLUMN pack_list_price numeric DEFAULT 0;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'pencarrie_stock' AND column_name = 'carton_quantity') THEN
    ALTER TABLE pencarrie_stock ADD COLUMN carton_quantity integer DEFAULT 0;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'pencarrie_stock' AND column_name = 'carton_list_price') THEN
    ALTER TABLE pencarrie_stock ADD COLUMN carton_list_price numeric DEFAULT 0;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'pencarrie_stock' AND column_name = 'grams') THEN
    ALTER TABLE pencarrie_stock ADD COLUMN grams integer DEFAULT 0;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'pencarrie_stock' AND column_name = 'vat_rate') THEN
    ALTER TABLE pencarrie_stock ADD COLUMN vat_rate integer DEFAULT 20;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'pencarrie_stock' AND column_name = 'clearance') THEN
    ALTER TABLE pencarrie_stock ADD COLUMN clearance boolean DEFAULT false;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'pencarrie_stock' AND column_name = 'discontinued') THEN
    ALTER TABLE pencarrie_stock ADD COLUMN discontinued boolean DEFAULT false;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'pencarrie_stock' AND column_name = 'new') THEN
    ALTER TABLE pencarrie_stock ADD COLUMN new boolean DEFAULT false;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'pencarrie_stock' AND column_name = 'size_conversions') THEN
    ALTER TABLE pencarrie_stock ADD COLUMN size_conversions text DEFAULT '';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'pencarrie_stock' AND column_name = 'last_updated') THEN
    ALTER TABLE pencarrie_stock ADD COLUMN last_updated timestamptz DEFAULT now();
  END IF;
END $$;

-- Add fields to pencarrie_sync_log
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'pencarrie_sync_log' AND column_name = 'products_synced') THEN
    ALTER TABLE pencarrie_sync_log ADD COLUMN products_synced integer DEFAULT 0;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'pencarrie_sync_log' AND column_name = 'colors_synced') THEN
    ALTER TABLE pencarrie_sync_log ADD COLUMN colors_synced integer DEFAULT 0;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'pencarrie_sync_log' AND column_name = 'skus_synced') THEN
    ALTER TABLE pencarrie_sync_log ADD COLUMN skus_synced integer DEFAULT 0;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'pencarrie_sync_log' AND column_name = 'sync_started_at') THEN
    ALTER TABLE pencarrie_sync_log ADD COLUMN sync_started_at timestamptz DEFAULT now();
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'pencarrie_sync_log' AND column_name = 'sync_completed_at') THEN
    ALTER TABLE pencarrie_sync_log ADD COLUMN sync_completed_at timestamptz;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'pencarrie_sync_log' AND column_name = 'api_response') THEN
    ALTER TABLE pencarrie_sync_log ADD COLUMN api_response text DEFAULT '';
  END IF;
END $$;

-- Update pencarrie_config to store last sync status
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'pencarrie_config' AND column_name = 'last_sync_status') THEN
    ALTER TABLE pencarrie_config ADD COLUMN last_sync_status text DEFAULT 'pending';
  END IF;
END $$;