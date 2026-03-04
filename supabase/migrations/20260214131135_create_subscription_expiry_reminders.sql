/*
  # Create Subscription Expiry Reminders System

  1. New Tables
    - `subscription_expiry_reminders`
      - `id` (uuid, primary key)
      - `company_id` (uuid, foreign key to companies)
      - `subscription_id` (uuid, foreign key to company_subscriptions)
      - `reminder_type` (text) - '25_days' or '1_day'
      - `sent_at` (timestamptz) - When the reminder was sent
      - `email_sent` (boolean) - Whether email was sent successfully
      - `sms_sent` (boolean) - Whether SMS was sent successfully
      - `expiry_date` (date) - The expiry date at time of sending
      - `company_name` (text) - Company name for reference
      - `company_email` (text) - Email address used
      - `company_phone` (text) - Phone number used for SMS
      - `created_at` (timestamptz)

  2. Security
    - Enable RLS
    - Portal admins can view all reminders
    - Companies can view their own reminders

  3. Indexes
    - Index on company_id for fast lookups
    - Index on subscription_id for fast lookups
    - Composite index on (subscription_id, reminder_type) to prevent duplicates
*/

-- Create the subscription_expiry_reminders table
CREATE TABLE IF NOT EXISTS subscription_expiry_reminders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid REFERENCES companies(id) ON DELETE CASCADE NOT NULL,
  subscription_id uuid REFERENCES company_subscriptions(id) ON DELETE CASCADE NOT NULL,
  reminder_type text NOT NULL CHECK (reminder_type IN ('25_days', '1_day')),
  sent_at timestamptz DEFAULT now(),
  email_sent boolean DEFAULT false,
  sms_sent boolean DEFAULT false,
  expiry_date date NOT NULL,
  company_name text NOT NULL,
  company_email text,
  company_phone text,
  created_at timestamptz DEFAULT now()
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_subscription_expiry_reminders_company_id
  ON subscription_expiry_reminders(company_id);

CREATE INDEX IF NOT EXISTS idx_subscription_expiry_reminders_subscription_id
  ON subscription_expiry_reminders(subscription_id);

CREATE INDEX IF NOT EXISTS idx_subscription_expiry_reminders_reminder_type
  ON subscription_expiry_reminders(reminder_type);

-- Unique constraint to prevent sending same reminder twice
CREATE UNIQUE INDEX IF NOT EXISTS idx_subscription_expiry_reminders_unique
  ON subscription_expiry_reminders(subscription_id, reminder_type, expiry_date);

-- Enable RLS
ALTER TABLE subscription_expiry_reminders ENABLE ROW LEVEL SECURITY;

-- Portal admins can view all reminders (RLS disabled for portal via disable_rls migration)
-- Companies can view their own reminders
CREATE POLICY "Companies can view their own expiry reminders"
  ON subscription_expiry_reminders FOR SELECT
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

-- Service role can insert reminders (used by Edge Function)
CREATE POLICY "Service role can insert expiry reminders"
  ON subscription_expiry_reminders FOR INSERT
  TO service_role
  WITH CHECK (true);

-- Add comment
COMMENT ON TABLE subscription_expiry_reminders IS 'Tracks subscription expiry reminders sent to companies at 25 days and 1 day before expiration';
