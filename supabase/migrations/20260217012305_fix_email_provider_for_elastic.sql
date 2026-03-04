/*
  # Correction du provider email pour Elastic Email

  1. Problème identifié
    - Les entreprises ont `use_lengo360_elastic = true` mais `provider = 'custom'`
    - Cela fait que l'edge function essaie d'utiliser SMTP au lieu d'Elastic Email
    - Les emails ne sont pas envoyés car il n'y a pas de configuration SMTP

  2. Solution
    - Mettre à jour le provider à 'elastic_email' pour toutes les entreprises qui utilisent `use_lengo360_elastic = true`
    - Cela permet à l'edge function send-email d'utiliser correctement Elastic Email avec la clé de la plateforme
*/

-- Mettre à jour le provider pour toutes les entreprises qui utilisent Elastic Email de la plateforme
UPDATE email_settings
SET provider = 'elastic_email'
WHERE use_lengo360_elastic = true
  AND provider != 'elastic_email';
