/*
  # Correction des notifications pour utiliser les rôles en français

  1. Modifications
    - Mise à jour de notify_quote_accepted() pour utiliser les noms de rôles français
    - Mise à jour de notify_invoice_paid() pour utiliser les noms de rôles français

  2. Rôles ciblés
    - Devis acceptés: Super Administrateur, Directeur Général, Directeur Commercial, Directeur Financier
    - Factures payées: Super Administrateur, Directeur Général, Directeur Commercial, Directeur Financier, Comptable
*/

-- Fonction pour notifier l'acceptation d'un devis (version corrigée)
CREATE OR REPLACE FUNCTION notify_quote_accepted()
RETURNS TRIGGER
SECURITY DEFINER
SET search_path = public
LANGUAGE plpgsql
AS $$
DECLARE
  v_quote_number text;
  v_customer_name text;
  v_company_id uuid;
  v_admin_user record;
BEGIN
  -- Vérifier si le devis vient d'être accepté
  IF NEW.status = 'signed' AND (OLD.status IS NULL OR OLD.status != 'signed') THEN
    -- Récupérer les informations du devis
    v_quote_number := NEW.quote_number;
    v_company_id := NEW.company_id;

    -- Récupérer le nom du client
    SELECT COALESCE(company_name, name) INTO v_customer_name
    FROM customers
    WHERE id = NEW.customer_id;

    -- Créer une notification pour tous les admins et directeurs de l'entreprise
    FOR v_admin_user IN
      SELECT DISTINCT p.id as user_id
      FROM profiles p
      INNER JOIN roles r ON p.role_id = r.id
      WHERE p.company_id = v_company_id
        AND r.name IN ('Super Administrateur', 'Directeur Général', 'Directeur Commercial', 'Directeur Financier', 'DGA / CTO')
        AND p.id IS NOT NULL
    LOOP
      INSERT INTO notifications (
        company_id,
        user_id,
        title,
        message,
        type,
        link,
        metadata
      ) VALUES (
        v_company_id,
        v_admin_user.user_id,
        'Devis accepté',
        'Le devis ' || v_quote_number || ' a été accepté par ' || COALESCE(v_customer_name, 'le client') || ' en ligne.',
        'success',
        '/dashboard?tab=quotes',
        jsonb_build_object(
          'quote_id', NEW.id,
          'quote_number', v_quote_number,
          'customer_name', v_customer_name,
          'event_type', 'quote_accepted'
        )
      );
    END LOOP;
  END IF;

  RETURN NEW;
END;
$$;

-- Fonction pour notifier le paiement d'une facture (version corrigée)
CREATE OR REPLACE FUNCTION notify_invoice_paid()
RETURNS TRIGGER
SECURITY DEFINER
SET search_path = public
LANGUAGE plpgsql
AS $$
DECLARE
  v_invoice_number text;
  v_customer_name text;
  v_amount numeric;
  v_company_id uuid;
  v_admin_user record;
  v_currency text;
BEGIN
  -- Vérifier si c'est un nouveau paiement et qu'il concerne une facture
  IF NEW.invoice_id IS NOT NULL AND TG_OP = 'INSERT' THEN
    -- Récupérer les informations de la facture et du paiement
    SELECT
      i.invoice_number,
      i.company_id,
      i.currency,
      COALESCE(c.company_name, c.name) as customer_name
    INTO v_invoice_number, v_company_id, v_currency, v_customer_name
    FROM invoices i
    LEFT JOIN customers c ON i.customer_id = c.id
    WHERE i.id = NEW.invoice_id;

    v_amount := NEW.amount;

    -- Créer une notification pour tous les admins, directeurs et comptables de l'entreprise
    FOR v_admin_user IN
      SELECT DISTINCT p.id as user_id
      FROM profiles p
      INNER JOIN roles r ON p.role_id = r.id
      WHERE p.company_id = v_company_id
        AND r.name IN ('Super Administrateur', 'Directeur Général', 'Directeur Commercial', 'Directeur Financier', 'DGA / CTO', 'Comptable')
        AND p.id IS NOT NULL
    LOOP
      INSERT INTO notifications (
        company_id,
        user_id,
        title,
        message,
        type,
        link,
        metadata
      ) VALUES (
        v_company_id,
        v_admin_user.user_id,
        'Facture payée en ligne',
        'La facture ' || v_invoice_number || ' a été payée par ' || COALESCE(v_customer_name, 'le client') || ' via Lengo Pay (' ||
        CASE
          WHEN v_currency = 'GNF' THEN to_char(v_amount, 'FM999,999,999,999') || ' GNF'
          ELSE to_char(v_amount, 'FM999,999,999,999.00') || ' ' || COALESCE(v_currency, '')
        END || ').',
        'success',
        '/dashboard?tab=invoices',
        jsonb_build_object(
          'invoice_id', NEW.invoice_id,
          'invoice_number', v_invoice_number,
          'payment_id', NEW.id,
          'amount', v_amount,
          'currency', v_currency,
          'customer_name', v_customer_name,
          'event_type', 'invoice_paid'
        )
      );
    END LOOP;
  END IF;

  RETURN NEW;
END;
$$;
