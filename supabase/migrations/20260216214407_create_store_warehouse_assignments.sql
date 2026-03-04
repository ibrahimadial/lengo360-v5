/*
  # Système d'assignation d'entrepôts aux boutiques

  1. Nouvelle Table
    - `store_warehouse_assignments`
      - `id` (uuid, primary key)
      - `store_id` (uuid, référence vers warehouses où type='store')
      - `warehouse_id` (uuid, référence vers warehouses où type='warehouse')
      - `company_id` (uuid, référence vers companies)
      - `is_primary` (boolean) - Indique si c'est l'entrepôt principal de la boutique
      - `priority` (integer) - Ordre de priorité pour l'approvisionnement
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)
  
  2. Sécurité
    - Enable RLS sur `store_warehouse_assignments`
    - Politique pour les utilisateurs de l'entreprise
  
  3. Index
    - Index sur store_id pour recherche rapide
    - Index sur warehouse_id
    - Index sur company_id
    - Contrainte unique pour éviter les doublons (store_id + warehouse_id)
*/

-- Créer la table d'assignation
CREATE TABLE IF NOT EXISTS store_warehouse_assignments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id uuid NOT NULL REFERENCES warehouses(id) ON DELETE CASCADE,
  warehouse_id uuid NOT NULL REFERENCES warehouses(id) ON DELETE CASCADE,
  company_id uuid NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  is_primary boolean DEFAULT false,
  priority integer DEFAULT 0,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  
  -- Contrainte pour éviter qu'une boutique soit assignée à elle-même
  CONSTRAINT store_not_same_as_warehouse CHECK (store_id != warehouse_id),
  
  -- Contrainte unique pour éviter les doublons
  CONSTRAINT unique_store_warehouse UNIQUE (store_id, warehouse_id)
);

-- Index pour les performances
CREATE INDEX IF NOT EXISTS idx_store_warehouse_store ON store_warehouse_assignments(store_id);
CREATE INDEX IF NOT EXISTS idx_store_warehouse_warehouse ON store_warehouse_assignments(warehouse_id);
CREATE INDEX IF NOT EXISTS idx_store_warehouse_company ON store_warehouse_assignments(company_id);

-- Enable RLS
ALTER TABLE store_warehouse_assignments ENABLE ROW LEVEL SECURITY;

-- Politique pour SELECT : Les utilisateurs peuvent voir les assignations de leur entreprise
CREATE POLICY "Users can view store warehouse assignments"
  ON store_warehouse_assignments FOR SELECT
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

-- Politique pour INSERT : Les utilisateurs peuvent créer des assignations pour leur entreprise
CREATE POLICY "Users can create store warehouse assignments"
  ON store_warehouse_assignments FOR INSERT
  TO authenticated
  WITH CHECK (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

-- Politique pour UPDATE : Les utilisateurs peuvent modifier les assignations de leur entreprise
CREATE POLICY "Users can update store warehouse assignments"
  ON store_warehouse_assignments FOR UPDATE
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  )
  WITH CHECK (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

-- Politique pour DELETE : Les utilisateurs peuvent supprimer les assignations de leur entreprise
CREATE POLICY "Users can delete store warehouse assignments"
  ON store_warehouse_assignments FOR DELETE
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

-- Trigger pour updated_at
CREATE TRIGGER update_store_warehouse_assignments_updated_at
  BEFORE UPDATE ON store_warehouse_assignments
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Fonction pour obtenir les entrepôts d'une boutique
CREATE OR REPLACE FUNCTION get_store_warehouses(p_store_id uuid)
RETURNS TABLE (
  warehouse_id uuid,
  warehouse_name text,
  warehouse_code text,
  warehouse_city text,
  is_primary boolean,
  priority integer
) 
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  RETURN QUERY
  SELECT 
    w.id,
    w.name,
    w.code,
    w.city,
    swa.is_primary,
    swa.priority
  FROM store_warehouse_assignments swa
  JOIN warehouses w ON w.id = swa.warehouse_id
  WHERE swa.store_id = p_store_id
  ORDER BY swa.is_primary DESC, swa.priority ASC, w.name ASC;
END;
$$;

-- Fonction pour obtenir les boutiques d'un entrepôt
CREATE OR REPLACE FUNCTION get_warehouse_stores(p_warehouse_id uuid)
RETURNS TABLE (
  store_id uuid,
  store_name text,
  store_code text,
  store_city text,
  is_primary boolean,
  priority integer
) 
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  RETURN QUERY
  SELECT 
    w.id,
    w.name,
    w.code,
    w.city,
    swa.is_primary,
    swa.priority
  FROM store_warehouse_assignments swa
  JOIN warehouses w ON w.id = swa.store_id
  WHERE swa.warehouse_id = p_warehouse_id
  ORDER BY swa.is_primary DESC, swa.priority ASC, w.name ASC;
END;
$$;
