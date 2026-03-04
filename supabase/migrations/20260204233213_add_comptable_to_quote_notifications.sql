/*
  # Ajouter le Comptable aux notifications de devis acceptés

  1. Modifications
    - Mise à jour de notify_quote_accepted() pour inclure le Comptable
    
  2. Rôles ciblés pour devis acceptés
    - Super Administrateur
    - Directeur Général
    - Directeur Commercial
    - Directeur Financier
    - DGA / CTO
    - Comptable (ajouté)
*/

-- Fonction pour notifier l'acceptation d'un devis (version avec Comptable)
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
