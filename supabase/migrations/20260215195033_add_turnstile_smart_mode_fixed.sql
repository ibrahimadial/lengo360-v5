/*
  # Add Turnstile Smart Mode

  1. Changes
    - Add `turnstile_smart_mode` column to platform_settings
    - Smart Mode allows graceful degradation when Turnstile is misconfigured
    - Logs warnings but allows access (temporary fix for production)

  2. Security
    - Smart Mode should only be enabled temporarily during configuration
    - Disable it once Turnstile is properly set up on frontend
*/

-- Add turnstile_smart_mode column
ALTER TABLE platform_settings 
ADD COLUMN IF NOT EXISTS turnstile_smart_mode BOOLEAN DEFAULT false;

-- Enable Smart Mode by default to unblock production (for all rows)
UPDATE platform_settings 
SET turnstile_smart_mode = true;

COMMENT ON COLUMN platform_settings.turnstile_smart_mode IS 'Mode permissif pour Turnstile - permet connexion même si token manquant/invalide (à désactiver une fois frontend configuré)';
