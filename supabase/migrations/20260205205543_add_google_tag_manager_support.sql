/*
  # Ajouter le support de Google Tag Manager

  1. Modifications
    - Ajouter la colonne `google_tag_manager_id` à la table `platform_settings`
    - Format : GTM-XXXXXXX
    - Permet d'utiliser Google Tag Manager en plus de Google Analytics

  2. Notes
    - GTM est différent de Google Analytics
    - GTM utilise un conteneur qui peut gérer plusieurs outils de tracking
    - Format d'ID : GTM-XXXXXXX (ex: GTM-K7WM6GLC)
*/

-- Ajouter la colonne pour Google Tag Manager
ALTER TABLE platform_settings
ADD COLUMN IF NOT EXISTS google_tag_manager_id text;

-- Ajouter un commentaire pour documenter la colonne
COMMENT ON COLUMN platform_settings.google_tag_manager_id IS 'ID du conteneur Google Tag Manager (format: GTM-XXXXXXX)';
