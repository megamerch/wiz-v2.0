/*
  # Create Product Catalogue Tables for PF Concept Integration

  1. New Tables
    - `pf_categories` - Product category hierarchy from PF Concept feed
      - `id` (uuid, primary key)
      - `group_code` (text) - Top-level category group code (e.g., "BAG", "WRI")
      - `group_desc` (text) - Group description (e.g., "Bags", "Writing")
      - `cat_code` (text) - Specific category code within the group
      - `cat_desc` (text) - Category description
      - `created_at` (timestamptz)

    - `pf_models` - Product models (groups color variants)
      - `id` (uuid, primary key)
      - `model_code` (text, unique) - PF Concept model identifier
      - `model_name` (text) - Product name/title
      - `ext_description` (text) - Extended product description
      - `brand` (text) - Brand name
      - `main_image` (text) - Primary image filename
      - `category_group_code` (text) - Reference to category group
      - `category_cat_code` (text) - Reference to specific category
      - `category_group_desc` (text) - Group description cached for fast display
      - `category_cat_desc` (text) - Category description cached for fast display
      - `item_count` (integer) - Number of color variants
      - `raw_data` (jsonb) - Full model payload from feed for future use
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)

    - `pf_items` - Individual product SKUs / color variants
      - `id` (uuid, primary key)
      - `item_code` (text, unique) - PF Concept item code
      - `model_id` (uuid) - FK to pf_models
      - `model_code` (text) - Model code for quick reference
      - `color_code` (text) - Color identifier
      - `color_desc` (text) - Color name
      - `color_hex` (text) - Hex color value for swatches
      - `color_group` (text) - Color group name
      - `material` (text) - Material composition
      - `country_of_origin` (text) - Manufacturing origin
      - `images` (jsonb) - Array of image filenames
      - `created_at` (timestamptz)

    - `pf_sync_log` - Tracks sync history for admin visibility
      - `id` (uuid, primary key)
      - `synced_at` (timestamptz) - When sync occurred
      - `models_count` (integer) - Number of models synced
      - `items_count` (integer) - Number of items synced
      - `categories_count` (integer) - Number of categories synced
      - `status` (text) - success / error
      - `error_message` (text) - Error details if any

  2. Security
    - RLS enabled on all tables
    - Public can read catalogue data (pf_categories, pf_models, pf_items)
    - Only authenticated admins can insert, update, delete
    - Sync log: admin read/write only

  3. Indexes
    - Indexes on model_code, item_code, category codes, brand
    - GIN index on model_name for text search
    - Index on category group/cat codes for filtering

  4. Settings
    - Adds 'catalogue_last_synced' key to site_settings
*/

-- Categories table
CREATE TABLE IF NOT EXISTS pf_categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  group_code text NOT NULL DEFAULT '',
  group_desc text NOT NULL DEFAULT '',
  cat_code text NOT NULL DEFAULT '',
  cat_desc text NOT NULL DEFAULT '',
  created_at timestamptz DEFAULT now(),
  UNIQUE(group_code, cat_code)
);

ALTER TABLE pf_categories ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view catalogue categories"
  ON pf_categories FOR SELECT
  USING (true);

CREATE POLICY "Admins can insert catalogue categories"
  ON pf_categories FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (SELECT 1 FROM admin_profiles WHERE admin_profiles.id = auth.uid())
  );

CREATE POLICY "Admins can update catalogue categories"
  ON pf_categories FOR UPDATE
  TO authenticated
  USING (EXISTS (SELECT 1 FROM admin_profiles WHERE admin_profiles.id = auth.uid()))
  WITH CHECK (EXISTS (SELECT 1 FROM admin_profiles WHERE admin_profiles.id = auth.uid()));

CREATE POLICY "Admins can delete catalogue categories"
  ON pf_categories FOR DELETE
  TO authenticated
  USING (EXISTS (SELECT 1 FROM admin_profiles WHERE admin_profiles.id = auth.uid()));

-- Models table
CREATE TABLE IF NOT EXISTS pf_models (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  model_code text UNIQUE NOT NULL,
  model_name text NOT NULL DEFAULT '',
  ext_description text DEFAULT '',
  brand text DEFAULT '',
  main_image text DEFAULT '',
  category_group_code text DEFAULT '',
  category_cat_code text DEFAULT '',
  category_group_desc text DEFAULT '',
  category_cat_desc text DEFAULT '',
  item_count integer DEFAULT 0,
  raw_data jsonb DEFAULT '{}',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE pf_models ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view catalogue models"
  ON pf_models FOR SELECT
  USING (true);

CREATE POLICY "Admins can insert catalogue models"
  ON pf_models FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (SELECT 1 FROM admin_profiles WHERE admin_profiles.id = auth.uid())
  );

