/*
  # Force logout des utilisateurs lors de la suppression d'une entreprise

  1. Changements
    - Ajouter une table pour broadcaster les déconnexions forcées
    - Ajouter un trigger pour notifier en temps réel
    - Mettre à jour la fonction delete_company pour broadcaster la déconnexion

  2. Sécurité
    - Activer RLS sur la nouvelle table
    - Permettre aux admins de broadcaster
*/

-- Table pour les déconnexions forcées en temps réel
CREATE TABLE IF NOT EXISTS forced_logouts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL,
  user_id uuid,
  reason text DEFAULT 'company_deleted',
  created_at timestamptz DEFAULT now()
);

-- Enable RLS
ALTER TABLE forced_logouts ENABLE ROW LEVEL SECURITY;

-- Policy pour permettre aux service_role de broadcaster
CREATE POLICY "Service role can insert forced logouts"
  ON forced_logouts
  FOR INSERT
  TO service_role
  WITH CHECK (true);

-- Policy pour permettre aux utilisateurs de voir leurs propres déconnexions
CREATE POLICY "Users can view own forced logouts"
  ON forced_logouts
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

-- Enable realtime
ALTER PUBLICATION supabase_realtime ADD TABLE forced_logouts;

-- Fonction mise à jour pour broadcaster les déconnexions
CREATE OR REPLACE FUNCTION delete_company_with_archive(
  p_company_id uuid,
  p_deleted_by uuid DEFAULT NULL,
  p_deletion_reason text DEFAULT NULL,
  p_platform_admin_id text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_company_data jsonb;
  v_users_count int;
  v_related_data jsonb;
  v_archive_id uuid;
  v_user_id uuid;
BEGIN
  -- Get company data
  SELECT to_jsonb(c.*) INTO v_company_data
  FROM companies c
  WHERE id = p_company_id;

  IF v_company_data IS NULL THEN
    RETURN jsonb_build_object(
      'success', false,
      'error', 'Company not found'
    );
  END IF;

  -- Count related users
  SELECT COUNT(*) INTO v_users_count
  FROM profiles
  WHERE company_id = p_company_id;

  -- Build related data summary
  v_related_data := jsonb_build_object(
    'users_count', v_users_count,
    'customers_count', (SELECT COUNT(*) FROM customers WHERE company_id = p_company_id),
    'invoices_count', (SELECT COUNT(*) FROM invoices WHERE company_id = p_company_id)
  );

  -- IMPORTANT: Broadcaster les déconnexions forcées AVANT de supprimer les données
  -- Cela permet aux clients en temps réel de recevoir la notification
  FOR v_user_id IN
    SELECT id FROM profiles WHERE company_id = p_company_id
  LOOP
    INSERT INTO forced_logouts (company_id, user_id, reason)
    VALUES (p_company_id, v_user_id, 'company_deleted');
  END LOOP;

  -- Attendre 2 secondes pour que les clients reçoivent la notification
  PERFORM pg_sleep(2);

  -- Archive the company
  INSERT INTO deleted_companies (
    original_company_id,
    company_data,
    deleted_by,
    platform_admin_id,
    deletion_reason,
    related_users_count,
    related_data_summary
  )
  VALUES (
    p_company_id,
    v_company_data,
    p_deleted_by,
    p_platform_admin_id,
    p_deletion_reason,
    v_users_count,
    v_related_data
  )
  RETURNING id INTO v_archive_id;

  -- Delete email verifications
  DELETE FROM email_verifications
  WHERE user_id IN (SELECT id FROM profiles WHERE company_id = p_company_id);

  -- Break requests
  DELETE FROM break_requests WHERE company_id = p_company_id;

  -- HR Administrative Documents
  DELETE FROM hr_administrative_documents WHERE company_id = p_company_id;

  -- Skill Levels
  DELETE FROM skill_levels WHERE company_id = p_company_id;

  -- Employee related
  DELETE FROM employee_skills WHERE employee_id IN (SELECT id FROM employees WHERE company_id = p_company_id);
  DELETE FROM employee_documents WHERE employee_id IN (SELECT id FROM employees WHERE company_id = p_company_id);
  DELETE FROM leave_adjustments WHERE company_id = p_company_id;

  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'leave_history') THEN
    DELETE FROM leave_history WHERE employee_id IN (SELECT id FROM employees WHERE company_id = p_company_id);
  END IF;

  DELETE FROM leave_requests WHERE company_id = p_company_id;
  DELETE FROM time_entries WHERE company_id = p_company_id;
  DELETE FROM expense_items WHERE expense_report_id IN (SELECT id FROM expense_reports WHERE company_id = p_company_id);
  DELETE FROM expense_reports WHERE company_id = p_company_id;

  -- Payroll
  DELETE FROM payroll_slip_items WHERE payroll_slip_id IN (SELECT id FROM payroll_slips WHERE company_id = p_company_id);
  DELETE FROM payroll_records WHERE employee_id IN (SELECT id FROM employees WHERE company_id = p_company_id);
  DELETE FROM payroll_slips WHERE company_id = p_company_id;

  DELETE FROM job_applications WHERE job_posting_id IN (SELECT id FROM job_postings WHERE company_id = p_company_id);
  DELETE FROM job_postings WHERE company_id = p_company_id;
  DELETE FROM employees WHERE company_id = p_company_id;
  DELETE FROM skills WHERE company_id = p_company_id;

  -- Subscription data
  DELETE FROM subscription_payments WHERE company_id = p_company_id;
  DELETE FROM subscription_history WHERE subscription_id IN (SELECT id FROM company_subscriptions WHERE company_id = p_company_id);
  DELETE FROM company_subscriptions WHERE company_id = p_company_id;

  -- User sessions - Supprimer TOUTES les sessions actives
  DELETE FROM active_sessions WHERE user_id IN (SELECT id FROM profiles WHERE company_id = p_company_id);
  DELETE FROM auth.sessions WHERE user_id IN (SELECT id FROM profiles WHERE company_id = p_company_id);

  -- Sales document items
  DELETE FROM invoice_items WHERE invoice_id IN (SELECT id FROM invoices WHERE company_id = p_company_id);
  DELETE FROM order_items WHERE order_id IN (SELECT id FROM orders WHERE company_id = p_company_id);
  DELETE FROM quote_items WHERE quote_id IN (SELECT id FROM quotes WHERE company_id = p_company_id);
  DELETE FROM supplier_invoice_items WHERE invoice_id IN (SELECT id FROM supplier_invoices WHERE company_id = p_company_id);

  -- Projects
  DELETE FROM tasks WHERE company_id = p_company_id;
  DELETE FROM project_events WHERE company_id = p_company_id;
  DELETE FROM projects WHERE company_id = p_company_id;

  -- Sales documents
  DELETE FROM payment_schedules WHERE invoice_id IN (SELECT id FROM invoices WHERE company_id = p_company_id);
  DELETE FROM invoice_payment_links WHERE invoice_id IN (SELECT id FROM invoices WHERE company_id = p_company_id);
  DELETE FROM payments WHERE company_id = p_company_id;
  DELETE FROM invoices WHERE company_id = p_company_id;
  DELETE FROM order_access_links WHERE order_id IN (SELECT id FROM orders WHERE company_id = p_company_id);
  DELETE FROM orders WHERE company_id = p_company_id;
  DELETE FROM quotes WHERE company_id = p_company_id;
  DELETE FROM customers WHERE company_id = p_company_id;

  -- Supplier documents
  DELETE FROM supplier_invoices WHERE company_id = p_company_id;
  DELETE FROM suppliers WHERE company_id = p_company_id;

  -- Stock and warehouse
  DELETE FROM stock_levels WHERE company_id = p_company_id;
  DELETE FROM stock_movements WHERE company_id = p_company_id;
  DELETE FROM shipment_items WHERE shipment_id IN (SELECT id FROM shipments WHERE company_id = p_company_id);
  DELETE FROM shipments WHERE company_id = p_company_id;

  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'store_warehouse_assignments') THEN
    DELETE FROM store_warehouse_assignments WHERE warehouse_id IN (SELECT id FROM warehouses WHERE company_id = p_company_id);
  END IF;

  DELETE FROM warehouses WHERE company_id = p_company_id;

  -- Products and services
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'service_items') THEN
    DELETE FROM service_items WHERE service_id IN (SELECT id FROM products WHERE company_id = p_company_id AND type = 'service');
  END IF;

  DELETE FROM products WHERE company_id = p_company_id;
  DELETE FROM product_categories WHERE company_id = p_company_id;
  DELETE FROM service_categories WHERE company_id = p_company_id;

  -- CRM
  DELETE FROM crm_activities WHERE company_id = p_company_id;
  DELETE FROM crm_interactions WHERE company_id = p_company_id;
  DELETE FROM crm_opportunities WHERE company_id = p_company_id;
  DELETE FROM crm_tasks WHERE company_id = p_company_id;
  DELETE FROM crm_documents WHERE company_id = p_company_id;
  DELETE FROM crm_emails WHERE company_id = p_company_id;
  DELETE FROM crm_tags WHERE company_id = p_company_id;
  DELETE FROM crm_contacts WHERE company_id = p_company_id;

  -- Accounting
  DELETE FROM accounting_entry_lines WHERE company_id = p_company_id;
  DELETE FROM accounting_entries WHERE company_id = p_company_id;
  DELETE FROM accounting_journals WHERE company_id = p_company_id;
  DELETE FROM accounting_plan WHERE company_id = p_company_id;
  DELETE FROM daily_expenses WHERE company_id = p_company_id;
  DELETE FROM misc_payments WHERE company_id = p_company_id;
  DELETE FROM tax_charges WHERE company_id = p_company_id;
  DELETE FROM cash_transactions WHERE company_id = p_company_id;
  DELETE FROM wire_transfers WHERE company_id = p_company_id;
  DELETE FROM internal_transfers WHERE company_id = p_company_id;
  DELETE FROM deposit_slips WHERE company_id = p_company_id;
  DELETE FROM banks WHERE company_id = p_company_id;

  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'vat_declarations') THEN
    DELETE FROM vat_declarations WHERE company_id = p_company_id;
  END IF;

  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'fiscal_years') THEN
    DELETE FROM fiscal_years WHERE company_id = p_company_id;
  END IF;

  -- Budget
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'budget_alerts') THEN
    DELETE FROM budget_alerts
    WHERE budget_line_id IN (
      SELECT id FROM budget_lines WHERE budget_id IN (SELECT id FROM budgets WHERE company_id = p_company_id)
    );
  END IF;

  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'budget_expenses') THEN
    DELETE FROM budget_expenses
    WHERE budget_line_id IN (
      SELECT id FROM budget_lines WHERE budget_id IN (SELECT id FROM budgets WHERE company_id = p_company_id)
    );
  END IF;

  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'budget_allocations') THEN
    DELETE FROM budget_allocations
    WHERE budget_line_id IN (
      SELECT id FROM budget_lines WHERE budget_id IN (SELECT id FROM budgets WHERE company_id = p_company_id)
    );
  END IF;

  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'budget_forecasts') THEN
    DELETE FROM budget_forecasts WHERE budget_id IN (SELECT id FROM budgets WHERE company_id = p_company_id);
  END IF;

  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'budget_revisions') THEN
    DELETE FROM budget_revisions WHERE budget_id IN (SELECT id FROM budgets WHERE company_id = p_company_id);
  END IF;

  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'budget_lines') THEN
    DELETE FROM budget_lines WHERE budget_id IN (SELECT id FROM budgets WHERE company_id = p_company_id);
  END IF;

  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'budgets') THEN
    DELETE FROM budgets WHERE company_id = p_company_id;
  END IF;

  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'budget_categories') THEN
    DELETE FROM budget_categories WHERE company_id = p_company_id;
  END IF;

  -- Legal
  DELETE FROM dispute_fees WHERE company_id = p_company_id;
  DELETE FROM disputes WHERE company_id = p_company_id;
  DELETE FROM contract_parties WHERE contract_id IN (SELECT id FROM contracts WHERE company_id = p_company_id);
  DELETE FROM contracts WHERE company_id = p_company_id;
  DELETE FROM legal_fees WHERE company_id = p_company_id;
  DELETE FROM legal_consultants WHERE company_id = p_company_id;
  DELETE FROM law_firms WHERE company_id = p_company_id;

  -- Partnerships
  DELETE FROM partnership_activities WHERE company_id = p_company_id;
  DELETE FROM partnership_contracts WHERE company_id = p_company_id;
  DELETE FROM partnership_opportunities WHERE company_id = p_company_id;
  DELETE FROM partners WHERE company_id = p_company_id;

  -- Promotion/Marketing
  DELETE FROM campaign_recipients WHERE campaign_id IN (SELECT id FROM promotion_campaigns WHERE company_id = p_company_id);
  DELETE FROM campaign_analytics WHERE campaign_id IN (SELECT id FROM promotion_campaigns WHERE company_id = p_company_id);
  DELETE FROM promotion_campaigns WHERE company_id = p_company_id;
  DELETE FROM professional_notes WHERE company_id = p_company_id;
  DELETE FROM sms_templates WHERE company_id = p_company_id;
  DELETE FROM email_templates WHERE company_id = p_company_id;

  -- Personal tasks
  DELETE FROM personal_tasks WHERE user_id IN (SELECT id FROM profiles WHERE company_id = p_company_id);

  -- Modification history
  DELETE FROM modification_history WHERE company_id = p_company_id;

  -- Workplace
  DELETE FROM workplace_reactions WHERE post_id IN (
    SELECT id FROM workplace_posts WHERE channel_id IN (
      SELECT id FROM workplace_channels WHERE team_id IN (
        SELECT id FROM workplace_teams WHERE company_id = p_company_id
      )
    )
  );
  DELETE FROM workplace_mentions WHERE target_type = 'post' AND target_id IN (
    SELECT id FROM workplace_posts WHERE channel_id IN (
      SELECT id FROM workplace_channels WHERE team_id IN (
        SELECT id FROM workplace_teams WHERE company_id = p_company_id
      )
    )
  );
  DELETE FROM workplace_comments WHERE post_id IN (
    SELECT id FROM workplace_posts WHERE channel_id IN (
      SELECT id FROM workplace_channels WHERE team_id IN (
        SELECT id FROM workplace_teams WHERE company_id = p_company_id
      )
    )
  );
  DELETE FROM workplace_poll_votes WHERE poll_id IN (
    SELECT id FROM workplace_polls WHERE post_id IN (
      SELECT id FROM workplace_posts WHERE channel_id IN (
        SELECT id FROM workplace_channels WHERE team_id IN (
          SELECT id FROM workplace_teams WHERE company_id = p_company_id
        )
      )
    )
  );
  DELETE FROM workplace_polls WHERE post_id IN (
    SELECT id FROM workplace_posts WHERE channel_id IN (
      SELECT id FROM workplace_channels WHERE team_id IN (
        SELECT id FROM workplace_teams WHERE company_id = p_company_id
      )
    )
  );
  DELETE FROM workplace_event_attendees WHERE event_id IN (
    SELECT id FROM workplace_events WHERE post_id IN (
      SELECT id FROM workplace_posts WHERE channel_id IN (
        SELECT id FROM workplace_channels WHERE team_id IN (
          SELECT id FROM workplace_teams WHERE company_id = p_company_id
        )
      )
    )
  );
  DELETE FROM workplace_events WHERE post_id IN (
    SELECT id FROM workplace_posts WHERE channel_id IN (
      SELECT id FROM workplace_channels WHERE team_id IN (
        SELECT id FROM workplace_teams WHERE company_id = p_company_id
      )
    )
  );
  DELETE FROM workplace_posts WHERE channel_id IN (
    SELECT id FROM workplace_channels WHERE team_id IN (
      SELECT id FROM workplace_teams WHERE company_id = p_company_id
    )
  );
  DELETE FROM workplace_channel_members WHERE channel_id IN (
    SELECT id FROM workplace_channels WHERE team_id IN (
      SELECT id FROM workplace_teams WHERE company_id = p_company_id
    )
  );
  DELETE FROM workplace_channels WHERE team_id IN (
    SELECT id FROM workplace_teams WHERE company_id = p_company_id
  );
  DELETE FROM workplace_team_members WHERE team_id IN (
    SELECT id FROM workplace_teams WHERE company_id = p_company_id
  );
  DELETE FROM workplace_teams WHERE company_id = p_company_id;
  DELETE FROM workplace_document_members WHERE document_id IN (
    SELECT id FROM workplace_documents WHERE company_id = p_company_id
  );
  DELETE FROM workplace_documents WHERE company_id = p_company_id;
  DELETE FROM workplace_department_members WHERE department_id IN (
    SELECT id FROM workplace_departments WHERE company_id = p_company_id
  );
  DELETE FROM workplace_departments WHERE company_id = p_company_id;

  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'work_health') THEN
    DELETE FROM work_health WHERE company_id = p_company_id;
  END IF;

  -- Direct messages
  DELETE FROM workplace_direct_messages
  WHERE sender_id IN (SELECT id FROM profiles WHERE company_id = p_company_id)
    OR receiver_id IN (SELECT id FROM profiles WHERE company_id = p_company_id);

  -- Workspace notifications
  DELETE FROM workspace_notifications WHERE user_id IN (SELECT id FROM profiles WHERE company_id = p_company_id);

  -- Network and messaging
  DELETE FROM messages WHERE sender_company_id = p_company_id OR recipient_company_id = p_company_id;
  DELETE FROM network_connections WHERE requester_company_id = p_company_id OR recipient_company_id = p_company_id;
  DELETE FROM business_opportunities WHERE company_id = p_company_id;

  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'opportunity_applications') THEN
    DELETE FROM opportunity_applications WHERE company_id = p_company_id;
  END IF;

  -- Business cards
  DELETE FROM virtual_business_cards WHERE user_id IN (SELECT id FROM profiles WHERE company_id = p_company_id);

  -- AI Usage
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'yiri_ai_messages') THEN
    DELETE FROM yiri_ai_messages WHERE conversation_id IN (SELECT id FROM yiri_ai_conversations WHERE company_id = p_company_id);
  END IF;

  DELETE FROM yiri_ai_conversations WHERE company_id = p_company_id;
  DELETE FROM ai_usage_logs WHERE company_id = p_company_id;

  -- Support
  DELETE FROM ticket_messages WHERE ticket_id IN (SELECT id FROM support_tickets WHERE company_id = p_company_id);
  DELETE FROM ticket_attachments WHERE ticket_id IN (SELECT id FROM support_tickets WHERE company_id = p_company_id);
  DELETE FROM support_tickets WHERE company_id = p_company_id;
  DELETE FROM company_chat_messages WHERE room_id IN (SELECT id FROM company_chat_rooms WHERE company_id = p_company_id);
  DELETE FROM company_chat_rooms WHERE company_id = p_company_id;

  -- Sales and commercial
  DELETE FROM sales_link_visits WHERE link_id IN (SELECT id FROM sales_tracking_links WHERE company_id = p_company_id);
  DELETE FROM sales_tracking_links WHERE company_id = p_company_id;

  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'field_form_submissions') THEN
    DELETE FROM field_form_submissions WHERE company_id = p_company_id;
  END IF;

  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'field_form_fields') THEN
    DELETE FROM field_form_fields WHERE template_id IN (SELECT id FROM field_form_templates WHERE company_id = p_company_id);
  END IF;

  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'field_form_templates') THEN
    DELETE FROM field_form_templates WHERE company_id = p_company_id;
  END IF;

  -- Platform data
  DELETE FROM platform_activity_logs WHERE company_id = p_company_id;

  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'platform_campaign_recipients') THEN
    DELETE FROM platform_campaign_recipients WHERE company_id = p_company_id;
  END IF;

  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'platform_invoices') THEN
    DELETE FROM platform_invoices WHERE company_id = p_company_id;
  END IF;

  -- Settings and misc
  DELETE FROM sales_representatives WHERE company_id = p_company_id;
  DELETE FROM storage_usage WHERE company_id = p_company_id;
  DELETE FROM notifications WHERE company_id = p_company_id;
  DELETE FROM company_ai_usage WHERE company_id = p_company_id;
  DELETE FROM company_modules WHERE company_id = p_company_id;
  DELETE FROM company_settings WHERE company_id = p_company_id;
  DELETE FROM email_settings WHERE company_id = p_company_id;
  DELETE FROM payment_settings WHERE company_id = p_company_id;
  DELETE FROM invoice_reminder_settings WHERE company_id = p_company_id;

  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'pusher_settings') THEN
    DELETE FROM pusher_settings WHERE company_id = p_company_id;
  END IF;

  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'api_credentials') THEN
    DELETE FROM api_credentials WHERE company_id = p_company_id;
  END IF;

  DELETE FROM document_templates WHERE company_id = p_company_id;

  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'company_segmentation_data') THEN
    DELETE FROM company_segmentation_data WHERE company_id = p_company_id;
  END IF;

  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'network_pack_payments') THEN
    DELETE FROM network_pack_payments WHERE pack_id IN (SELECT id FROM company_network_packs WHERE company_id = p_company_id);
  END IF;

  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'company_network_packs') THEN
    DELETE FROM company_network_packs WHERE company_id = p_company_id;
  END IF;

  -- User roles and departments
  DELETE FROM role_permissions WHERE role_id IN (SELECT id FROM roles WHERE company_id = p_company_id);

  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'role_sub_menu_permissions') THEN
    DELETE FROM role_sub_menu_permissions WHERE role_id IN (SELECT id FROM roles WHERE company_id = p_company_id);
  END IF;

  DELETE FROM roles WHERE company_id = p_company_id;
  DELETE FROM departments WHERE company_id = p_company_id;

  -- Delete users from auth.users (this will cascade to profiles)
  FOR v_user_id IN
    SELECT id FROM profiles WHERE company_id = p_company_id
  LOOP
    DELETE FROM auth.users WHERE id = v_user_id;
  END LOOP;

  -- Finally delete company
  DELETE FROM companies WHERE id = p_company_id;

  -- Nettoyer les forced_logouts après 5 minutes
  DELETE FROM forced_logouts WHERE company_id = p_company_id AND created_at < now() - interval '5 minutes';

  RETURN jsonb_build_object(
    'success', true,
    'archive_id', v_archive_id,
    'users_affected', v_users_count,
    'users_deleted', v_users_count,
    'related_data', v_related_data
  );
END;
$$;

-- Create alias function
CREATE OR REPLACE FUNCTION delete_company_complete(p_company_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  RETURN delete_company_with_archive(p_company_id, NULL, 'Suppression via portail admin', NULL);
END;
$$;

-- Grant permissions
GRANT EXECUTE ON FUNCTION delete_company_with_archive(uuid, uuid, text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION delete_company_with_archive(uuid, uuid, text, text) TO service_role;
GRANT EXECUTE ON FUNCTION delete_company_complete(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION delete_company_complete(uuid) TO service_role;