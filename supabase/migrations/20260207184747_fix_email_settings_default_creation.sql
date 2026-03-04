/*
  # Fix Email Settings - Create Default Settings for All Companies

  1. Changes
    - Insert default email settings for all companies without settings
    - Create trigger to automatically create email settings on company creation
    - Use platform Elastic Email by default

  2. Security
    - Maintains existing RLS policies
*/

-- Insert default email settings for all companies that don't have any
INSERT INTO email_settings (
  company_id,
  active_provider,
  use_platform_credentials,
  from_email,
  from_name,
  is_active,
  is_verified
)
SELECT 
  c.id,
  'elastic_email'::text,
  true,
  COALESCE(
    (SELECT sender_email FROM platform_settings LIMIT 1),
    'noreply@lengo360.com'
  ),
  c.name,
  true,
  true
FROM companies c
WHERE NOT EXISTS (
  SELECT 1 FROM email_settings es WHERE es.company_id = c.id
)
ON CONFLICT (company_id) DO NOTHING;

-- Create function to create default email settings
CREATE OR REPLACE FUNCTION create_default_email_settings()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  INSERT INTO email_settings (
    company_id,
    active_provider,
    use_platform_credentials,
    from_email,
    from_name,
    is_active,
    is_verified
  )
  VALUES (
    NEW.id,
    'elastic_email',
    true,
    COALESCE(
      (SELECT sender_email FROM platform_settings LIMIT 1),
      'noreply@lengo360.com'
    ),
    NEW.name,
    true,
    true
  )
  ON CONFLICT (company_id) DO NOTHING;
  
  RETURN NEW;
END;
$$;

-- Create trigger to automatically create email settings
DROP TRIGGER IF EXISTS trigger_create_default_email_settings ON companies;
CREATE TRIGGER trigger_create_default_email_settings
  AFTER INSERT ON companies
  FOR EACH ROW
  EXECUTE FUNCTION create_default_email_settings();