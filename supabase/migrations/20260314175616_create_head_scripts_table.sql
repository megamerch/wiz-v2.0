/*
  # Create head_scripts table

  1. New Tables
    - `head_scripts`
      - `id` (uuid, primary key)
      - `script` (text) - The HTML/JS code to inject
      - `position` (text) - Position in head (top/bottom)
      - `is_active` (boolean) - Whether script is active
      - `sort_order` (integer) - Order of execution
      - `description` (text) - Description of the script
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)

  2. Security
    - Enable RLS on `head_scripts` table
    - Add policy for public read access
    - Add policies for admin insert/update/delete
*/

CREATE TABLE IF NOT EXISTS head_scripts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  script text NOT NULL DEFAULT '',
  position text NOT NULL DEFAULT 'bottom',
  is_active boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0,
  description text NOT NULL DEFAULT '',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE head_scripts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view active head scripts"
  ON head_scripts
  FOR SELECT
  TO public
  USING (true);

CREATE POLICY "Admins can insert head scripts"
  ON head_scripts
  FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM admin_profiles
      WHERE admin_profiles.id = auth.uid()
    )
  );

CREATE POLICY "Admins can update head scripts"
  ON head_scripts
  FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM admin_profiles
      WHERE admin_profiles.id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM admin_profiles
      WHERE admin_profiles.id = auth.uid()
    )
  );

CREATE POLICY "Admins can delete head scripts"
  ON head_scripts
  FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM admin_profiles
      WHERE admin_profiles.id = auth.uid()
    )
  );
