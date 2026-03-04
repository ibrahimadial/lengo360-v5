/*
  # Fix modification_history foreign key constraint

  1. Problème
    - La contrainte `modified_by` REFERENCES profiles(id) échoue quand auth.uid()
      n'existe pas dans profiles ou est NULL

  2. Solution
    - Modifier la fonction record_modification() pour vérifier que modified_by
      existe dans profiles avant l'insertion
    - Accepter NULL si aucun utilisateur valide n'est trouvé
    - Ajouter gestion d'erreur pour ne pas bloquer les opérations
*/

-- Recréer la fonction record_modification avec la vérification
CREATE OR REPLACE FUNCTION record_modification()
RETURNS TRIGGER AS $$
DECLARE
  v_company_id uuid;
  v_modified_by uuid;
  v_old_values jsonb;
  v_new_values jsonb;
  v_changes_summary text;
  v_changes text[];
  v_user_exists boolean;
BEGIN
  -- Récupérer le company_id
  IF TG_OP = 'DELETE' THEN
    v_company_id := OLD.company_id;
    v_modified_by := auth.uid();
  ELSE
    v_company_id := NEW.company_id;
    v_modified_by := COALESCE(NEW.updated_by, NEW.created_by, auth.uid());
  END IF;

  -- Vérifier si l'utilisateur existe dans profiles
  IF v_modified_by IS NOT NULL THEN
    SELECT EXISTS(
      SELECT 1 FROM profiles WHERE id = v_modified_by
    ) INTO v_user_exists;

    -- Si l'utilisateur n'existe pas dans profiles, mettre NULL
    IF NOT v_user_exists THEN
      v_modified_by := NULL;
    END IF;
  END IF;

  -- Construire les valeurs old et new selon l'opération
  IF TG_OP = 'INSERT' THEN
    v_old_values := NULL;
    v_new_values := to_jsonb(NEW);
    v_changes_summary := 'Création';

  ELSIF TG_OP = 'UPDATE' THEN
    v_old_values := to_jsonb(OLD);
    v_new_values := to_jsonb(NEW);

    -- Construire un résumé des changements
    v_changes := ARRAY[]::text[];

    -- Vérifier les changements courants selon la table
    IF TG_TABLE_NAME = 'quotes' THEN
      IF OLD.status IS DISTINCT FROM NEW.status THEN
        v_changes := array_append(v_changes, 'Statut: ' || COALESCE(OLD.status, 'vide') || ' → ' || COALESCE(NEW.status, 'vide'));
      END IF;
      IF OLD.total IS DISTINCT FROM NEW.total THEN
        v_changes := array_append(v_changes, 'Total: ' || COALESCE(OLD.total::text, '0') || ' → ' || COALESCE(NEW.total::text, '0'));
      END IF;
      IF OLD.customer_id IS DISTINCT FROM NEW.customer_id THEN
        v_changes := array_append(v_changes, 'Client modifié');
      END IF;

    ELSIF TG_TABLE_NAME = 'invoices' THEN
      IF OLD.status IS DISTINCT FROM NEW.status THEN
        v_changes := array_append(v_changes, 'Statut: ' || COALESCE(OLD.status, 'vide') || ' → ' || COALESCE(NEW.status, 'vide'));
      END IF;
      IF OLD.total_amount IS DISTINCT FROM NEW.total_amount THEN
        v_changes := array_append(v_changes, 'Montant: ' || COALESCE(OLD.total_amount::text, '0') || ' → ' || COALESCE(OLD.total_amount::text, '0'));
      END IF;
      IF OLD.payment_status IS DISTINCT FROM NEW.payment_status THEN
        v_changes := array_append(v_changes, 'Paiement: ' || COALESCE(OLD.payment_status, 'vide') || ' → ' || COALESCE(NEW.payment_status, 'vide'));
      END IF;

    ELSIF TG_TABLE_NAME = 'crm_opportunities' THEN
      IF OLD.status IS DISTINCT FROM NEW.status THEN
        v_changes := array_append(v_changes, 'Statut: ' || COALESCE(OLD.status, 'vide') || ' → ' || COALESCE(NEW.status, 'vide'));
      END IF;
      IF OLD.value IS DISTINCT FROM NEW.value THEN
        v_changes := array_append(v_changes, 'Valeur: ' || COALESCE(OLD.value::text, '0') || ' → ' || COALESCE(NEW.value::text, '0'));
      END IF;
      IF OLD.probability IS DISTINCT FROM NEW.probability THEN
        v_changes := array_append(v_changes, 'Probabilité: ' || COALESCE(OLD.probability::text, '0') || '% → ' || COALESCE(NEW.probability::text, '0') || '%');
      END IF;
    END IF;

    IF array_length(v_changes, 1) > 0 THEN
      v_changes_summary := 'Modification: ' || array_to_string(v_changes, ', ');
    ELSE
      v_changes_summary := 'Modification';
    END IF;

  ELSIF TG_OP = 'DELETE' THEN
    v_old_values := to_jsonb(OLD);
    v_new_values := NULL;
    v_changes_summary := 'Suppression';
  END IF;

  -- Insérer dans l'historique (modified_by peut être NULL)
  INSERT INTO modification_history (
    table_name,
    record_id,
    action,
    old_values,
    new_values,
    changes_summary,
    modified_by,
    modified_at,
    company_id
  ) VALUES (
    TG_TABLE_NAME,
    COALESCE(NEW.id, OLD.id),
    LOWER(TG_OP),
    v_old_values,
    v_new_values,
    v_changes_summary,
    v_modified_by,  -- Peut être NULL maintenant
    now(),
    v_company_id
  );

  IF TG_OP = 'DELETE' THEN
    RETURN OLD;
  ELSE
    RETURN NEW;
  END IF;
EXCEPTION
  WHEN OTHERS THEN
    -- En cas d'erreur, logger mais ne pas bloquer l'opération
    RAISE WARNING 'Erreur lors de l''enregistrement de l''historique: %', SQLERRM;
    IF TG_OP = 'DELETE' THEN
      RETURN OLD;
    ELSE
      RETURN NEW;
    END IF;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Ajouter un commentaire pour expliquer que modified_by peut être NULL
COMMENT ON COLUMN modification_history.modified_by IS
'ID de l''utilisateur qui a effectué la modification. Peut être NULL si l''utilisateur n''existe pas dans profiles ou si la modification est faite par le système.';
