/*
  # Add Turnstile Protection for Contact Page

  1. Changes
    - Add `turnstile_protect_contact` column to enable/disable Turnstile on /contact page
    - Update protected pages array to include /contact

  2. Default Values
    - turnstile_protect_contact: true (enabled by default for spam protection)
*/

-- Add column for contact page protection
ALTER TABLE platform_settings
ADD COLUMN IF NOT EXISTS turnstile_protect_contact boolean DEFAULT true;

-- Update existing settings to include contact page protection
UPDATE platform_settings
SET
  turnstile_protect_contact = COALESCE(turnstile_protect_contact, true),
  turnstile_protected_pages = CASE
    WHEN turnstile_protected_pages IS NULL THEN
      ARRAY['/login', '/signup', '/register', '/forgot-password', '/reset-password', '/portal-login', '/contact']
    WHEN NOT '/contact' = ANY(turnstile_protected_pages) THEN
      array_append(turnstile_protected_pages, '/contact')
    ELSE
      turnstile_protected_pages
  END;

-- Add documentation comment
COMMENT ON COLUMN platform_settings.turnstile_protect_contact IS 'Activer Cloudflare Turnstile sur la page /contact pour prévenir le spam';
