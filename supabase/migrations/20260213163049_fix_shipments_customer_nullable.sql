/*
  # Corriger customer_id dans shipments pour qu'il soit nullable

  1. Modifications
    - Modifier customer_id pour qu'il soit nullable (certaines expéditions peuvent ne pas avoir de client direct)
    
  2. Sécurité
    - Aucune modification RLS nécessaire
*/

-- Modifier la contrainte NOT NULL sur customer_id si elle existe
ALTER TABLE shipments 
ALTER COLUMN customer_id DROP NOT NULL;