/*
  # Suppression de Google Analytics ID

  1. Modifications
    - Supprime la colonne `google_analytics_id` de la table `platform_settings`
    - Google Tag Manager (GTM) est maintenant la seule méthode recommandée pour gérer Google Analytics

  2. Raison
    - GTM offre plus de flexibilité et permet de gérer tous les outils de tracking depuis une seule interface
    - Simplifie la configuration et évite la duplication
*/

-- Supprimer la colonne google_analytics_id
ALTER TABLE platform_settings
DROP COLUMN IF EXISTS google_analytics_id;
