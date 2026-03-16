/*
  # Create Admin Profiles Table

  1. New Tables
    - `admin_profiles`
      - `id` (uuid, primary key, references auth.users) - User ID from Supabase Auth
      - `email` (text) - Admin email
      - `display_name` (text) - Display name
      - `created_at` (timestamptz) - Creation timestamp

  2. Security
    - RLS enabled
    - Admins can view and update their own profile
*/

CREATE TABLE IF NOT EXISTS admin_profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id),
  email text NOT NULL DEFAULT '',
  display_name text DEFAULT '',
  created_at timestamptz DEFAULT now()
);

ALTER TABLE admin_profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can view own profile"
  ON admin_profiles FOR SELECT
  TO authenticated
  USING (auth.uid() = id);

CREATE POLICY "Admins can update own profile"
  ON admin_profiles FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);
