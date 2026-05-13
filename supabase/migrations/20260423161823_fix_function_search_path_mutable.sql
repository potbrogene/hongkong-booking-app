/*
  # Fix Function Search Path Mutable

  Sets `search_path = ''` on both affected functions and uses fully-qualified
  schema references to prevent search_path injection attacks.

  1. Functions updated
    - `public.is_admin` — security-check function
    - `public.set_user_profile_email` — trigger function
  2. Security
    - Both functions now have `SET search_path = ''` to prevent mutable
      search_path exploitation by unprivileged roles.
*/

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_profiles
    WHERE id = auth.uid() AND user_type = 'admin'
  );
$$;

CREATE OR REPLACE FUNCTION public.set_user_profile_email()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  SELECT email INTO NEW.email FROM auth.users WHERE id = NEW.id;
  RETURN NEW;
END;
$$;
