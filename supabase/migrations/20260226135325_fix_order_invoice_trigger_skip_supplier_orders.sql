/*
  # Corriger le trigger de création de facture pour exclure les commandes fournisseur

  1. Problème
    - Le trigger `create_invoice_from_confirmed_order` essaie de créer une facture
      même pour les commandes fournisseur qui n'ont pas de customer_id
    - Cela cause une erreur de violation de contrainte NOT NULL sur customer_id

  2. Solution
    - Ne créer une facture automatique QUE pour les commandes client (order_type = 'customer' ou 'sales')
    - Les commandes fournisseur (order_type = 'supplier' ou 'purchase') ne doivent pas générer de facture

  3. Sécurité
    - Aucun impact sur la sécurité, amélioration de la logique métier
*/

-- ============================================================================
-- CORRIGER LA FONCTION DE CRÉATION AUTOMATIQUE DE FACTURE
-- ============================================================================
CREATE OR REPLACE FUNCTION create_invoice_from_confirmed_order()
RETURNS TRIGGER AS $$
DECLARE
  v_invoice_id uuid;
  v_invoice_number text;
  v_due_date date;
  v_payment_days int := 30; -- Par défaut 30 jours
BEGIN
  -- Vérifier si le statut est passé à 'confirmed' et qu'il n'y a pas déjà de facture
  -- ET que c'est une commande CLIENT (pas fournisseur)
  IF NEW.status = 'confirmed' AND (OLD.status IS NULL OR OLD.status != 'confirmed') THEN

    -- IMPORTANT: Ne créer une facture que pour les commandes CLIENT
    -- Les commandes fournisseur (order_type = 'supplier' ou 'purchase') sont exclues
    IF NEW.order_type IN ('customer', 'sales') AND NEW.customer_id IS NOT NULL THEN

      -- Vérifier si une facture existe déjà pour cette commande
      IF NOT EXISTS (SELECT 1 FROM invoices WHERE order_id = NEW.id) THEN

        -- Générer le numéro de facture
        SELECT 'INV-' || TO_CHAR(NOW(), 'YYYYMMDD') || '-' || LPAD((
          SELECT COUNT(*) + 1
          FROM invoices
          WHERE company_id = NEW.company_id
          AND DATE(created_at) = CURRENT_DATE
        )::text, 4, '0')
        INTO v_invoice_number;

        -- Calculer la date d'échéance
        v_due_date := CURRENT_DATE + INTERVAL '1 day' * v_payment_days;

        -- Créer la facture
        INSERT INTO invoices (
          company_id,
          customer_id,
          invoice_number,
          title,
          description,
          issue_date,
          due_date,
          status,
          currency,
          subtotal,
          tax_amount,
          discount_amount,
          total_amount,
          amount_paid,
          amount_due,
          notes,
          payment_method,
          order_id,
          created_at,
          updated_at
        )
        VALUES (
          NEW.company_id,
          NEW.customer_id,
          v_invoice_number,
          COALESCE(NEW.title, 'Facture commande - ' || NEW.order_number),
          NEW.description,
          CURRENT_DATE,
          v_due_date,
          'draft',
          NEW.currency,
          NEW.subtotal,
          NEW.tax_amount,
          NEW.discount_amount,
          NEW.total_amount,
          0,
          NEW.total_amount,
          NEW.notes,
          NEW.payment_method,
          NEW.id,
          NOW(),
          NOW()
        )
        RETURNING id INTO v_invoice_id;

        -- Copier les items de la commande vers la facture
        INSERT INTO invoice_items (
          invoice_id,
          product_id,
          name,
          description,
          quantity,
          unit_price,
          tax_rate,
          discount_rate,
          order_index,
          created_at,
          updated_at
        )
        SELECT
          v_invoice_id,
          oi.product_id,
          oi.name,
          oi.description,
          oi.quantity,
          oi.unit_price,
          oi.tax_rate,
          oi.discount_rate,
          oi.order_index,
          NOW(),
          NOW()
        FROM order_items oi
        WHERE oi.order_id = NEW.id;

      END IF;
    END IF;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Le trigger existe déjà, pas besoin de le recréer
-- Il utilisera automatiquement la nouvelle version de la fonction
