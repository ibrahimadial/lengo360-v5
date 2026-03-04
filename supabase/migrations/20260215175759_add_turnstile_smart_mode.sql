/*
  # Ajouter mode intelligent pour Cloudflare Turnstile
  
  1. Changements
    - Ajoute `turnstile_strict_mode` : Mode strict (bloque) ou tolérant (fallback)
    - Ajoute `turnstile_timeout_seconds` : Temps avant déblocage automatique
    - Par défaut: mode tolérant avec timeout de 10 secondes
    
  2. Sécurité
    - Mode tolérant : Si Turnstile échoue, log mais laisse passer
    - Mode strict : Bloque tant que Turnstile n'est pas validé
*/

-- Ajouter les colonnes de configuration Turnstile intelligent
ALTER TABLE platform_settings
ADD COLUMN IF NOT EXISTS turnstile_strict_mode boolean DEFAULT false,
ADD COLUMN IF NOT EXISTS turnstile_timeout_seconds integer DEFAULT 10;

-- Mettre à jour les paramètres existants en mode tolérant par défaut
UPDATE platform_settings
SET 
  turnstile_strict_mode = false,
  turnstile_timeout_seconds = 10
WHERE id IS NOT NULL;

-- Ajouter un commentaire explicatif
COMMENT ON COLUMN platform_settings.turnstile_strict_mode IS 
'Mode strict (true) = bloque totalement si échec | Mode tolérant (false) = permet accès après timeout';

COMMENT ON COLUMN platform_settings.turnstile_timeout_seconds IS 
'Délai en secondes avant déblocage automatique en mode tolérant (défaut: 10s)';
