/*
  # Add OTP Login Setting to Platform Settings

  1. Changes
    - Add `require_otp_login` column to platform_settings
    - Enables/disables mandatory OTP verification at login
    - Default is false (disabled)

  2. Security
    - Column with default value
    - No RLS changes needed (already handled)
*/

-- Add OTP login requirement column
ALTER TABLE platform_settings
ADD COLUMN IF NOT EXISTS require_otp_login boolean DEFAULT false;

-- Add comment for documentation
COMMENT ON COLUMN platform_settings.require_otp_login IS 'When true, all users must verify OTP code sent by email during login';