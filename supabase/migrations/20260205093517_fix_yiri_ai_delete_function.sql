/*
  # Fix Yiri AI Conversation Deletion

  1. Changes
    - Create a secure function to delete conversations
    - Ensure user can only delete their own conversations
    - Add better error handling

  2. Security
    - Function checks user ownership before deletion
    - Uses SECURITY DEFINER to bypass RLS for the delete operation
*/

-- Function to delete a conversation securely
CREATE OR REPLACE FUNCTION delete_yiri_ai_conversation(conversation_id uuid)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id uuid;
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

  -- Check if the conversation exists and belongs to the user
  IF NOT EXISTS (
    SELECT 1 FROM yiri_ai_conversations
    WHERE id = conversation_id AND user_id = v_user_id
  ) THEN
    RETURN json_build_object(
      'success', false,
      'error', 'Conversation introuvable ou accès non autorisé'
    );
  END IF;

  -- Delete the conversation (CASCADE will delete related messages)
  DELETE FROM yiri_ai_conversations
  WHERE id = conversation_id AND user_id = v_user_id;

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

-- Grant execute permission to authenticated users
GRANT EXECUTE ON FUNCTION delete_yiri_ai_conversation(uuid) TO authenticated;

-- Add comment
COMMENT ON FUNCTION delete_yiri_ai_conversation IS 'Supprime une conversation Yiri AI en vérifiant que l''utilisateur en est le propriétaire';