/*
  # Ajout du support HyperPing pour le monitoring

  1. Modifications
    - Ajoute les colonnes pour HyperPing à `platform_settings`
    - Ajoute une colonne pour choisir le provider de monitoring (statuspage ou hyperping)
    - Ajoute les colonnes pour la configuration HyperPing (API key, monitor ID)

  2. Colonnes ajoutées
    - `monitoring_provider`: Provider de monitoring à utiliser (statuspage, hyperping, ou null pour désactiver)
    - `hyperping_enabled`: Active/désactive HyperPing
    - `hyperping_api_key`: Clé API HyperPing
    - `hyperping_monitor_id`: ID du moniteur HyperPing
    - `hyperping_show_footer`: Afficher le badge HyperPing dans le footer
*/

-- Ajouter les colonnes pour HyperPing
ALTER TABLE platform_settings
ADD COLUMN IF NOT EXISTS monitoring_provider text CHECK (monitoring_provider IN ('statuspage', 'hyperping')),
ADD COLUMN IF NOT EXISTS hyperping_enabled boolean DEFAULT false,
ADD COLUMN IF NOT EXISTS hyperping_api_key text,
ADD COLUMN IF NOT EXISTS hyperping_monitor_id text,
ADD COLUMN IF NOT EXISTS hyperping_show_footer boolean DEFAULT true;

-- Mettre à jour le provider par défaut si StatusPage est activé
UPDATE platform_settings
SET monitoring_provider = 'statuspage'
WHERE statuspage_enabled = true AND monitoring_provider IS NULL;
