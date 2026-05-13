/*
  # Fix recursive RLS on user_profiles for admin

  ## Problem
  The "Admins can read all profiles" policy checks user_type by querying
  user_profiles itself, creating a recursive RLS evaluation that can fail
  silently and return null for the admin's own profile lookup.

  ## Fix
  - Drop the recursive "Admins can read all profiles" policy
  - The existing "Users can read own profile" policy (auth.uid() = id) already
    lets admins read their own row — that's all we need for the profile fetch
  - Create a security-definer helper function to safely check admin status
    without triggering recursive RLS
  - Recreate admin policies using the helper function
*/

-- Helper function: checks if the calling user is admin (bypasses RLS)
CREATE OR REPLACE FUNCTION is_admin()
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
STABLE
AS $$
  SELECT EXISTS (
    SELECT 1 FROM user_profiles
    WHERE id = auth.uid() AND user_type = 'admin'
  );
$$;

-- Drop old recursive policies
DROP POLICY IF EXISTS "Admins can read all profiles" ON user_profiles;
DROP POLICY IF EXISTS "Admins can update any profile" ON user_profiles;
DROP POLICY IF EXISTS "Admins can insert profiles" ON user_profiles;

-- Recreate using the non-recursive helper
CREATE POLICY "Admins can read all profiles"
  ON user_profiles FOR SELECT
  TO authenticated
  USING (is_admin());

CREATE POLICY "Admins can update any profile"
  ON user_profiles FOR UPDATE
  TO authenticated
  USING (is_admin())
  WITH CHECK (is_admin());

CREATE POLICY "Admins can insert profiles"
  ON user_profiles FOR INSERT
  TO authenticated
  WITH CHECK (is_admin());

-- Also fix sales_records admin policy the same way
DROP POLICY IF EXISTS "Admin users can read all sales records" ON sales_records;

CREATE POLICY "Admin users can read all sales records"
  ON sales_records FOR SELECT
  TO authenticated
  USING (is_admin());
