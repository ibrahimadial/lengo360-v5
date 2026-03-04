/*
  # Ajouter les indexes manquants pour les clés étrangères de shipments

  1. Nouveaux indexes
    - Index sur warehouse_id pour optimiser les jointures
    - Index sur invoice_id pour optimiser les jointures
    - Index sur customer_id pour optimiser les jointures
    - Index sur order_id pour optimiser les jointures
    
  2. Sécurité
    - Aucune modification RLS nécessaire
*/

-- Créer les index pour améliorer les performances
CREATE INDEX IF NOT EXISTS idx_shipments_warehouse_id ON shipments(warehouse_id);
CREATE INDEX IF NOT EXISTS idx_shipments_invoice_id ON shipments(invoice_id);
CREATE INDEX IF NOT EXISTS idx_shipments_customer_id ON shipments(customer_id);
CREATE INDEX IF NOT EXISTS idx_shipments_order_id ON shipments(order_id);
CREATE INDEX IF NOT EXISTS idx_shipments_company_id ON shipments(company_id);
CREATE INDEX IF NOT EXISTS idx_shipments_created_at ON shipments(created_at DESC);