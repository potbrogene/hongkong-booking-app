/*
  # Add email column to user_profiles

  1. Changes
    - Adds `email` (text) column to `user_profiles`
    - Backfills existing rows from auth.users
    - Creates a trigger to auto-populate email on insert

  2. Notes
    - Email is read from auth.users and stored for easy identification in the dashboard
    - The trigger fires on INSERT so new profiles always have email set
*/

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'user_profiles' AND column_name = 'email'
  ) THEN
    ALTER TABLE user_profiles ADD COLUMN email text;
  END IF;
END $$;

-- Backfill existing rows
UPDATE user_profiles up
SET email = au.email
FROM auth.users au
WHERE up.id = au.id AND up.email IS NULL;

-- Trigger function to auto-set email on new profile insert
CREATE OR REPLACE FUNCTION set_user_profile_email()
RETURNS TRIGGER AS $$
BEGIN
  SELECT email INTO NEW.email FROM auth.users WHERE id = NEW.id;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS trg_set_user_profile_email ON user_profiles;

CREATE TRIGGER trg_set_user_profile_email
BEFORE INSERT ON user_profiles
FOR EACH ROW EXECUTE FUNCTION set_user_profile_email();
