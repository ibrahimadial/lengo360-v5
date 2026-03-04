/*
  # Rendre created_by nullable dans accounting_entries
  
  1. Changements
    - Rendre created_by, validated_by, posted_by nullable pour permettre la comptabilisation automatique
    - Mettre à jour la fonction de comptabilisation pour utiliser NULL ou trouver un utilisateur
*/

-- Rendre les colonnes nullable
ALTER TABLE accounting_entries 
ALTER COLUMN created_by DROP NOT NULL;

ALTER TABLE accounting_entries 
ALTER COLUMN validated_by DROP NOT NULL;

ALTER TABLE accounting_entries 
ALTER COLUMN posted_by DROP NOT NULL;

-- Mettre à jour la fonction pour utiliser un utilisateur valide de l'entreprise ou NULL
CREATE OR REPLACE FUNCTION process_existing_payments_accounting()
RETURNS TABLE (
  payment_id uuid,
  entry_id uuid,
  success boolean,
  error_message text
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_payment record;
  v_settings record;
  v_invoice record;
  v_fiscal_year_id uuid;
  v_journal_id uuid;
  v_entry_id uuid;
  v_entry_number text;
  v_treasury_account text;
  v_treasury_account_id uuid;
  v_customer_account text;
  v_customer_account_id uuid;
  v_customer_name text;
  v_treasury_account_name text;
  v_user_id uuid;
  v_error text;
BEGIN
  -- Parcourir tous les paiements sans écriture comptable
  FOR v_payment IN 
    SELECT p.*
    FROM payments p
    WHERE p.accounting_entry_id IS NULL
      AND p.invoice_id IS NOT NULL
    ORDER BY p.payment_date, p.created_at
  LOOP
    BEGIN
      v_error := NULL;
      
      -- Récupérer les paramètres de l'entreprise
      SELECT * INTO v_settings
      FROM company_settings
      WHERE company_id = v_payment.company_id;

      -- Vérifier si la comptabilisation auto est activée
      IF v_settings IS NULL OR v_settings.auto_accounting_enabled = false THEN
        payment_id := v_payment.id;
        entry_id := NULL;
        success := false;
        error_message := 'Comptabilisation automatique désactivée';
        RETURN NEXT;
        CONTINUE;
      END IF;

      -- Trouver un utilisateur de l'entreprise (le premier Super Admin si possible)
      SELECT p.id INTO v_user_id
      FROM profiles p
      JOIN roles r ON p.role_id = r.id
      WHERE p.company_id = v_payment.company_id
        AND r.name IN ('Super Admin', 'Administrateur', 'Admin')
      LIMIT 1;

      -- Si pas d'admin trouvé, prendre n'importe quel utilisateur de l'entreprise
      IF v_user_id IS NULL THEN
        SELECT p.id INTO v_user_id
        FROM profiles p
        WHERE p.company_id = v_payment.company_id
        LIMIT 1;
      END IF;

      -- Récupérer les infos de la facture avec le nom de l'entreprise du client
      SELECT
        i.*,
        COALESCE(NULLIF(c.company_name, ''), c.name) as customer_name
      INTO v_invoice
      FROM invoices i
      LEFT JOIN customers c ON i.customer_id = c.id
      WHERE i.id = v_payment.invoice_id;

      IF v_invoice IS NULL THEN
        payment_id := v_payment.id;
        entry_id := NULL;
        success := false;
        error_message := 'Facture non trouvée';
        RETURN NEXT;
        CONTINUE;
      END IF;

      -- Récupérer l'année fiscale active
      SELECT id INTO v_fiscal_year_id
      FROM fiscal_years
      WHERE company_id = v_payment.company_id
        AND status = 'open'
        AND v_payment.payment_date BETWEEN start_date AND end_date
      LIMIT 1;

      IF v_fiscal_year_id IS NULL THEN
        payment_id := v_payment.id;
        entry_id := NULL;
        success := false;
        error_message := 'Aucune année fiscale ouverte trouvée';
        RETURN NEXT;
        CONTINUE;
      END IF;

      -- Récupérer le journal de banque/caisse
      SELECT id INTO v_journal_id
      FROM accounting_journals
      WHERE company_id = v_payment.company_id
        AND journal_type = CASE
          WHEN v_payment.payment_method IN ('Espèces', 'Cash') THEN 'cash'
          ELSE 'bank'
        END
        AND is_active = true
      LIMIT 1;

      IF v_journal_id IS NULL THEN
        payment_id := v_payment.id;
        entry_id := NULL;
        success := false;
        error_message := 'Aucun journal actif trouvé';
        RETURN NEXT;
        CONTINUE;
      END IF;

      -- Déterminer le compte de trésorerie
      v_treasury_account := get_payment_method_account(v_payment.company_id, v_payment.payment_method);

      -- Récupérer l'ID et le nom du compte de trésorerie depuis le plan comptable
      SELECT id, account_name INTO v_treasury_account_id, v_treasury_account_name
      FROM accounting_plan
      WHERE company_id = v_payment.company_id
        AND account_number = v_treasury_account
      LIMIT 1;

      -- Si le compte n'existe pas, utiliser chart_of_accounts
      IF v_treasury_account_id IS NULL THEN
        SELECT id, name INTO v_treasury_account_id, v_treasury_account_name
        FROM chart_of_accounts
        WHERE company_id = v_payment.company_id
          AND account_number = v_treasury_account
        LIMIT 1;
      END IF;

      -- Si toujours pas trouvé, utiliser un nom par défaut
      IF v_treasury_account_name IS NULL THEN
        v_treasury_account_name := CASE
          WHEN v_payment.payment_method IN ('Espèces', 'Cash') THEN 'Caisse'
          ELSE 'Banque'
        END;
      END IF;

      -- Déterminer le compte client
      v_customer_account := COALESCE(v_settings.default_customer_account, '411000');
      v_customer_name := COALESCE(v_invoice.customer_name, 'Client');

      -- Récupérer l'ID du compte client
      SELECT id INTO v_customer_account_id
      FROM accounting_plan
      WHERE company_id = v_payment.company_id
        AND account_number = v_customer_account
      LIMIT 1;

      IF v_customer_account_id IS NULL THEN
        SELECT id INTO v_customer_account_id
        FROM chart_of_accounts
        WHERE company_id = v_payment.company_id
          AND account_number = v_customer_account
        LIMIT 1;
      END IF;

      -- Générer le numéro d'écriture
      v_entry_number := 'PAY-' || TO_CHAR(v_payment.payment_date, 'YYYYMMDD') || '-' || SUBSTRING(v_payment.id::text, 1, 8);

      -- Créer l'en-tête de l'écriture comptable
      INSERT INTO accounting_entries (
        company_id,
        fiscal_year_id,
        journal_id,
        entry_number,
        entry_date,
        document_reference,
        description,
        status,
        validated_at,
        created_by,
        validated_by
      ) VALUES (
        v_payment.company_id,
        v_fiscal_year_id,
        v_journal_id,
        v_entry_number,
        v_payment.payment_date,
        'FAC-' || v_invoice.invoice_number,
        'Règlement facture ' || v_invoice.invoice_number || ' - ' || v_customer_name,
        CASE WHEN v_settings.auto_validate_entries THEN 'validated' ELSE 'draft' END,
        CASE WHEN v_settings.auto_validate_entries THEN now() ELSE NULL END,
        v_user_id,
        CASE WHEN v_settings.auto_validate_entries THEN v_user_id ELSE NULL END
      ) RETURNING id INTO v_entry_id;

      -- Créer les lignes de l'écriture
      -- Ligne 1 : DÉBIT compte de trésorerie (Banque/Caisse)
      INSERT INTO accounting_entry_lines (
        entry_id,
        company_id,
        line_number,
        account_id,
        account_number,
        label,
        debit,
        credit,
        payment_id
      ) VALUES (
        v_entry_id,
        v_payment.company_id,
        1,
        v_treasury_account_id,
        v_treasury_account,
        'Encaissement facture ' || v_invoice.invoice_number || ' - ' || v_treasury_account_name,
        v_payment.amount,
        0,
        v_payment.id
      );

      -- Ligne 2 : CRÉDIT compte client
      INSERT INTO accounting_entry_lines (
        entry_id,
        company_id,
        line_number,
        account_id,
        account_number,
        label,
        debit,
        credit,
        payment_id,
        customer_id,
        invoice_id
      ) VALUES (
        v_entry_id,
        v_payment.company_id,
        2,
        v_customer_account_id,
        v_customer_account,
        'Règlement ' || v_customer_name,
        0,
        v_payment.amount,
        v_payment.id,
        v_invoice.customer_id,
        v_invoice.id
      );

      -- Mettre à jour le paiement avec l'ID de l'écriture comptable
      UPDATE payments
      SET accounting_entry_id = v_entry_id
      WHERE id = v_payment.id;

      -- Retourner le succès
      payment_id := v_payment.id;
      entry_id := v_entry_id;
      success := true;
      error_message := NULL;
      RETURN NEXT;

    EXCEPTION WHEN OTHERS THEN
      v_error := SQLERRM;
      payment_id := v_payment.id;
      entry_id := NULL;
      success := false;
      error_message := v_error;
      RETURN NEXT;
    END;
  END LOOP;
END;
$$;

-- Exécuter la fonction pour comptabiliser tous les paiements existants
SELECT * FROM process_existing_payments_accounting();
