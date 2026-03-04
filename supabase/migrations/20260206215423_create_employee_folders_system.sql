/*
  # Système de dossiers pour documents employés

  1. Nouvelle Table
    - `employee_folders`
      - `id` (uuid, primary key)
      - `company_id` (uuid, foreign key)
      - `employee_id` (uuid, foreign key vers employees)
      - `folder_name` (text) - Nom du dossier
      - `folder_description` (text) - Description optionnelle
      - `folder_color` (text) - Couleur pour l'organisation visuelle
      - `folder_icon` (text) - Icône pour le dossier
      - `display_order` (integer) - Ordre d'affichage
      - `is_default` (boolean) - Si c'est un dossier par défaut
      - `created_by` (uuid)
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)

  2. Modifications
    - Ajouter `folder_id` à `employee_documents`
    - Créer des dossiers par défaut pour chaque employé

  3. Sécurité
    - Enable RLS sur `employee_folders`
    - Politiques pour accès par entreprise
*/

-- Créer la table des dossiers d'employés
CREATE TABLE IF NOT EXISTS employee_folders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid REFERENCES companies(id) ON DELETE CASCADE NOT NULL,
  employee_id uuid REFERENCES employees(id) ON DELETE CASCADE NOT NULL,
  folder_name text NOT NULL,
  folder_description text,
  folder_color text DEFAULT '#3B82F6',
  folder_icon text DEFAULT '📁',
  display_order integer DEFAULT 0,
  is_default boolean DEFAULT false,
  created_by uuid REFERENCES profiles(id),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Ajouter folder_id à employee_documents
ALTER TABLE employee_documents
ADD COLUMN IF NOT EXISTS folder_id uuid REFERENCES employee_folders(id) ON DELETE SET NULL;

-- Index pour performance
CREATE INDEX IF NOT EXISTS idx_employee_folders_company ON employee_folders(company_id);
CREATE INDEX IF NOT EXISTS idx_employee_folders_employee ON employee_folders(employee_id);
CREATE INDEX IF NOT EXISTS idx_employee_documents_folder ON employee_documents(folder_id);

-- Enable RLS
ALTER TABLE employee_folders ENABLE ROW LEVEL SECURITY;

-- RLS Policies pour employee_folders
CREATE POLICY "Users can view folders in their company"
  ON employee_folders
  FOR SELECT
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "Users can create folders in their company"
  ON employee_folders
  FOR INSERT
  TO authenticated
  WITH CHECK (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "Users can update folders in their company"
  ON employee_folders
  FOR UPDATE
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "Users can delete folders in their company"
  ON employee_folders
  FOR DELETE
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

-- Fonction pour créer les dossiers par défaut pour un employé
CREATE OR REPLACE FUNCTION create_default_employee_folders()
RETURNS TRIGGER AS $$
BEGIN
  -- Dossier Contrats
  INSERT INTO employee_folders (
    company_id,
    employee_id,
    folder_name,
    folder_description,
    folder_color,
    folder_icon,
    display_order,
    is_default
  ) VALUES (
    NEW.company_id,
    NEW.id,
    'Contrats',
    'Contrats de travail et avenants',
    '#3B82F6',
    '📄',
    1,
    true
  );

  -- Dossier Identité
  INSERT INTO employee_folders (
    company_id,
    employee_id,
    folder_name,
    folder_description,
    folder_color,
    folder_icon,
    display_order,
    is_default
  ) VALUES (
    NEW.company_id,
    NEW.id,
    'Pièces d''identité',
    'CNI, Passeport, etc.',
    '#10B981',
    '🪪',
    2,
    true
  );

  -- Dossier Formation
  INSERT INTO employee_folders (
    company_id,
    employee_id,
    folder_name,
    folder_description,
    folder_color,
    folder_icon,
    display_order,
    is_default
  ) VALUES (
    NEW.company_id,
    NEW.id,
    'Formation & Diplômes',
    'Diplômes, certificats et formations',
    '#8B5CF6',
    '🎓',
    3,
    true
  );

  -- Dossier Médical
  INSERT INTO employee_folders (
    company_id,
    employee_id,
    folder_name,
    folder_description,
    folder_color,
    folder_icon,
    display_order,
    is_default
  ) VALUES (
    NEW.company_id,
    NEW.id,
    'Documents médicaux',
    'Visites médicales, certificats',
    '#EF4444',
    '🏥',
    4,
    true
  );

  -- Dossier CV & Candidature
  INSERT INTO employee_folders (
    company_id,
    employee_id,
    folder_name,
    folder_description,
    folder_color,
    folder_icon,
    display_order,
    is_default
  ) VALUES (
    NEW.company_id,
    NEW.id,
    'CV & Candidature',
    'CV, lettre de motivation, références',
    '#F59E0B',
    '📋',
    5,
    true
  );

  -- Dossier Autres
  INSERT INTO employee_folders (
    company_id,
    employee_id,
    folder_name,
    folder_description,
    folder_color,
    folder_icon,
    display_order,
    is_default
  ) VALUES (
    NEW.company_id,
    NEW.id,
    'Autres documents',
    'Documents divers',
    '#6B7280',
    '📁',
    99,
    true
  );

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger pour créer les dossiers par défaut lors de la création d'un employé
DROP TRIGGER IF EXISTS create_default_folders_on_employee_insert ON employees;
CREATE TRIGGER create_default_folders_on_employee_insert
  AFTER INSERT ON employees
  FOR EACH ROW
  EXECUTE FUNCTION create_default_employee_folders();

-- Créer des dossiers par défaut pour les employés existants
DO $$
DECLARE
  emp RECORD;
BEGIN
  FOR emp IN
    SELECT id, company_id
    FROM employees
    WHERE NOT EXISTS (
      SELECT 1 FROM employee_folders WHERE employee_id = employees.id
    )
  LOOP
    -- Contrats
    INSERT INTO employee_folders (company_id, employee_id, folder_name, folder_description, folder_color, folder_icon, display_order, is_default)
    VALUES (emp.company_id, emp.id, 'Contrats', 'Contrats de travail et avenants', '#3B82F6', '📄', 1, true);

    -- Identité
    INSERT INTO employee_folders (company_id, employee_id, folder_name, folder_description, folder_color, folder_icon, display_order, is_default)
    VALUES (emp.company_id, emp.id, 'Pièces d''identité', 'CNI, Passeport, etc.', '#10B981', '🪪', 2, true);

    -- Formation
    INSERT INTO employee_folders (company_id, employee_id, folder_name, folder_description, folder_color, folder_icon, display_order, is_default)
    VALUES (emp.company_id, emp.id, 'Formation & Diplômes', 'Diplômes, certificats et formations', '#8B5CF6', '🎓', 3, true);

    -- Médical
    INSERT INTO employee_folders (company_id, employee_id, folder_name, folder_description, folder_color, folder_icon, display_order, is_default)
    VALUES (emp.company_id, emp.id, 'Documents médicaux', 'Visites médicales, certificats', '#EF4444', '🏥', 4, true);

    -- CV
    INSERT INTO employee_folders (company_id, employee_id, folder_name, folder_description, folder_color, folder_icon, display_order, is_default)
    VALUES (emp.company_id, emp.id, 'CV & Candidature', 'CV, lettre de motivation, références', '#F59E0B', '📋', 5, true);

    -- Autres
    INSERT INTO employee_folders (company_id, employee_id, folder_name, folder_description, folder_color, folder_icon, display_order, is_default)
    VALUES (emp.company_id, emp.id, 'Autres documents', 'Documents divers', '#6B7280', '📁', 99, true);
  END LOOP;
END $$;