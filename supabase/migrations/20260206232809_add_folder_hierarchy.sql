/*
  # Ajout de la hiérarchie de dossiers employés

  1. Modifications
    - Ajouter `parent_folder_id` à `employee_folders` pour supporter les sous-dossiers
    - Créer un dossier principal pour chaque employé
    - Mettre à jour les dossiers existants pour être des sous-dossiers du dossier principal

  2. Structure
    - Niveau 1: Dossier principal (nom de l'employé)
    - Niveau 2: Sous-dossiers (Contrats, Pièces d'identité, etc.)
    - Niveau 3: Documents
*/

-- Ajouter la colonne parent_folder_id
ALTER TABLE employee_folders
ADD COLUMN IF NOT EXISTS parent_folder_id uuid REFERENCES employee_folders(id) ON DELETE CASCADE;

-- Index pour performance
CREATE INDEX IF NOT EXISTS idx_employee_folders_parent ON employee_folders(parent_folder_id);

-- Fonction pour créer le dossier principal d'un employé
CREATE OR REPLACE FUNCTION create_employee_main_folder(
  p_employee_id uuid,
  p_company_id uuid,
  p_employee_name text
)
RETURNS uuid AS $$
DECLARE
  v_folder_id uuid;
BEGIN
  -- Créer le dossier principal avec le nom de l'employé
  INSERT INTO employee_folders (
    company_id,
    employee_id,
    folder_name,
    folder_description,
    folder_color,
    folder_icon,
    display_order,
    is_default,
    parent_folder_id
  ) VALUES (
    p_company_id,
    p_employee_id,
    p_employee_name,
    'Dossier principal de ' || p_employee_name,
    '#1E40AF',
    '👤',
    0,
    true,
    NULL
  )
  RETURNING id INTO v_folder_id;

  RETURN v_folder_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Fonction mise à jour pour créer les dossiers avec hiérarchie
CREATE OR REPLACE FUNCTION create_default_employee_folders()
RETURNS TRIGGER AS $$
DECLARE
  v_main_folder_id uuid;
  v_employee_name text;
BEGIN
  -- Construire le nom complet de l'employé
  v_employee_name := NEW.first_name || ' ' || NEW.last_name;

  -- Créer le dossier principal
  v_main_folder_id := create_employee_main_folder(
    NEW.id,
    NEW.company_id,
    v_employee_name
  );

  -- Dossier Contrats
  INSERT INTO employee_folders (
    company_id,
    employee_id,
    folder_name,
    folder_description,
    folder_color,
    folder_icon,
    display_order,
    is_default,
    parent_folder_id
  ) VALUES (
    NEW.company_id,
    NEW.id,
    'Contrats',
    'Contrats de travail et avenants',
    '#3B82F6',
    '📄',
    1,
    true,
    v_main_folder_id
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
    is_default,
    parent_folder_id
  ) VALUES (
    NEW.company_id,
    NEW.id,
    'Pièces d''identité',
    'CNI, Passeport, etc.',
    '#10B981',
    '🪪',
    2,
    true,
    v_main_folder_id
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
    is_default,
    parent_folder_id
  ) VALUES (
    NEW.company_id,
    NEW.id,
    'Formation & Diplômes',
    'Diplômes, certificats et formations',
    '#8B5CF6',
    '🎓',
    3,
    true,
    v_main_folder_id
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
    is_default,
    parent_folder_id
  ) VALUES (
    NEW.company_id,
    NEW.id,
    'Documents médicaux',
    'Visites médicales, certificats',
    '#EF4444',
    '🏥',
    4,
    true,
    v_main_folder_id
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
    is_default,
    parent_folder_id
  ) VALUES (
    NEW.company_id,
    NEW.id,
    'CV & Candidature',
    'CV, lettre de motivation, références',
    '#F59E0B',
    '📋',
    5,
    true,
    v_main_folder_id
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
    is_default,
    parent_folder_id
  ) VALUES (
    NEW.company_id,
    NEW.id,
    'Autres documents',
    'Documents divers',
    '#6B7280',
    '📁',
    99,
    true,
    v_main_folder_id
  );

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Mettre à jour les employés existants pour avoir la hiérarchie
DO $$
DECLARE
  emp RECORD;
  v_main_folder_id uuid;
  v_employee_name text;
BEGIN
  FOR emp IN
    SELECT e.id, e.company_id, e.first_name, e.last_name
    FROM employees e
    WHERE EXISTS (
      SELECT 1 FROM employee_folders ef
      WHERE ef.employee_id = e.id
      AND ef.parent_folder_id IS NULL
      AND ef.folder_icon != '👤'
    )
  LOOP
    v_employee_name := emp.first_name || ' ' || emp.last_name;

    -- Créer le dossier principal
    v_main_folder_id := create_employee_main_folder(
      emp.id,
      emp.company_id,
      v_employee_name
    );

    -- Mettre à jour les dossiers existants pour être des sous-dossiers
    UPDATE employee_folders
    SET parent_folder_id = v_main_folder_id
    WHERE employee_id = emp.id
    AND id != v_main_folder_id
    AND parent_folder_id IS NULL;
  END LOOP;
END $$;
