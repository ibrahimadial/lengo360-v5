/*
  # Fix Yiri AI - Strict Privacy

  1. Changes
    - STRICT PRIVACY: Users can ONLY see/edit/delete their OWN conversations
    - Remove company-wide access
    - Each conversation is private to its owner

  2. Security
    - SELECT: Only own conversations (user_id = auth.uid())
    - UPDATE: Only own conversations
    - DELETE: Only own conversations
    - INSERT: Can create for themselves in their company
*/

-- Drop existing policies
DROP POLICY IF EXISTS "Users can view own company conversations" ON yiri_ai_conversations;
DROP POLICY IF EXISTS "Users can update own conversations" ON yiri_ai_conversations;
DROP POLICY IF EXISTS "Users can delete own conversations" ON yiri_ai_conversations;
DROP POLICY IF EXISTS "Users can create own conversations" ON yiri_ai_conversations;

-- STRICT PRIVACY POLICIES
-- Users can ONLY see their OWN conversations
CREATE POLICY "Users can view ONLY own conversations"
  ON yiri_ai_conversations
  FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

-- Users can ONLY update their OWN conversations
CREATE POLICY "Users can update ONLY own conversations"
  ON yiri_ai_conversations
  FOR UPDATE
  TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

-- Users can ONLY delete their OWN conversations
CREATE POLICY "Users can delete ONLY own conversations"
  ON yiri_ai_conversations
  FOR DELETE
  TO authenticated
  USING (user_id = auth.uid());

-- Users can create conversations for themselves in their company
CREATE POLICY "Users can create own conversations"
  ON yiri_ai_conversations
  FOR INSERT
  TO authenticated
  WITH CHECK (
    user_id = auth.uid() 
    AND company_id IN (
      SELECT company_id 
      FROM profiles 
      WHERE id = auth.uid()
    )
  );

-- Update delete function to be strictly user-scoped
CREATE OR REPLACE FUNCTION delete_yiri_ai_conversation(conversation_id uuid)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id uuid;
  v_conversation_user_id uuid;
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

  -- Get the conversation's user_id
  SELECT user_id INTO v_conversation_user_id
  FROM yiri_ai_conversations
  WHERE id = conversation_id;

  IF NOT FOUND THEN
    RETURN json_build_object(
      'success', false,
      'error', 'Conversation introuvable'
    );
  END IF;

  -- STRICT CHECK: Can only delete OWN conversations
  IF v_conversation_user_id != v_user_id THEN
    RETURN json_build_object(
      'success', false,
      'error', 'Vous ne pouvez supprimer que vos propres conversations'
    );
  END IF;

  -- Delete the conversation
  DELETE FROM yiri_ai_conversations
  WHERE id = conversation_id
  AND user_id = v_user_id;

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

-- Remove the debug function (no longer needed)
DROP FUNCTION IF EXISTS debug_yiri_ai_conversation(uuid);

-- Grant permissions
GRANT EXECUTE ON FUNCTION delete_yiri_ai_conversation(uuid) TO authenticated;

-- Add comment for clarity
COMMENT ON TABLE yiri_ai_conversations IS 
  'STRICT PRIVACY: Each conversation is private to its owner. Users can ONLY see/edit/delete their own conversations, never those of other users, even in the same company.';
