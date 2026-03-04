/*
  # Correction du trigger de synchronisation supplier vers CRM
  
  1. Correction du champ contact_name qui n'existe pas
    - Utilise contact_person à la place
*/

-- Supprimer les anciens triggers et fonctions
DROP TRIGGER IF EXISTS sync_supplier_to_crm_trigger ON suppliers;
DROP TRIGGER IF EXISTS trigger_sync_supplier_to_crm ON suppliers;
DROP FUNCTION IF EXISTS sync_supplier_to_crm() CASCADE;

-- Recréer la fonction avec les bons champs
CREATE OR REPLACE FUNCTION sync_supplier_to_crm()
RETURNS TRIGGER AS $$
DECLARE
  v_contact_id uuid;
BEGIN
  -- Vérifier si un contact CRM existe déjà avec cet email
  SELECT id INTO v_contact_id
  FROM crm_contacts
  WHERE company_id = NEW.company_id
    AND email = NEW.email
  LIMIT 1;

  -- Si le contact existe, mettre à jour
  IF v_contact_id IS NOT NULL THEN
    UPDATE crm_contacts
    SET
      supplier_id = NEW.id,
      entity_types = CASE 
        WHEN 'fournisseur' = ANY(entity_types) THEN entity_types
        ELSE array_append(entity_types, 'fournisseur')
      END,
      first_name = COALESCE(NEW.contact_person, first_name),
      last_name = COALESCE(NEW.contact_person, last_name),
      email = COALESCE(NEW.email, email),
      phone = COALESCE(NEW.phone, phone),
      organization = COALESCE(NEW.company_name, NEW.name, organization),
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
      NEW.contact_person,
      NEW.contact_person,
      NEW.email,
      NEW.phone,
      COALESCE(NEW.company_name, NEW.name),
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
