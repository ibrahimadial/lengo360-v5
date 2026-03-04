/*
  # Ajouter configuration des pages protégées par Turnstile

  1. Nouvelles colonnes
    - `turnstile_protected_pages` (text[]) - Liste des pages où Turnstile est actif
    - `turnstile_protect_login` (boolean) - Activer sur /login
    - `turnstile_protect_signup` (boolean) - Activer sur /signup
    - `turnstile_protect_password_reset` (boolean) - Activer sur /password-reset
    - `turnstile_protect_portal_login` (boolean) - Activer sur /portal-login

  2. Valeurs par défaut
    - Protection uniquement sur pages d'authentification
    - PAS sur dashboard, workspace, api, etc.
*/

-- Ajouter les colonnes de configuration des pages protégées
ALTER TABLE platform_settings
ADD COLUMN IF NOT EXISTS turnstile_protect_login boolean DEFAULT true,
ADD COLUMN IF NOT EXISTS turnstile_protect_signup boolean DEFAULT true,
ADD COLUMN IF NOT EXISTS turnstile_protect_password_reset boolean DEFAULT true,
ADD COLUMN IF NOT EXISTS turnstile_protect_portal_login boolean DEFAULT true,
ADD COLUMN IF NOT EXISTS turnstile_protected_pages text[] DEFAULT ARRAY['/login', '/signup', '/register', '/forgot-password', '/reset-password', '/portal-login'];

-- Mettre à jour les paramètres existants avec les valeurs par défaut
UPDATE platform_settings
SET
  turnstile_protect_login = COALESCE(turnstile_protect_login, true),
  turnstile_protect_signup = COALESCE(turnstile_protect_signup, true),
  turnstile_protect_password_reset = COALESCE(turnstile_protect_password_reset, true),
  turnstile_protect_portal_login = COALESCE(turnstile_protect_portal_login, true),
  turnstile_protected_pages = COALESCE(turnstile_protected_pages, ARRAY['/login', '/signup', '/register', '/forgot-password', '/reset-password', '/portal-login']);

-- Commentaires pour documentation
COMMENT ON COLUMN platform_settings.turnstile_protect_login IS 'Activer Cloudflare Turnstile sur la page /login';
COMMENT ON COLUMN platform_settings.turnstile_protect_signup IS 'Activer Cloudflare Turnstile sur la page /signup';
COMMENT ON COLUMN platform_settings.turnstile_protect_password_reset IS 'Activer Cloudflare Turnstile sur /forgot-password et /reset-password';
COMMENT ON COLUMN platform_settings.turnstile_protect_portal_login IS 'Activer Cloudflare Turnstile sur la page /portal-login (portail admin)';
COMMENT ON COLUMN platform_settings.turnstile_protected_pages IS 'Liste complète des pages protégées par Cloudflare Turnstile';
