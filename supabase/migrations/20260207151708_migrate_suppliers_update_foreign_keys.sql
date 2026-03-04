/*
  # Migration des fournisseurs - Mise à jour des foreign keys
  
  1. Suppression des anciennes foreign keys pointant vers customers
  2. Création des nouvelles foreign keys pointant vers suppliers
  3. Ajout des colonnes manquantes à suppliers
  4. Migration des données
  5. Suppression des fournisseurs de customers
*/

-- Ajouter les colonnes manquantes à la table suppliers
ALTER TABLE suppliers ADD COLUMN IF NOT EXISTS supplier_code text;
ALTER TABLE suppliers ADD COLUMN IF NOT EXISTS type text DEFAULT 'company';
ALTER TABLE suppliers ADD COLUMN IF NOT EXISTS company_name text;
ALTER TABLE suppliers ADD COLUMN IF NOT EXISTS phone_country_code text DEFAULT '+224';
ALTER TABLE suppliers ADD COLUMN IF NOT EXISTS mobile text;
ALTER TABLE suppliers ADD COLUMN IF NOT EXISTS mobile_country_code text DEFAULT '+224';
ALTER TABLE suppliers ADD COLUMN IF NOT EXISTS po_box text;
ALTER TABLE suppliers ADD COLUMN IF NOT EXISTS rccm text;
ALTER TABLE suppliers ADD COLUMN IF NOT EXISTS nif_code text;
ALTER TABLE suppliers ADD COLUMN IF NOT EXISTS vat_number text;
ALTER TABLE suppliers ADD COLUMN IF NOT EXISTS ice text;
ALTER TABLE suppliers ADD COLUMN IF NOT EXISTS legal_entity_type text;
ALTER TABLE suppliers ADD COLUMN IF NOT EXISTS effectifs integer;
ALTER TABLE suppliers ADD COLUMN IF NOT EXISTS payment_method text DEFAULT 'virement';
ALTER TABLE suppliers ADD COLUMN IF NOT EXISTS tags text;
ALTER TABLE suppliers ADD COLUMN IF NOT EXISTS account_status text DEFAULT 'active';

-- Supprimer les contraintes qui pourraient bloquer
ALTER TABLE suppliers DROP CONSTRAINT IF EXISTS suppliers_type_check;
ALTER TABLE suppliers DROP CONSTRAINT IF EXISTS suppliers_account_status_check;

-- Ajouter les contraintes avec les bonnes valeurs
ALTER TABLE suppliers ADD CONSTRAINT suppliers_type_check 
  CHECK (type IN ('company', 'individual'));
ALTER TABLE suppliers ADD CONSTRAINT suppliers_account_status_check 
  CHECK (account_status IN ('active', 'inactive', 'suspended'));

-- Créer des index
CREATE INDEX IF NOT EXISTS idx_suppliers_company_id ON suppliers(company_id);
CREATE INDEX IF NOT EXISTS idx_suppliers_supplier_code ON suppliers(supplier_code);
CREATE INDEX IF NOT EXISTS idx_suppliers_email ON suppliers(email);

-- Migrer les données des fournisseurs depuis customers vers suppliers
INSERT INTO suppliers (
  id, company_id, supplier_code, type, name, company_name, email, 
  phone, phone_country_code, mobile, mobile_country_code, address, 
  city, postal_code, po_box, country, website, rccm, nif_code, vat_number, 
  ice, legal_entity_type, currency, effectifs, payment_terms, 
  payment_method, notes, tags, account_status, contact_person, created_at, updated_at
)
SELECT 
  id, 
  company_id, 
  supplier_code, 
  COALESCE(type, 'company'), 
  name, 
  company_name, 
  email,
  phone, 
  COALESCE(phone_country_code, '+224'), 
  mobile, 
  COALESCE(mobile_country_code, '+224'), 
  address,
  city, 
  postal_code, 
  po_box,
  COALESCE(country, 'Guinée'), 
  website, 
  rccm, 
  nif_code, 
  vat_number,
  ice, 
  legal_entity_type, 
  COALESCE(currency, 'GNF'), 
  effectifs, 
  payment_terms,
  COALESCE(payment_method, 'virement'), 
  notes, 
  tags, 
  COALESCE(account_status, 'active'),
  contact_person,
  created_at, 
  updated_at
FROM customers
WHERE third_party_nature = 'supplier'
ON CONFLICT (id) DO UPDATE SET
  supplier_code = EXCLUDED.supplier_code,
  type = EXCLUDED.type,
  name = EXCLUDED.name,
  company_name = EXCLUDED.company_name,
  email = EXCLUDED.email,
  phone = EXCLUDED.phone,
  phone_country_code = EXCLUDED.phone_country_code,
  mobile = EXCLUDED.mobile,
  mobile_country_code = EXCLUDED.mobile_country_code,
  address = EXCLUDED.address,
  city = EXCLUDED.city,
  postal_code = EXCLUDED.postal_code,
  po_box = EXCLUDED.po_box,
  country = EXCLUDED.country,
  website = EXCLUDED.website,
  rccm = EXCLUDED.rccm,
  nif_code = EXCLUDED.nif_code,
  vat_number = EXCLUDED.vat_number,
  ice = EXCLUDED.ice,
  legal_entity_type = EXCLUDED.legal_entity_type,
  currency = EXCLUDED.currency,
  effectifs = EXCLUDED.effectifs,
  payment_terms = EXCLUDED.payment_terms,
  payment_method = EXCLUDED.payment_method,
  notes = EXCLUDED.notes,
  tags = EXCLUDED.tags,
  account_status = EXCLUDED.account_status,
  contact_person = EXCLUDED.contact_person,
  updated_at = now();

-- Supprimer la foreign key orders_supplier_id_fkey pointant vers customers
ALTER TABLE orders DROP CONSTRAINT IF EXISTS orders_supplier_id_fkey;

-- Créer la nouvelle foreign key pointant vers suppliers
ALTER TABLE orders 
  ADD CONSTRAINT orders_supplier_id_fkey 
  FOREIGN KEY (supplier_id) 
  REFERENCES suppliers(id) 
  ON DELETE SET NULL;

-- Vérifier et mettre à jour supplier_invoices si nécessaire
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.table_constraints 
    WHERE constraint_name = 'supplier_invoices_supplier_id_fkey'
      AND table_name = 'supplier_invoices'
  ) THEN
    ALTER TABLE supplier_invoices DROP CONSTRAINT supplier_invoices_supplier_id_fkey;
    ALTER TABLE supplier_invoices 
      ADD CONSTRAINT supplier_invoices_supplier_id_fkey 
      FOREIGN KEY (supplier_id) 
      REFERENCES suppliers(id) 
      ON DELETE CASCADE;
  END IF;
END $$;

-- Supprimer les fournisseurs de la table customers
DELETE FROM customers WHERE third_party_nature = 'supplier';

-- Mettre à jour la contrainte pour empêcher l'ajout de fournisseurs dans customers
ALTER TABLE customers DROP CONSTRAINT IF EXISTS customers_third_party_nature_check;
ALTER TABLE customers ADD CONSTRAINT customers_third_party_nature_check 
  CHECK (third_party_nature IN ('client', 'prospect', 'client_prospect'));
