/*
  # Initialiser la configuration PDF par défaut

  1. Changes
    - Initialise pdf_config avec des valeurs par défaut pour toutes les entreprises
    - Applique la même configuration pour devis, factures et bons de commande

  2. Configuration par défaut
    - Marges: 15mm de tous les côtés
    - Polices: Optimisées pour la lisibilité
    - Couleurs: Thème professionnel gris/noir
    - Affichage: Logo, cachet, numéros de page, bordures activés
    - Lignes alternées: Oui pour meilleure lisibilité
*/

-- Configuration JSON par défaut pour les PDF
DO $$
DECLARE
  default_config jsonb := '{
    "quote": {
      "margins": {
        "top": 15,
        "bottom": 15,
        "left": 15,
        "right": 15
      },
      "spacing": {
        "headerToContent": 10,
        "itemsSection": 10,
        "betweenItems": 0.5,
        "totalsSection": 8
      },
      "fonts": {
        "headerTitle": 22,
        "headerInfo": 9,
        "sectionTitle": 11,
        "itemContent": 9,
        "itemHeader": 10,
        "totalsLabel": 10,
        "totalsValue": 11,
        "footer": 8
      },
      "columns": {
        "descriptionWidth": 80,
        "quantityWidth": 20,
        "unitPriceWidth": 30,
        "totalWidth": 30
      },
      "lineHeights": {
        "itemRow": 8,
        "headerRow": 10
      },
      "lineWidths": {
        "horizontalSeparator": 0.1,
        "verticalBorder": 0.1,
        "tableBorder": 0.3,
        "headerBar": 3
      },
      "lineOffsets": {
        "itemSeparator": 0,
        "tableBorders": 0,
        "headerLine": 0,
        "totalsSeparator": 0,
        "verticalBorder": 0
      },
      "colors": {
        "primaryText": "#1F2937",
        "secondaryText": "#6B7280",
        "tableHeaderBg": "#F3F4F6",
        "tableHeaderText": "#374151",
        "tableBorder": "#E5E7EB",
        "separatorLine": "#D1D5DB"
      },
      "display": {
        "showLogo": true,
        "showStamp": true,
        "showPageNumbers": true,
        "tableBorders": true,
        "alternateRowBg": true
      },
      "stamp": {
        "width": 40,
        "height": 40,
        "positionX": "right",
        "positionY": "bottom",
        "offsetX": -15,
        "offsetY": -50,
        "opacity": 1.0
      }
    },
    "invoice": {
      "margins": {
        "top": 15,
        "bottom": 15,
        "left": 15,
        "right": 15
      },
      "spacing": {
        "headerToContent": 10,
        "itemsSection": 10,
        "betweenItems": 0.5,
        "totalsSection": 8
      },
      "fonts": {
        "headerTitle": 22,
        "headerInfo": 9,
        "sectionTitle": 11,
        "itemContent": 9,
        "itemHeader": 10,
        "totalsLabel": 10,
        "totalsValue": 11,
        "footer": 8
      },
      "columns": {
        "descriptionWidth": 80,
        "quantityWidth": 20,
        "unitPriceWidth": 30,
        "totalWidth": 30
      },
      "lineHeights": {
        "itemRow": 8,
        "headerRow": 10
      },
      "lineWidths": {
        "horizontalSeparator": 0.1,
        "verticalBorder": 0.1,
        "tableBorder": 0.3,
        "headerBar": 3
      },
      "lineOffsets": {
        "itemSeparator": 0,
        "tableBorders": 0,
        "headerLine": 0,
        "totalsSeparator": 0,
        "verticalBorder": 0
      },
      "colors": {
        "primaryText": "#1F2937",
        "secondaryText": "#6B7280",
        "tableHeaderBg": "#F3F4F6",
        "tableHeaderText": "#374151",
        "tableBorder": "#E5E7EB",
        "separatorLine": "#D1D5DB"
      },
      "display": {
        "showLogo": true,
        "showStamp": true,
        "showPageNumbers": true,
        "tableBorders": true,
        "alternateRowBg": true
      },
      "stamp": {
        "width": 40,
        "height": 40,
        "positionX": "right",
        "positionY": "bottom",
        "offsetX": -15,
        "offsetY": -50,
        "opacity": 1.0
      }
    },
    "order": {
      "margins": {
        "top": 15,
        "bottom": 15,
        "left": 15,
        "right": 15
      },
      "spacing": {
        "headerToContent": 10,
        "itemsSection": 10,
        "betweenItems": 0.5,
        "totalsSection": 8
      },
      "fonts": {
        "headerTitle": 22,
        "headerInfo": 9,
        "sectionTitle": 11,
        "itemContent": 9,
        "itemHeader": 10,
        "totalsLabel": 10,
        "totalsValue": 11,
        "footer": 8
      },
      "columns": {
        "descriptionWidth": 80,
        "quantityWidth": 20,
        "unitPriceWidth": 30,
        "totalWidth": 30
      },
      "lineHeights": {
        "itemRow": 8,
        "headerRow": 10
      },
      "lineWidths": {
        "horizontalSeparator": 0.1,
        "verticalBorder": 0.1,
        "tableBorder": 0.3,
        "headerBar": 3
      },
      "lineOffsets": {
        "itemSeparator": 0,
        "tableBorders": 0,
        "headerLine": 0,
        "totalsSeparator": 0,
        "verticalBorder": 0
      },
      "colors": {
        "primaryText": "#1F2937",
        "secondaryText": "#6B7280",
        "tableHeaderBg": "#F3F4F6",
        "tableHeaderText": "#374151",
        "tableBorder": "#E5E7EB",
        "separatorLine": "#D1D5DB"
      },
      "display": {
        "showLogo": true,
        "showStamp": true,
        "showPageNumbers": true,
        "tableBorders": true,
        "alternateRowBg": true
      },
      "stamp": {
        "width": 40,
        "height": 40,
        "positionX": "right",
        "positionY": "bottom",
        "offsetX": -15,
        "offsetY": -50,
        "opacity": 1.0
      }
    }
  }'::jsonb;
BEGIN
  -- Mettre à jour toutes les entreprises qui n'ont pas encore de configuration PDF
  UPDATE company_settings
  SET
    pdf_config = default_config,
    updated_at = now()
  WHERE pdf_config IS NULL;

  -- Message de confirmation
  RAISE NOTICE 'Configuration PDF par défaut initialisée pour % entreprise(s)',
    (SELECT COUNT(*) FROM company_settings WHERE pdf_config IS NOT NULL);
END $$;
