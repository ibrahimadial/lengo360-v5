/*
  # Correction : Autoriser les admins à créer des profils

  1. Problème identifié
    - La policy "Users can insert own profile" empêche la création de profils pour d'autres utilisateurs
    - Les admins ne peuvent pas créer de nouveaux utilisateurs via l'edge function
  
  2. Solution
    - Ajouter une policy permettant aux admins et super admins de créer des profils
    - La policy vérifie que l'utilisateur créateur est admin de la même entreprise
  
  3. Sécurité
    - Vérifie que l'utilisateur créateur est authentifié
    - Vérifie que l'utilisateur créateur est admin ou super admin
    - Vérifie que le profil créé appartient à la même entreprise
*/

-- Ajouter une policy pour permettre aux admins de créer des profils
CREATE POLICY "Admins can create profiles in their company"
  ON profiles FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 
      FROM profiles p
      WHERE p.id = auth.uid() 
        AND p.company_id = profiles.company_id
        AND (p.is_admin = true OR p.is_superadmin = true)
    )
  );
