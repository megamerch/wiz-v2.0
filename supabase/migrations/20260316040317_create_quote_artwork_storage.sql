/*
  # Create quote artwork storage bucket

  1. Storage
    - Create `quote-artwork` bucket for customer-uploaded artwork files
    - Public read access so download links work in emails
  2. Security
    - Allow anonymous uploads (customers submitting quotes are not authenticated)
    - Allow public read access for download links in quote emails
*/

INSERT INTO storage.buckets (id, name, public)
VALUES ('quote-artwork', 'quote-artwork', true)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Allow anonymous uploads to quote-artwork"
  ON storage.objects FOR INSERT
  TO anon, authenticated
  WITH CHECK (bucket_id = 'quote-artwork');

CREATE POLICY "Allow public read of quote-artwork"
  ON storage.objects FOR SELECT
  TO anon, authenticated
  USING (bucket_id = 'quote-artwork');
