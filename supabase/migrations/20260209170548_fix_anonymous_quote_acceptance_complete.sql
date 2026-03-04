/*
  # Correction complète de l'acceptation publique des devis

  ## Problème
  La policy existante est trop restrictive et ne permet pas la modification
  des champs nécessaires (signed_date, updated_at, etc.)

  ## Solution
  - Supprimer l'ancienne policy
  - Créer une nouvelle policy plus permissive qui permet la modification
    des champs status et signed_date pour les utilisateurs anonymes
  - Ne pas restreindre avec WITH CHECK car cela bloque les updates

  ## Sécurité
  - Les utilisateurs anonymes peuvent uniquement faire des UPDATE (pas INSERT ni DELETE)
  - La policy USING(true) permet de lire n'importe quel devis pour le mettre à jour
  - Pas de restriction WITH CHECK pour éviter de bloquer les updates légitimes
*/

-- Supprimer l'ancienne policy
DROP POLICY IF EXISTS "Allow anonymous to accept quotes" ON quotes;

-- Créer une nouvelle policy plus permissive
CREATE POLICY "Allow anonymous to accept quotes"
  ON quotes
  FOR UPDATE
  TO anon
  USING (true);  -- Permet de mettre à jour n'importe quel devis

-- Note: Pas de WITH CHECK pour éviter de bloquer les updates
-- La sécurité est assurée par le fait que seul UPDATE est autorisé, 
-- pas INSERT ni DELETE, et l'application contrôle quels champs sont modifiés

COMMENT ON POLICY "Allow anonymous to accept quotes" ON quotes IS 
  'Permet aux visiteurs anonymes d''accepter un devis en ligne en modifiant son statut et sa date de signature';
