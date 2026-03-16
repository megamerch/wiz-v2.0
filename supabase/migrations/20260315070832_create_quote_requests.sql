/*
  # Create Quote Requests Table

  1. New Tables
    - `quote_requests`
      - `id` (uuid, primary key) - Unique identifier for each quote
      - `created_at` (timestamptz) - Timestamp when quote was submitted
      - `name` (text) - Customer name
      - `email` (text) - Customer email
      - `phone` (text) - Customer phone number
      - `company` (text) - Customer company name
      - `service` (text) - Service type requested
      - `message` (text) - General message/requirements
      - `decoration_type` (text) - Type of decoration (printing/embroidery)
      - `print_size` (text) - Required print size
      - `print_positions` (jsonb) - Array of print positions with colors
      - `product_lines` (jsonb) - Array of product line items
      - `status` (text) - Quote status (new, in_progress, quoted, completed)
      - `admin_notes` (text) - Internal admin notes

  2. Security
    - Enable RLS on `quote_requests` table
    - Add policy for public insert (anyone can submit a quote)
    - Add policy for admin read/update (authenticated admins can view/manage quotes)
*/

CREATE TABLE IF NOT EXISTS quote_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at timestamptz DEFAULT now(),
  name text NOT NULL,
  email text NOT NULL,
  phone text,
  company text,
  service text,
  message text NOT NULL,
  decoration_type text,
  print_size text,
  print_positions jsonb DEFAULT '[]'::jsonb,
  product_lines jsonb DEFAULT '[]'::jsonb,
  status text DEFAULT 'new',
  admin_notes text
);

ALTER TABLE quote_requests ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can submit quote requests"
  ON quote_requests
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);

CREATE POLICY "Admins can view all quote requests"
  ON quote_requests
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM admin_profiles
      WHERE admin_profiles.id = auth.uid()
    )
  );

CREATE POLICY "Admins can update quote requests"
  ON quote_requests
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

CREATE INDEX IF NOT EXISTS idx_quote_requests_status ON quote_requests(status);
CREATE INDEX IF NOT EXISTS idx_quote_requests_created_at ON quote_requests(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_quote_requests_email ON quote_requests(email);
