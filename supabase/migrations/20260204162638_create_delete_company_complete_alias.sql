/*
  # Create delete_company_complete alias

  1. New Functions
    - `delete_company_complete`: Alias for delete_company_cascade
    - This function is called from portal-admin-companies Edge Function

  2. Security
    - Function is SECURITY DEFINER to access all schemas
    - Properly deletes company and all related data
*/

-- Create alias for delete_company_cascade (which itself calls delete_company_with_archive)
CREATE OR REPLACE FUNCTION delete_company_complete(
  p_company_id uuid
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Call the cascade delete function
  PERFORM delete_company_cascade(p_company_id, NULL);
END;
$$;

-- Grant execute permission
GRANT EXECUTE ON FUNCTION delete_company_complete(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION delete_company_complete(uuid) TO service_role;
