/*
  # Prévention des dossiers dupliqués

  1. Modifications
    - Ajouter une contrainte unique pour éviter les doublons (employee_id + folder_name)
    - Nettoyer les éventuels doublons existants (si présents)

  2. Sécurité
    - Garantit qu'un employé ne peut pas avoir deux dossiers avec le même nom
*/

-- Nettoyer d'abord les doublons potentiels (garder le plus ancien de chaque groupe)
DO $$
DECLARE
  duplicate RECORD;
BEGIN
  FOR duplicate IN
    SELECT 
      employee_id, 
      folder_name,
      (ARRAY_AGG(id ORDER BY created_at))[1] as keep_id,
      ARRAY_AGG(id ORDER BY created_at) as all_ids
    FROM employee_folders
    GROUP BY employee_id, folder_name
    HAVING COUNT(*) > 1
  LOOP
    -- Supprimer tous les doublons sauf le premier
    DELETE FROM employee_folders
    WHERE employee_id = duplicate.employee_id
      AND folder_name = duplicate.folder_name
      AND id != duplicate.keep_id;
  END LOOP;
END $$;

-- Ajouter une contrainte unique pour éviter les futurs doublons
ALTER TABLE employee_folders
DROP CONSTRAINT IF EXISTS unique_employee_folder_name;

ALTER TABLE employee_folders
ADD CONSTRAINT unique_employee_folder_name
UNIQUE (employee_id, folder_name);

-- Modifier le trigger pour gérer les doublons avec ON CONFLICT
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
  ) ON CONFLICT (employee_id, folder_name) DO NOTHING;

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
  ) ON CONFLICT (employee_id, folder_name) DO NOTHING;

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
  ) ON CONFLICT (employee_id, folder_name) DO NOTHING;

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
  ) ON CONFLICT (employee_id, folder_name) DO NOTHING;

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
  ) ON CONFLICT (employee_id, folder_name) DO NOTHING;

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
  ) ON CONFLICT (employee_id, folder_name) DO NOTHING;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;