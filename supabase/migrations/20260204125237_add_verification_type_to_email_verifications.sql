/*
  # Ajouter la colonne verification_type à email_verifications

  1. Modifications
    - Ajoute la colonne `verification_type` pour distinguer les types de vérification
    - Types possibles: 'verification' (inscription), 'login' (OTP connexion), 'reset' (mot de passe)
    - Ajoute la colonne `used_at` pour marquer les codes comme utilisés
    - Colonnes requises pour le bon fonctionnement de l'OTP Login

  2. Migration des données
    - Les anciennes entrées sont marquées comme 'verification' par défaut
*/

-- Ajouter la colonne used_at d'abord (requis pour les index plus tard)
ALTER TABLE email_verifications
ADD COLUMN IF NOT EXISTS used_at timestamptz;

-- Ajouter la colonne verification_type
ALTER TABLE email_verifications
ADD COLUMN IF NOT EXISTS verification_type text DEFAULT 'verification';

-- Ajouter une contrainte pour limiter les valeurs
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint 
    WHERE conname = 'check_verification_type'
  ) THEN
    ALTER TABLE email_verifications
    ADD CONSTRAINT check_verification_type
    CHECK (verification_type IN ('verification', 'login', 'reset'));
  END IF;
END $$;

-- Rendre la colonne NOT NULL après avoir défini la valeur par défaut
ALTER TABLE email_verifications
ALTER COLUMN verification_type SET NOT NULL;

-- Créer un index pour améliorer les performances des recherches
CREATE INDEX IF NOT EXISTS idx_email_verifications_type
ON email_verifications(verification_type);

-- Ajouter un index composite pour les requêtes fréquentes
CREATE INDEX IF NOT EXISTS idx_email_verifications_email_type_used
ON email_verifications(email, verification_type, used_at);

-- Créer un index sur used_at pour les vérifications
CREATE INDEX IF NOT EXISTS idx_email_verifications_used_at
ON email_verifications(used_at) WHERE used_at IS NULL;
