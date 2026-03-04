/*
  # Ajouter product_id à supplier_invoice_items

  1. Colonne à ajouter
    - product_id: Référence vers le produit/service (nullable)

  2. Raison
    - Permet de lier les items de facture fournisseur aux produits
    - Facilite le suivi des achats par produit
    - Cohérence avec invoice_items et order_items

  3. Sécurité
    - Aucun impact sur les RLS existantes
*/

-- Ajouter la colonne product_id
ALTER TABLE supplier_invoice_items
ADD COLUMN IF NOT EXISTS product_id uuid REFERENCES products(id) ON DELETE SET NULL;

-- Créer un index pour les recherches
CREATE INDEX IF NOT EXISTS idx_supplier_invoice_items_product_id 
ON supplier_invoice_items(product_id);

COMMENT ON COLUMN supplier_invoice_items.product_id IS 
'Référence vers le produit/service acheté (nullable)';
