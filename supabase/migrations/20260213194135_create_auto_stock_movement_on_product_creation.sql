/*
  # Créer automatiquement un mouvement de stock lors de la création d'un produit

  1. Fonctionnalité
    - Trigger automatique qui crée un mouvement de stock "in" quand un produit est créé avec une quantité > 0
    - Crée également l'enregistrement dans stock_levels
    - Utilise le premier entrepôt actif de l'entreprise

  2. Sécurité
    - Le trigger s'exécute avec les privilèges appropriés
    - Validation de la quantité et de l'existence d'un entrepôt
*/

-- Fonction pour créer automatiquement un mouvement de stock lors de la création d'un produit
CREATE OR REPLACE FUNCTION create_initial_stock_movement()
RETURNS TRIGGER AS $$
DECLARE
  v_warehouse_id uuid;
BEGIN
  -- Vérifier si le produit a une quantité initiale > 0 et est de type 'product'
  IF NEW.quantity_in_stock > 0 AND NEW.type = 'product' THEN
    
    -- Trouver le premier entrepôt actif de l'entreprise
    SELECT id INTO v_warehouse_id
    FROM warehouses
    WHERE company_id = NEW.company_id
      AND status = 'active'
      AND is_active = true
    ORDER BY created_at
    LIMIT 1;
    
    -- Si un entrepôt existe, créer le mouvement de stock
    IF v_warehouse_id IS NOT NULL THEN
      
      -- Créer le mouvement de stock
      INSERT INTO stock_movements (
        company_id,
        product_id,
        warehouse_id,
        movement_type,
        quantity,
        reference_document,
        document_type,
        movement_date,
        notes,
        created_at
      ) VALUES (
        NEW.company_id,
        NEW.id,
        v_warehouse_id,
        'in',
        NEW.quantity_in_stock,
        'STOCK-INITIAL-' || LPAD(FLOOR(RANDOM() * 999999)::TEXT, 6, '0'),
        'initial_stock',
        CURRENT_DATE,
        'Stock initial lors de la création du produit',
        now()
      );
      
      -- Créer ou mettre à jour le niveau de stock
      INSERT INTO stock_levels (
        company_id,
        product_id,
        warehouse_id,
        quantity,
        last_updated
      ) VALUES (
        NEW.company_id,
        NEW.id,
        v_warehouse_id,
        NEW.quantity_in_stock,
        now()
      );
      
    END IF;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Créer le trigger sur la table products
DROP TRIGGER IF EXISTS trigger_create_initial_stock_movement ON products;
CREATE TRIGGER trigger_create_initial_stock_movement
  AFTER INSERT ON products
  FOR EACH ROW
  EXECUTE FUNCTION create_initial_stock_movement();
