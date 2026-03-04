/*
  # Fix get_email_settings_for_sending return format
  
  1. Modifications
    - Drop et recrée la fonction avec les bons noms de colonnes
    - Compatible avec l'edge function create-app-user
*/

DROP FUNCTION IF EXISTS public.get_email_settings_for_sending(uuid);

CREATE OR REPLACE FUNCTION public.get_email_settings_for_sending(p_company_id uuid)
RETURNS TABLE(
  email_provider text,
  sender_email text,
  sender_name text,
  elastic_email_api_key text,
  smtp_host text,
  smtp_port integer,
  smtp_username text,
  smtp_password text,
  smtp_encryption text,
  aws_access_key_id text,
  aws_secret_access_key text,
  aws_region text,
  use_platform_credentials boolean,
  reply_to text,
  is_active boolean,
  is_verified boolean
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  platform_elastic_key text;
BEGIN
  -- Récupérer la clé Elastic Email de la plateforme si nécessaire
  SELECT ps.elastic_email_api_key INTO platform_elastic_key
  FROM platform_settings ps
  LIMIT 1;

  RETURN QUERY
  SELECT 
    es.active_provider as email_provider,
    es.from_email as sender_email,
    es.from_name as sender_name,
    -- Utiliser la clé de la plateforme si use_platform_credentials = true et active_provider = elastic_email
    CASE 
      WHEN es.active_provider = 'elastic_email' AND COALESCE(es.use_lengo360_elastic, es.use_platform_credentials, true) = true 
      THEN platform_elastic_key
      ELSE COALESCE(es.elastic_email_api_key, es.elastic_mail_api_key)
    END as elastic_email_api_key,
    es.smtp_host,
    es.smtp_port,
    es.smtp_username,
    CASE 
      WHEN es.encrypted_smtp_password IS NOT NULL 
      THEN decrypt_smtp_password(es.company_id, es.encrypted_smtp_password)
      ELSE es.smtp_password
    END as smtp_password,
    es.smtp_encryption,
    -- Utiliser les colonnes amazon_ses_* au lieu de aws_*
    COALESCE(es.amazon_ses_access_key_id, es.aws_access_key_id) as aws_access_key_id,
    COALESCE(es.amazon_ses_secret_access_key, es.aws_secret_access_key) as aws_secret_access_key,
    COALESCE(es.amazon_ses_region, es.aws_region) as aws_region,
    COALESCE(es.use_lengo360_elastic, es.use_platform_credentials, true) as use_platform_credentials,
    es.reply_to,
    es.is_active,
    es.is_verified
  FROM email_settings es
  WHERE es.company_id = p_company_id
    AND es.is_active = true;
END;
$$;
