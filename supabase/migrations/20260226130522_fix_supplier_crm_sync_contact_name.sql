/*
  # Fix Supplier CRM Sync Trigger - Contact Name

  1. Correctifs
    - Utilise `contact_name` au lieu de `contact_person` (qui n'existe pas)
    - Rend first_name et last_name optionnels avec des valeurs par défaut
    - Utilise le nom du fournisseur si contact_name est NULL

  2. Logique
    - Si contact_name existe, l'utilise pour first_name et last_name
    - Sinon, utilise company_name pour organization et met "Contact" comme prénom par défaut
*/

-- Supprimer l'ancien trigger et fonction
DROP TRIGGER IF EXISTS trigger_sync_supplier_to_crm ON suppliers;
DROP FUNCTION IF EXISTS sync_supplier_to_crm() CASCADE;

-- Recréer la fonction avec la bonne logique
CREATE OR REPLACE FUNCTION sync_supplier_to_crm()
RETURNS TRIGGER AS $$
DECLARE
  v_contact_id uuid;
  v_first_name text;
  v_last_name text;
BEGIN
  -- Déterminer le prénom et nom
  IF NEW.contact_name IS NOT NULL AND NEW.contact_name != '' THEN
    -- Si contact_name existe, l'utiliser
    v_first_name := split_part(NEW.contact_name, ' ', 1);
    v_last_name := COALESCE(NULLIF(trim(substring(NEW.contact_name from position(' ' in NEW.contact_name))), ''), v_first_name);
  ELSE
    -- Sinon, utiliser des valeurs par défaut
    v_first_name := 'Contact';
    v_last_name := COALESCE(NEW.company_name, 'Fournisseur');
  END IF;

  -- Vérifier si un contact CRM existe déjà avec cet email
  IF NEW.email IS NOT NULL AND NEW.email != '' THEN
    SELECT id INTO v_contact_id
    FROM crm_contacts
    WHERE company_id = NEW.company_id
      AND email = NEW.email
    LIMIT 1;
  END IF;

  -- Si le contact existe, mettre à jour
  IF v_contact_id IS NOT NULL THEN
    UPDATE crm_contacts
    SET
      supplier_id = NEW.id,
      entity_types = CASE
        WHEN 'fournisseur' = ANY(entity_types) THEN entity_types
        ELSE array_append(entity_types, 'fournisseur')
      END,
      first_name = COALESCE(v_first_name, first_name),
      last_name = COALESCE(v_last_name, last_name),
      email = COALESCE(NEW.email, email),
      phone = COALESCE(NEW.phone, phone),
      organization = COALESCE(NEW.company_name, organization),
      address = COALESCE(NEW.address, address),
      city = COALESCE(NEW.city, city),
      country = COALESCE(NEW.country, country),
      updated_at = now()
    WHERE id = v_contact_id;
  ELSE
    -- Sinon, créer un nouveau contact
    INSERT INTO crm_contacts (
      company_id,
      supplier_id,
      entity_types,
      first_name,
      last_name,
      email,
      phone,
      organization,
      address,
      city,
      country,
      source
    ) VALUES (
      NEW.company_id,
      NEW.id,
      ARRAY['fournisseur'],
      v_first_name,
      v_last_name,
      NEW.email,
      NEW.phone,
      NEW.company_name,
      NEW.address,
      NEW.city,
      NEW.country,
      'Fournisseur'
    );
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Créer le trigger
CREATE TRIGGER trigger_sync_supplier_to_crm
  AFTER INSERT OR UPDATE ON suppliers
  FOR EACH ROW
  EXECUTE FUNCTION sync_supplier_to_crm();
