/*
  # Add Business Type Selection Toggle to Platform Settings

  1. Changes
    - Add `enable_business_type_selection` column to allow/disallow business type selection during registration
    - Add `default_business_type` column to set the default type when selection is disabled
    - Set defaults: enabled = true (current behavior), default_business_type = 'both'

  2. Purpose
    - Allow platform admins to control whether users can choose their business type during registration
    - Simplify registration process if needed by forcing a default business type
*/

-- Add columns to platform_settings
ALTER TABLE platform_settings
ADD COLUMN IF NOT EXISTS enable_business_type_selection boolean DEFAULT true,
ADD COLUMN IF NOT EXISTS default_business_type text DEFAULT 'both' CHECK (default_business_type IN ('products', 'services', 'both'));

-- Update existing row if exists
UPDATE platform_settings
SET 
  enable_business_type_selection = true,
  default_business_type = 'both';

-- Add comment for documentation
COMMENT ON COLUMN platform_settings.enable_business_type_selection IS 'Allow users to choose their business type during registration';
COMMENT ON COLUMN platform_settings.default_business_type IS 'Default business type when selection is disabled (products, services, or both)';