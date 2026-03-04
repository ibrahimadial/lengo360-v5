/*
  # Fix company-assets bucket policies for employee documents uploads

  1. Modifications
    - Assurer que les utilisateurs authentifiés peuvent uploader dans leur dossier company
    - Permettre la lecture publique des fichiers
    - Permettre aux utilisateurs de supprimer leurs propres fichiers

  2. Sécurité
    - Les utilisateurs ne peuvent uploader que dans le dossier de leur entreprise
    - Lecture publique activée (bucket public)
*/

-- Supprimer les anciennes policies s'il y en a
DROP POLICY IF EXISTS "Allow authenticated users to upload employee documents" ON storage.objects;
DROP POLICY IF EXISTS "Allow authenticated users to upload to company folder" ON storage.objects;
DROP POLICY IF EXISTS "Allow public read access to company assets" ON storage.objects;
DROP POLICY IF EXISTS "Allow users to delete their own uploads" ON storage.objects;
DROP POLICY IF EXISTS "Allow users to update their own uploads" ON storage.objects;

-- Policy pour l'upload : les utilisateurs authentifiés peuvent uploader dans le dossier de leur entreprise
CREATE POLICY "Authenticated users can upload to company folder"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'company-assets' AND
  (storage.foldername(name))[1] IN (
    SELECT company_id::text 
    FROM profiles 
    WHERE profiles.id = auth.uid()
  )
);

-- Policy pour la lecture : tout le monde peut lire (bucket public)
CREATE POLICY "Public read access to company assets"
ON storage.objects FOR SELECT
TO public
USING (bucket_id = 'company-assets');

-- Policy pour la suppression : les utilisateurs peuvent supprimer leurs propres fichiers
CREATE POLICY "Users can delete own uploads"
ON storage.objects FOR DELETE
TO authenticated
USING (
  bucket_id = 'company-assets' AND
  owner = auth.uid()
);

-- Policy pour la mise à jour : les utilisateurs peuvent mettre à jour leurs propres fichiers
CREATE POLICY "Users can update own uploads"
ON storage.objects FOR UPDATE
TO authenticated
USING (
  bucket_id = 'company-assets' AND
  owner = auth.uid()
);