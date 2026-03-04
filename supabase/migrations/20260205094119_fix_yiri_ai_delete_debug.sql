/*
  # Fix Yiri AI Delete with Better Debugging

  1. Changes
    - Add debug function to compare user_id values
    - Improve delete function with better error messages
    - Add logging

  2. Security
    - Maintains user ownership verification
*/

-- Function to debug user ID matching
CREATE OR REPLACE FUNCTION debug_yiri_ai_conversation(conversation_id uuid)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_auth_uid uuid;
  v_conv_user_id uuid;
  v_conv_exists boolean;
BEGIN
  -- Get auth.uid()
  v_auth_uid := auth.uid();

  -- Get conversation's user_id
  SELECT user_id INTO v_conv_user_id
  FROM yiri_ai_conversations
  WHERE id = conversation_id;

  v_conv_exists := FOUND;

  RETURN json_build_object(
    'auth_uid', v_auth_uid,
    'conversation_user_id', v_conv_user_id,
    'conversation_exists', v_conv_exists,
    'match', v_auth_uid = v_conv_user_id,
    'auth_uid_is_null', v_auth_uid IS NULL,
    'conv_user_id_is_null', v_conv_user_id IS NULL
  );
END;
$$;

-- Grant execute permission
GRANT EXECUTE ON FUNCTION debug_yiri_ai_conversation(uuid) TO authenticated;

-- Improved delete function with better error messages
CREATE OR REPLACE FUNCTION delete_yiri_ai_conversation(conversation_id uuid)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id uuid;
  v_conv_user_id uuid;
  v_deleted_count integer;
BEGIN
  -- Get the current user's ID
  v_user_id := auth.uid();

  IF v_user_id IS NULL THEN
    RETURN json_build_object(
      'success', false,
      'error', 'Non authentifié (auth.uid() est NULL)'
    );
  END IF;

  -- Get the conversation's user_id
  SELECT user_id INTO v_conv_user_id
  FROM yiri_ai_conversations
  WHERE id = conversation_id;

  IF NOT FOUND THEN
    RETURN json_build_object(
      'success', false,
      'error', 'Conversation introuvable avec ID: ' || conversation_id::text,
      'debug', json_build_object(
        'conversation_id', conversation_id,
        'auth_uid', v_user_id
      )
    );
  END IF;

  -- Check ownership
  IF v_conv_user_id != v_user_id THEN
    RETURN json_build_object(
      'success', false,
      'error', 'Accès non autorisé',
      'debug', json_build_object(
        'auth_uid', v_user_id,
        'conversation_user_id', v_conv_user_id,
        'match', false
      )
    );
  END IF;

  -- Delete the conversation (CASCADE will delete related messages)
  DELETE FROM yiri_ai_conversations
  WHERE id = conversation_id AND user_id = v_user_id;

  GET DIAGNOSTICS v_deleted_count = ROW_COUNT;

  IF v_deleted_count = 0 THEN
    RETURN json_build_object(
      'success', false,
      'error', 'Échec de la suppression (0 ligne supprimée)'
    );
  END IF;

  RETURN json_build_object(
    'success', true,
    'message', 'Conversation supprimée avec succès'
  );
END;
$$;

-- Grant execute permission
GRANT EXECUTE ON FUNCTION delete_yiri_ai_conversation(uuid) TO authenticated;