CREATE POLICY "Admins can update catalogue models"
  ON pf_models FOR UPDATE
  TO authenticated
  USING (EXISTS (SELECT 1 FROM admin_profiles WHERE admin_profiles.id = auth.uid()))
  WITH CHECK (EXISTS (SELECT 1 FROM admin_profiles WHERE admin_profiles.id = auth.uid()));

CREATE POLICY "Admins can delete catalogue models"
  ON pf_models FOR DELETE
  TO authenticated
  USING (EXISTS (SELECT 1 FROM admin_profiles WHERE admin_profiles.id = auth.uid()));

-- Items table
CREATE TABLE IF NOT EXISTS pf_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  item_code text UNIQUE NOT NULL,
  model_id uuid REFERENCES pf_models(id) ON DELETE CASCADE,
  model_code text NOT NULL DEFAULT '',
  color_code text DEFAULT '',
  color_desc text DEFAULT '',
  color_hex text DEFAULT '',
  color_group text DEFAULT '',
  material text DEFAULT '',
  country_of_origin text DEFAULT '',
  images jsonb DEFAULT '[]',
  created_at timestamptz DEFAULT now()
);

ALTER TABLE pf_items ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view catalogue items"
  ON pf_items FOR SELECT
  USING (true);

CREATE POLICY "Admins can insert catalogue items"
  ON pf_items FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (SELECT 1 FROM admin_profiles WHERE admin_profiles.id = auth.uid())
  );

CREATE POLICY "Admins can update catalogue items"
  ON pf_items FOR UPDATE
  TO authenticated
  USING (EXISTS (SELECT 1 FROM admin_profiles WHERE admin_profiles.id = auth.uid()))
  WITH CHECK (EXISTS (SELECT 1 FROM admin_profiles WHERE admin_profiles.id = auth.uid()));

CREATE POLICY "Admins can delete catalogue items"
  ON pf_items FOR DELETE
  TO authenticated
  USING (EXISTS (SELECT 1 FROM admin_profiles WHERE admin_profiles.id = auth.uid()));

-- Sync log table
CREATE TABLE IF NOT EXISTS pf_sync_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  synced_at timestamptz DEFAULT now(),
  models_count integer DEFAULT 0,
  items_count integer DEFAULT 0,
  categories_count integer DEFAULT 0,
  status text NOT NULL DEFAULT 'pending',
  error_message text DEFAULT '',
  created_at timestamptz DEFAULT now()
);

ALTER TABLE pf_sync_log ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can view sync logs"
  ON pf_sync_log FOR SELECT
  TO authenticated
  USING (
    EXISTS (SELECT 1 FROM admin_profiles WHERE admin_profiles.id = auth.uid())
  );

CREATE POLICY "Admins can insert sync logs"
  ON pf_sync_log FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (SELECT 1 FROM admin_profiles WHERE admin_profiles.id = auth.uid())
  );

CREATE POLICY "Admins can update sync logs"
  ON pf_sync_log FOR UPDATE
  TO authenticated
  USING (EXISTS (SELECT 1 FROM admin_profiles WHERE admin_profiles.id = auth.uid()))
  WITH CHECK (EXISTS (SELECT 1 FROM admin_profiles WHERE admin_profiles.id = auth.uid()));

CREATE POLICY "Admins can delete sync logs"
  ON pf_sync_log FOR DELETE
  TO authenticated
  USING (EXISTS (SELECT 1 FROM admin_profiles WHERE admin_profiles.id = auth.uid()));

-- Indexes
CREATE INDEX IF NOT EXISTS idx_pf_categories_group_code ON pf_categories(group_code);
CREATE INDEX IF NOT EXISTS idx_pf_categories_cat_code ON pf_categories(cat_code);

CREATE INDEX IF NOT EXISTS idx_pf_models_model_code ON pf_models(model_code);
CREATE INDEX IF NOT EXISTS idx_pf_models_brand ON pf_models(brand);
CREATE INDEX IF NOT EXISTS idx_pf_models_category_group ON pf_models(category_group_code);
CREATE INDEX IF NOT EXISTS idx_pf_models_category_cat ON pf_models(category_cat_code);
CREATE INDEX IF NOT EXISTS idx_pf_models_name_search ON pf_models USING gin(to_tsvector('english', model_name));

CREATE INDEX IF NOT EXISTS idx_pf_items_item_code ON pf_items(item_code);
CREATE INDEX IF NOT EXISTS idx_pf_items_model_id ON pf_items(model_id);
CREATE INDEX IF NOT EXISTS idx_pf_items_model_code ON pf_items(model_code);
CREATE INDEX IF NOT EXISTS idx_pf_items_color_group ON pf_items(color_group);

CREATE INDEX IF NOT EXISTS idx_pf_sync_log_synced_at ON pf_sync_log(synced_at DESC);

-- Add catalogue_last_synced setting
INSERT INTO site_settings (key, value)
VALUES ('catalogue_last_synced', '')
ON CONFLICT (key) DO NOTHING;
