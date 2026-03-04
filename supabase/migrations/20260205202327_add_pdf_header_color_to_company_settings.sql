/*
  # Ajouter la couleur personnalisable de la barre d'en-tête des PDF

  1. Modifications
    - Ajouter la colonne `pdf_header_color` à la table `company_settings`
    - Valeur par défaut : #FF7F00 (orange actuel)
    - Permet aux entreprises de personnaliser la couleur de la barre décorative en haut des PDF

  2. Notes
    - La couleur est stockée au format hexadécimal (#RRGGBB)
    - Utilisée dans les factures, devis et reçus
*/

-- Ajouter la colonne pour la couleur de la barre d'en-tête des PDF
ALTER TABLE company_settings
ADD COLUMN IF NOT EXISTS pdf_header_color text DEFAULT '#FF7F00';

-- Ajouter un commentaire pour documenter la colonne
COMMENT ON COLUMN company_settings.pdf_header_color IS 'Couleur de la barre décorative en haut des PDF (format hexadécimal #RRGGBB)';
