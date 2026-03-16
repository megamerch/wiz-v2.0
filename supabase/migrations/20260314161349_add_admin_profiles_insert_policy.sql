/*
  # Add INSERT policy for admin_profiles

  1. Changes
    - Add INSERT policy to allow authenticated users to create their admin profile during registration
  
  2. Security
    - Policy ensures users can only create a profile for their own user ID
    - Uses auth.uid() to validate ownership
*/

DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE tablename = 'admin_profiles' 
    AND policyname = 'Users can create own admin profile'
  ) THEN
    CREATE POLICY "Users can create own admin profile"
      ON admin_profiles
      FOR INSERT
      TO authenticated
      WITH CHECK (auth.uid() = id);
  END IF;
END $$;