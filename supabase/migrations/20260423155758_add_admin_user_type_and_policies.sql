/*
  # Add admin user_type and management policies

  1. Changes
    - Extend user_type CHECK to allow 'admin' in addition to 'internal' and 'external'
    - Add RLS policy so admins can read all profiles
    - Add RLS policy so admins can update any profile's user_type
    - Add RLS policy so admins can insert new profiles (to add users from the app)

  2. Security
    - Only admin users (user_type = 'admin') can manage other users
    - Regular users still can only read/insert their own profile
*/

ALTER TABLE user_profiles DROP CONSTRAINT IF EXISTS user_profiles_user_type_check;
ALTER TABLE user_profiles ADD CONSTRAINT user_profiles_user_type_check
  CHECK (user_type IN ('internal', 'external', 'admin'));

-- Admins can read all profiles
CREATE POLICY "Admins can read all profiles"
  ON user_profiles FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM user_profiles up
      WHERE up.id = auth.uid() AND up.user_type = 'admin'
    )
  );

-- Admins can update any profile
CREATE POLICY "Admins can update any profile"
  ON user_profiles FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM user_profiles up
      WHERE up.id = auth.uid() AND up.user_type = 'admin'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM user_profiles up
      WHERE up.id = auth.uid() AND up.user_type = 'admin'
    )
  );

-- Admins can insert profiles for other users
CREATE POLICY "Admins can insert profiles"
  ON user_profiles FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM user_profiles up
      WHERE up.id = auth.uid() AND up.user_type = 'admin'
    )
  );
