/*
  # Add StatusPage Settings to Platform Settings

  1. Changes
    - Add `statuspage_enabled` column to enable/disable StatusPage integration
    - Add `statuspage_api_url` column for the StatusPage API URL
    - Add `statuspage_page_id` column for the optional page ID
    - Add `statuspage_show_footer` column to control footer display

  2. Default Values
    - statuspage_enabled: false (disabled by default)
    - statuspage_api_url: 'https://lengo360.statuspage.io/api'
    - statuspage_show_footer: true
*/

-- Add StatusPage settings columns
DO $$
BEGIN
  -- Add statuspage_enabled column if it doesn't exist
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'platform_settings' AND column_name = 'statuspage_enabled'
  ) THEN
    ALTER TABLE platform_settings ADD COLUMN statuspage_enabled boolean DEFAULT false;
  END IF;

  -- Add statuspage_api_url column if it doesn't exist
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'platform_settings' AND column_name = 'statuspage_api_url'
  ) THEN
    ALTER TABLE platform_settings ADD COLUMN statuspage_api_url text DEFAULT 'https://lengo360.statuspage.io/api';
  END IF;

  -- Add statuspage_page_id column if it doesn't exist
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'platform_settings' AND column_name = 'statuspage_page_id'
  ) THEN
    ALTER TABLE platform_settings ADD COLUMN statuspage_page_id text;
  END IF;

  -- Add statuspage_show_footer column if it doesn't exist
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'platform_settings' AND column_name = 'statuspage_show_footer'
  ) THEN
    ALTER TABLE platform_settings ADD COLUMN statuspage_show_footer boolean DEFAULT true;
  END IF;
END $$;

-- Update existing platform settings with default values
UPDATE platform_settings
SET
  statuspage_enabled = COALESCE(statuspage_enabled, false),
  statuspage_api_url = COALESCE(statuspage_api_url, 'https://lengo360.statuspage.io/api'),
  statuspage_show_footer = COALESCE(statuspage_show_footer, true)
WHERE id = '00000000-0000-0000-0000-000000000001';
