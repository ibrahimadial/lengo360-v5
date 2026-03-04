/*
  # Fix employee_documents uploaded_by foreign key constraint

  1. Modifications
    - Supprimer la contrainte FK vers employees.id
    - Ajouter une nouvelle contrainte FK vers profiles.id
    - uploaded_by doit référencer l'utilisateur qui a uploadé, pas un employé

  2. Raison
    - L'utilisateur qui upload peut être un admin RH qui n'est pas lui-même un employé
    - Il est plus logique que uploaded_by référence l'utilisateur connecté (profiles.id)
*/

-- Supprimer l'ancienne contrainte
ALTER TABLE employee_documents
DROP CONSTRAINT IF EXISTS employee_documents_uploaded_by_fkey;

-- Ajouter la nouvelle contrainte vers profiles
ALTER TABLE employee_documents
ADD CONSTRAINT employee_documents_uploaded_by_fkey
FOREIGN KEY (uploaded_by)
REFERENCES profiles(id)
ON DELETE SET NULL;