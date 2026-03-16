/*
  # Create Resources and Stock Management Tables

  1. New Tables
    - `resources` - File/document storage with public URLs
      - `id` (uuid, primary key)
      - `file_name` (text) - Original file name
      - `file_path` (text) - Storage path in bucket
      - `file_size` (bigint) - Size in bytes
      - `file_type` (text) - MIME type
      - `public_url` (text) - Public accessible URL
      - `description` (text) - Optional description
      - `category` (text) - Category for organization
      - `uploaded_by` (uuid) - Reference to auth.users
      - `created_at` (timestamptz)

    - `stock_items` - Stock and asset management
      - `id` (uuid, primary key)
      - `name` (text) - Item name
      - `sku` (text) - Stock keeping unit
      - `category` (text) - Category grouping
      - `description` (text) - Item description
      - `quantity` (integer) - Current stock quantity
      - `min_quantity` (integer) - Minimum threshold for low stock alerts
      - `unit` (text) - Unit of measurement
      - `unit_cost` (numeric) - Cost per unit
      - `location` (text) - Storage location
      - `supplier` (text) - Supplier name
      - `notes` (text) - Additional notes
      - `is_active` (boolean) - Whether item is active
      - `last_restocked` (timestamptz) - Last restock date
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)

  2. Security
    - RLS enabled on both tables
    - Public can view resources (for public URLs on frontend)
    - Only authenticated admins can manage resources and stock items

  3. Storage
    - Creates 'resources' storage bucket for file uploads (public read)
    - Admin-only upload and delete

  4. Settings
    - Adds 'company_logo' key to site_settings
*/

CREATE TABLE IF NOT EXISTS resources (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  file_name text NOT NULL DEFAULT '',
  file_path text NOT NULL DEFAULT '',
  file_size bigint DEFAULT 0,
  file_type text DEFAULT '',
  public_url text DEFAULT '',
  description text DEFAULT '',
  category text DEFAULT 'general',
  uploaded_by uuid REFERENCES auth.users(id),
  created_at timestamptz DEFAULT now()
);

ALTER TABLE resources ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view resources"
  ON resources FOR SELECT
  USING (true);

CREATE POLICY "Admins can insert resources"
  ON resources FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (SELECT 1 FROM admin_profiles WHERE admin_profiles.id = auth.uid())
  );

CREATE POLICY "Admins can update resources"
  ON resources FOR UPDATE
  TO authenticated
  USING (EXISTS (SELECT 1 FROM admin_profiles WHERE admin_profiles.id = auth.uid()))
  WITH CHECK (EXISTS (SELECT 1 FROM admin_profiles WHERE admin_profiles.id = auth.uid()));

CREATE POLICY "Admins can delete resources"
  ON resources FOR DELETE
  TO authenticated
  USING (EXISTS (SELECT 1 FROM admin_profiles WHERE admin_profiles.id = auth.uid()));

CREATE TABLE IF NOT EXISTS stock_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL DEFAULT '',
  sku text DEFAULT '',
  category text DEFAULT 'general',
  description text DEFAULT '',
  quantity integer DEFAULT 0,
  min_quantity integer DEFAULT 0,
  unit text DEFAULT 'pcs',
  unit_cost numeric(10,2) DEFAULT 0,
  location text DEFAULT '',
  supplier text DEFAULT '',
  notes text DEFAULT '',
  is_active boolean DEFAULT true,
  last_restocked timestamptz,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE stock_items ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can view stock items"
  ON stock_items FOR SELECT
  TO authenticated
  USING (
    EXISTS (SELECT 1 FROM admin_profiles WHERE admin_profiles.id = auth.uid())
  );

CREATE POLICY "Admins can insert stock items"
  ON stock_items FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (SELECT 1 FROM admin_profiles WHERE admin_profiles.id = auth.uid())
  );

CREATE POLICY "Admins can update stock items"
  ON stock_items FOR UPDATE
  TO authenticated
  USING (EXISTS (SELECT 1 FROM admin_profiles WHERE admin_profiles.id = auth.uid()))
  WITH CHECK (EXISTS (SELECT 1 FROM admin_profiles WHERE admin_profiles.id = auth.uid()));

CREATE POLICY "Admins can delete stock items"
  ON stock_items FOR DELETE
  TO authenticated
  USING (EXISTS (SELECT 1 FROM admin_profiles WHERE admin_profiles.id = auth.uid()));

CREATE INDEX IF NOT EXISTS idx_resources_category ON resources(category);
CREATE INDEX IF NOT EXISTS idx_resources_created_at ON resources(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_stock_items_sku ON stock_items(sku);
CREATE INDEX IF NOT EXISTS idx_stock_items_category ON stock_items(category);
CREATE INDEX IF NOT EXISTS idx_stock_items_is_active ON stock_items(is_active);

INSERT INTO storage.buckets (id, name, public)
VALUES ('resources', 'resources', true)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Public can read resource files"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'resources');

CREATE POLICY "Admins can upload resource files"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'resources'
    AND EXISTS (SELECT 1 FROM admin_profiles WHERE admin_profiles.id = auth.uid())
  );

CREATE POLICY "Admins can update resource files"
  ON storage.objects FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'resources'
    AND EXISTS (SELECT 1 FROM admin_profiles WHERE admin_profiles.id = auth.uid())
  )
  WITH CHECK (
    bucket_id = 'resources'
    AND EXISTS (SELECT 1 FROM admin_profiles WHERE admin_profiles.id = auth.uid())
  );

CREATE POLICY "Admins can delete resource files"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'resources'
    AND EXISTS (SELECT 1 FROM admin_profiles WHERE admin_profiles.id = auth.uid())
  );

INSERT INTO site_settings (key, value)
VALUES ('company_logo', '')
ON CONFLICT (key) DO NOTHING;
