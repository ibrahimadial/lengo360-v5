/*
  # Nettoyer les notes des mouvements de stock

  1. Modifications
    - Met à jour les notes des mouvements de stock existants
    - Remplace "Vente PDV - Facture POS-..." par un format simplifié
    - Simplifie le format des notes pour une meilleure lisibilité

  2. Sécurité
    - Opération de mise à jour sûre sur les données existantes
*/

-- Mettre à jour toutes les notes qui contiennent "Vente PDV - Facture"
UPDATE stock_movements
SET notes = CASE
  -- Cas 1: Stock boutique avec POS-timestamp
  WHEN notes LIKE 'Vente PDV - Facture POS-%- Stock boutique' THEN
    'Vente Ticket - Stock boutique'

  -- Cas 2: Stock entrepôt avec POS-timestamp
  WHEN notes LIKE 'Vente PDV - Facture POS-%- Stock entrepôt' THEN
    'Vente Ticket - Stock entrepôt'

  -- Cas 3: Stock manquant avec POS-timestamp
  WHEN notes LIKE 'Vente PDV - Facture POS-%- Stock manquant' THEN
    'Vente Ticket - Stock manquant'

  -- Cas 4: Stock boutique sans POS
  WHEN notes LIKE 'Vente PDV - Facture FAC-%- Stock boutique' THEN
    REPLACE(notes, 'Vente PDV - Facture', 'Vente')

  -- Cas 5: Stock entrepôt sans POS
  WHEN notes LIKE 'Vente PDV - Facture FAC-%- Stock entrepôt' THEN
    REPLACE(notes, 'Vente PDV - Facture', 'Vente')

  -- Cas 6: Stock manquant sans POS
  WHEN notes LIKE 'Vente PDV - Facture FAC-%- Stock manquant' THEN
    REPLACE(notes, 'Vente PDV - Facture', 'Vente')

  ELSE notes
END
WHERE notes LIKE 'Vente PDV - Facture%';
