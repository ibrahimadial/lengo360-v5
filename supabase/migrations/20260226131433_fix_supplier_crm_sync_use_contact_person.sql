/*
  # Fix Supplier CRM Sync Trigger - Use contact_person

  1. Correctifs
    - Utilise `contact_person` (le vrai nom de la colonne)
    - Gère les cas où contact_person est NULL
    - Utilise le nom du fournisseur comme fallback

  2. Logique
    - Si contact_person existe, l'utilise pour first_name et last_name
    - Sinon, utilise "Contact" + nom du fournisseur
*/

-- Supprimer l'ancien trigger et fonction
DROP TRIGGER IF EXISTS trigger_sync_supplier_to_crm ON suppliers;
DROP FUNCTION IF EXISTS sync_supplier_to_crm() CASCADE;

-- Recréer la fonction avec la bonne colonne
CREATE OR REPLACE FUNCTION sync_supplier_to_crm()
RETURNS TRIGGER AS $$
DECLARE
  v_contact_id uuid;
  v_first_name text;
  v_last_name text;
  v_supplier_display_name text;
BEGIN
  -- Déterminer le nom d'affichage du fournisseur
  v_supplier_display_name := COALESCE(NEW.company_name, NEW.name, 'Fournisseur');

  -- Déterminer le prénom et nom
  IF NEW.contact_person IS NOT NULL AND NEW.contact_person != '' THEN
    -- Si contact_person existe, l'utiliser
    v_first_name := split_part(NEW.contact_person, ' ', 1);
    v_last_name := COALESCE(NULLIF(trim(substring(NEW.contact_person from position(' ' in NEW.contact_person))), ''), v_first_name);
  ELSE
    -- Sinon, utiliser des valeurs par défaut
    v_first_name := 'Contact';
    v_last_name := v_supplier_display_name;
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
      organization = v_supplier_display_name,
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
      v_supplier_display_name,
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
