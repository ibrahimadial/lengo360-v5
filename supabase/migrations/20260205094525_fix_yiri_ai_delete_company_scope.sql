/*
  # Fix Yiri AI Delete - Company Scope

  1. Changes
    - Allow users to delete any conversation from their company
    - Add super admin bypass
    - Clean orphaned conversations
    - Better error messages

  2. Security
    - Maintains company_id verification
    - Super admins can delete any conversation
*/

-- Improved delete function with company scope
CREATE OR REPLACE FUNCTION delete_yiri_ai_conversation(conversation_id uuid)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id uuid;
  v_company_id uuid;
  v_conv_company_id uuid;
  v_is_super_admin boolean := false;
  v_deleted_count integer;
BEGIN
  -- Get the current user's ID
  v_user_id := auth.uid();

  IF v_user_id IS NULL THEN
    RETURN json_build_object(
      'success', false,
      'error', 'Non authentifié'
    );
  END IF;

  -- Get user's company_id
  SELECT company_id INTO v_company_id
  FROM profiles
  WHERE id = v_user_id;

  IF v_company_id IS NULL THEN
    RETURN json_build_object(
      'success', false,
      'error', 'Profil incomplet (company_id manquant)'
    );
  END IF;

  -- Check if user is super admin
  SELECT EXISTS(
    SELECT 1 FROM roles r
    JOIN role_permissions rp ON r.id = rp.role_id
    WHERE r.user_id = v_user_id
    AND r.company_id = v_company_id
    AND (r.name ILIKE '%super%admin%' OR r.name ILIKE '%admin%')
  ) INTO v_is_super_admin;

  -- Get the conversation's company_id
  SELECT company_id INTO v_conv_company_id
  FROM yiri_ai_conversations
  WHERE id = conversation_id;

  IF NOT FOUND THEN
    RETURN json_build_object(
      'success', false,
      'error', 'Conversation introuvable'
    );
  END IF;

  -- Check access: same company OR super admin
  IF v_conv_company_id != v_company_id AND NOT v_is_super_admin THEN
    RETURN json_build_object(
      'success', false,
      'error', 'Accès non autorisé (entreprise différente)'
    );
  END IF;

  -- Delete the conversation
  DELETE FROM yiri_ai_conversations
  WHERE id = conversation_id
  AND (company_id = v_company_id OR v_is_super_admin);

  GET DIAGNOSTICS v_deleted_count = ROW_COUNT;

  IF v_deleted_count = 0 THEN
    RETURN json_build_object(
      'success', false,
      'error', 'Échec de la suppression'
    );
  END IF;

  RETURN json_build_object(
    'success', true,
    'message', 'Conversation supprimée avec succès'
  );
END;
$$;

-- Function to clean orphaned conversations (conversations without valid user)
CREATE OR REPLACE FUNCTION clean_orphaned_yiri_conversations()
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_deleted_count integer;
BEGIN
  -- Delete conversations where user_id doesn't exist in profiles
  DELETE FROM yiri_ai_conversations
  WHERE user_id NOT IN (SELECT id FROM profiles);

  GET DIAGNOSTICS v_deleted_count = ROW_COUNT;

  RETURN json_build_object(
    'success', true,
    'deleted_count', v_deleted_count,
    'message', format('Nettoyé %s conversation(s) orpheline(s)', v_deleted_count)
  );
END;
$$;

-- Grant execute permissions
GRANT EXECUTE ON FUNCTION delete_yiri_ai_conversation(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION clean_orphaned_yiri_conversations() TO authenticated;
