/*
  # Allow admin users to read all sales records

  1. Changes
    - Adds SELECT policy on sales_records for admin user_type
    - Admins can see every row regardless of cluster

  2. Security
    - Only users whose profile has user_type = 'admin' benefit from this policy
*/

CREATE POLICY "Admin users can read all sales records"
  ON sales_records FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM user_profiles
      WHERE user_profiles.id = auth.uid()
      AND user_profiles.user_type = 'admin'
    )
  );
