/*
  # Ajouter la configuration visuelle des PDF

  1. Modifications
    - Ajoute une colonne `pdf_config` de type JSONB à `company_settings`
    - Contient tous les paramètres visuels personnalisables des PDF :
      * Marges (haut, bas, gauche, droite)
      * Espacements entre sections
      * Tailles de police (en-tête, contenu, totaux)
      * Largeurs de colonnes
      * Hauteur des lignes
      * Couleurs (texte, lignes de séparation)
      * Options d'affichage
*/

ALTER TABLE company_settings
ADD COLUMN IF NOT EXISTS pdf_config JSONB DEFAULT '{
  "margins": {
    "top": 20,
    "bottom": 20,
    "left": 15,
    "right": 15
  },
  "spacing": {
    "headerToContent": 10,
    "itemsSection": 5,
    "betweenItems": 4,
    "totalsSection": 8
  },
  "fonts": {
    "headerTitle": 16,
    "headerInfo": 9,
    "sectionTitle": 11,
    "itemContent": 9,
    "itemHeader": 10,
    "totalsLabel": 10,
    "totalsValue": 11,
    "footer": 8
  },
  "columns": {
    "descriptionWidth": 90,
    "quantityWidth": 20,
    "unitPriceWidth": 30,
    "totalWidth": 30
  },
  "lineHeights": {
    "itemRow": 7,
    "headerRow": 8
  },
  "colors": {
    "primaryText": "#1E1E1E",
    "secondaryText": "#666666",
    "tableHeaderBg": "#F3F4F6",
    "tableHeaderText": "#1F2937",
    "tableBorder": "#E5E7EB",
    "separatorLine": "#D1D5DB"
  },
  "display": {
    "showLogo": true,
    "showStamp": true,
    "showColoredBar": true,
    "tableBorders": true,
    "alternateRowBg": false
  }
}'::jsonb;