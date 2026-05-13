/*
  # Create sales_records table

  1. New Tables
    - `sales_records`
      - `id` (uuid, primary key)
      - `lead_name` (text)
      - `email` (text)
      - `facebook_profile` (text)
      - `sales_call_date` (date, nullable)
      - `sales_closer` (text, nullable)
      - `date_paid` (date, nullable)
      - `amount_paid` (numeric)
      - `payment_screenshot` (text array)
      - `payment_link_used` (text)
      - `cluster_name` (text)
      - `cluster_id` (text)
      - `payment_status` (text)
      - `payment_option_used` (text array)
      - `account_status` (text)
      - `package_avail` (text, nullable)
      - `synced_at` (timestamptz, when last synced from external API)

  2. Security
    - Enable RLS
    - Internal users (user_type = 'internal') can read all records
    - External users (user_type = 'external') can only read external cluster records
    - Service role (edge function) can insert/update records

  3. Notes
    - email + cluster_id used as unique constraint to upsert on sync
    - synced_at tracks freshness of data
*/

CREATE TABLE IF NOT EXISTS sales_records (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  lead_name text NOT NULL DEFAULT '',
  email text NOT NULL DEFAULT '',
  facebook_profile text NOT NULL DEFAULT '',
  sales_call_date date NULL,
  sales_closer text NULL,
  date_paid date NULL,
  amount_paid numeric NOT NULL DEFAULT 0,
  payment_screenshot text[] NOT NULL DEFAULT '{}',
  payment_link_used text NOT NULL DEFAULT '',
  cluster_name text NOT NULL DEFAULT '',
  cluster_id text NOT NULL DEFAULT '',
  payment_status text NOT NULL DEFAULT '',
  payment_option_used text[] NOT NULL DEFAULT '{}',
  account_status text NOT NULL DEFAULT '',
  package_avail text NULL,
  synced_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (email, cluster_id)
);

ALTER TABLE sales_records ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Internal users can read all sales records"
  ON sales_records FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM user_profiles
      WHERE user_profiles.id = auth.uid()
      AND user_profiles.user_type = 'internal'
    )
  );

CREATE POLICY "External users can read external cluster records"
  ON sales_records FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM user_profiles
      WHERE user_profiles.id = auth.uid()
      AND user_profiles.user_type = 'external'
    )
    AND upper(cluster_name) LIKE '%EXTERNAL%'
  );
