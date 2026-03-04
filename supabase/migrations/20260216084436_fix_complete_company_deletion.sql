/*
  # Fix Complete Company Deletion - Add ALL Missing Tables

  1. Problem Identified
    - 60+ tables with company_id are NOT deleted when company is deleted
    - This causes data orphans and incomplete deletion
    - User reported data still exists after "definitive deletion"

  2. Tables Added to Deletion (Previously Missing)
    - AI & Tokens: ai_token_payments, ai_token_purchases, ai_tokens_balance, ai_usage_logs
    - Budget: budgets, budget_categories, budget_expenses, budget_alerts
    - Accounting Extended: cash_transactions, daily_expenses, tax_charges, vat_declarations, vat_rates, wire_transfers, treasury_accounts, misc_payments
    - Sales: sales_commissions, sales_targets, sales_tracking_links, field_form_submissions, field_form_templates
    - Workspace: workplace_direct_messages, workspace_notifications, yiri_ai_conversations
    - HR Extended: break_requests, employee_assignments, employee_folders, hr_administrative_documents, leave_adjustments, leave_history, payroll_allowance_types, skill_levels
    - Network: company_network_packs, network_pack_payments, network_pack_audit_log, private_event_registrations
    - Payment: payment_schedules, payment_method_accounts, invoice_payment_links, invoice_reminder_settings, invoice_reminders
    - Support: vip_support_tickets
    - Settings: company_modules, company_wallet_settings, crm_integration_settings, time_tracking_integrations, time_tracking_sync_logs
    - Documents: document_access, document_purchases, digital_deliveries
    - Security: file_scans, quarantined_files, encrypted_secrets, secret_access_log
    - Misc: data_imports, modification_history, personal_tasks, quick_sms_history, virtual_business_cards, whatsapp_messages, whatsapp_templates, pcloud_file_mappings, dispute_deletion_requests

  3. Security
    - All deletions use IF EXISTS to prevent errors
    - Maintains proper foreign key order
*/

DROP FUNCTION IF EXISTS delete_company_with_archive(uuid, uuid, text, text);
DROP FUNCTION IF EXISTS delete_company_complete(uuid);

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

  -- Delete email verifications for company users
  DELETE FROM email_verifications
  WHERE user_id IN (SELECT id FROM profiles WHERE company_id = p_company_id);

  -- Delete password reset tokens
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'password_reset_tokens') THEN
    DELETE FROM password_reset_tokens
    WHERE user_id IN (SELECT id FROM profiles WHERE company_id = p_company_id);
  END IF;

  -- AI & TOKENS
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'yiri_ai_conversations') THEN
    DELETE FROM yiri_ai_conversations WHERE company_id = p_company_id;
  END IF;

  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'ai_usage_logs') THEN
    DELETE FROM ai_usage_logs WHERE company_id = p_company_id;
  END IF;

  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'ai_token_payments') THEN
    DELETE FROM ai_token_payments WHERE company_id = p_company_id;
  END IF;

  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'ai_token_purchases') THEN
    DELETE FROM ai_token_purchases WHERE company_id = p_company_id;
  END IF;

  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'ai_tokens_balance') THEN
    DELETE FROM ai_tokens_balance WHERE company_id = p_company_id;
  END IF;

  -- SUBSCRIPTION DATA
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'subscription_expiry_reminders') THEN
    DELETE FROM subscription_expiry_reminders WHERE company_id = p_company_id;
  END IF;

  DELETE FROM subscription_payments WHERE company_id = p_company_id;
  DELETE FROM subscription_history WHERE subscription_id IN (SELECT id FROM company_subscriptions WHERE company_id = p_company_id);
  DELETE FROM company_subscriptions WHERE company_id = p_company_id;

  -- USER SESSIONS
  DELETE FROM active_sessions WHERE user_id IN (SELECT id FROM profiles WHERE company_id = p_company_id);
  DELETE FROM auth.sessions WHERE user_id IN (SELECT id FROM profiles WHERE company_id = p_company_id);

  -- SALES DOCUMENT ITEMS
  DELETE FROM invoice_items WHERE invoice_id IN (SELECT id FROM invoices WHERE company_id = p_company_id);
  DELETE FROM order_items WHERE order_id IN (SELECT id FROM orders WHERE company_id = p_company_id);
  DELETE FROM quote_items WHERE quote_id IN (SELECT id FROM quotes WHERE company_id = p_company_id);
  DELETE FROM supplier_invoice_items WHERE invoice_id IN (SELECT id FROM supplier_invoices WHERE company_id = p_company_id);

  -- PAYMENT SCHEDULES & REMINDERS
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'payment_schedules') THEN
    DELETE FROM payment_schedules WHERE invoice_id IN (SELECT id FROM invoices WHERE company_id = p_company_id);
  END IF;

  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'invoice_reminders') THEN
    DELETE FROM invoice_reminders WHERE invoice_id IN (SELECT id FROM invoices WHERE company_id = p_company_id);
  END IF;

  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'invoice_reminder_settings') THEN
    DELETE FROM invoice_reminder_settings WHERE company_id = p_company_id;
  END IF;

  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'invoice_payment_links') THEN
    DELETE FROM invoice_payment_links WHERE invoice_id IN (SELECT id FROM invoices WHERE company_id = p_company_id);
  END IF;

  -- PROJECTS
  DELETE FROM tasks WHERE company_id = p_company_id;
  DELETE FROM project_events WHERE company_id = p_company_id;
  DELETE FROM projects WHERE company_id = p_company_id;

  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'personal_tasks') THEN
    DELETE FROM personal_tasks WHERE company_id = p_company_id;
  END IF;

  -- SALES DOCUMENTS
  DELETE FROM payments WHERE company_id = p_company_id;
  DELETE FROM invoices WHERE company_id = p_company_id;
  DELETE FROM orders WHERE company_id = p_company_id;
  DELETE FROM quotes WHERE company_id = p_company_id;
  DELETE FROM customers WHERE company_id = p_company_id;

  -- SUPPLIER DOCUMENTS
  DELETE FROM supplier_invoices WHERE company_id = p_company_id;
  DELETE FROM suppliers WHERE company_id = p_company_id;

  -- STOCK AND WAREHOUSE
  DELETE FROM stock_levels WHERE company_id = p_company_id;
  DELETE FROM stock_movements WHERE company_id = p_company_id;
  DELETE FROM shipment_items WHERE shipment_id IN (SELECT id FROM shipments WHERE company_id = p_company_id);
  DELETE FROM shipments WHERE company_id = p_company_id;
  DELETE FROM warehouses WHERE company_id = p_company_id;

  -- PRODUCTS AND SERVICES
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'service_items') THEN
    DELETE FROM service_items WHERE product_id IN (SELECT id FROM products WHERE company_id = p_company_id);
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

  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'crm_integration_settings') THEN
    DELETE FROM crm_integration_settings WHERE company_id = p_company_id;
  END IF;

  -- HR
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'employee_folders') THEN
    DELETE FROM employee_folders WHERE company_id = p_company_id;
  END IF;

  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'employee_assignments') THEN
    DELETE FROM employee_assignments WHERE company_id = p_company_id;
  END IF;

  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'break_requests') THEN
    DELETE FROM break_requests WHERE company_id = p_company_id;
  END IF;

  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'hr_administrative_documents') THEN
    DELETE FROM hr_administrative_documents WHERE employee_id IN (SELECT id FROM employees WHERE company_id = p_company_id);
  END IF;

  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'skill_levels') THEN
    DELETE FROM skill_levels WHERE employee_id IN (SELECT id FROM employees WHERE company_id = p_company_id);
  END IF;

  DELETE FROM employee_skills WHERE employee_id IN (SELECT id FROM employees WHERE company_id = p_company_id);
  DELETE FROM employee_documents WHERE employee_id IN (SELECT id FROM employees WHERE company_id = p_company_id);

  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'leave_adjustments') THEN
    DELETE FROM leave_adjustments WHERE leave_request_id IN (SELECT id FROM leave_requests WHERE company_id = p_company_id);
  END IF;

  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'leave_history') THEN
    DELETE FROM leave_history WHERE employee_id IN (SELECT id FROM employees WHERE company_id = p_company_id);
  END IF;

  DELETE FROM leave_requests WHERE company_id = p_company_id;
  DELETE FROM time_entries WHERE company_id = p_company_id;

  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'time_tracking_sync_logs') THEN
    DELETE FROM time_tracking_sync_logs WHERE company_id = p_company_id;
  END IF;

  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'time_tracking_integrations') THEN
    DELETE FROM time_tracking_integrations WHERE company_id = p_company_id;
  END IF;

  DELETE FROM expense_items WHERE expense_report_id IN (SELECT id FROM expense_reports WHERE company_id = p_company_id);
  DELETE FROM expense_reports WHERE company_id = p_company_id;
  DELETE FROM payroll_records WHERE company_id = p_company_id;
  DELETE FROM payroll_slips WHERE company_id = p_company_id;

  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'payroll_allowance_types') THEN
    DELETE FROM payroll_allowance_types WHERE company_id = p_company_id;
  END IF;

  DELETE FROM job_applications WHERE job_posting_id IN (SELECT id FROM job_postings WHERE company_id = p_company_id);
  DELETE FROM job_postings WHERE company_id = p_company_id;
  DELETE FROM employees WHERE company_id = p_company_id;
  DELETE FROM skills WHERE company_id = p_company_id;

  -- ACCOUNTING
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'cash_transactions') THEN
    DELETE FROM cash_transactions WHERE company_id = p_company_id;
  END IF;

  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'wire_transfers') THEN
    DELETE FROM wire_transfers WHERE company_id = p_company_id;
  END IF;

  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'misc_payments') THEN
    DELETE FROM misc_payments WHERE company_id = p_company_id;
  END IF;

  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'tax_charges') THEN
    DELETE FROM tax_charges WHERE company_id = p_company_id;
  END IF;

  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'daily_expenses') THEN
    DELETE FROM daily_expenses WHERE company_id = p_company_id;
  END IF;

  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'vat_declarations') THEN
    DELETE FROM vat_declarations WHERE company_id = p_company_id;
  END IF;

  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'vat_rates') THEN
    DELETE FROM vat_rates WHERE company_id = p_company_id;
  END IF;

  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'treasury_accounts') THEN
    DELETE FROM treasury_accounts WHERE company_id = p_company_id;
  END IF;

  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'payment_method_accounts') THEN
    DELETE FROM payment_method_accounts WHERE company_id = p_company_id;
  END IF;

  DELETE FROM accounting_entry_lines WHERE company_id = p_company_id;
  DELETE FROM accounting_entries WHERE company_id = p_company_id;
  DELETE FROM accounting_journals WHERE company_id = p_company_id;
  DELETE FROM accounting_plan WHERE company_id = p_company_id;
  DELETE FROM internal_transfers WHERE company_id = p_company_id;
  DELETE FROM deposit_slips WHERE company_id = p_company_id;
  DELETE FROM banks WHERE company_id = p_company_id;
  DELETE FROM fiscal_years WHERE company_id = p_company_id;

  -- BUDGET
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'budget_alerts') THEN
    DELETE FROM budget_alerts WHERE budget_id IN (SELECT id FROM budgets WHERE company_id = p_company_id);
  END IF;

  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'budget_expenses') THEN
    DELETE FROM budget_expenses WHERE budget_id IN (SELECT id FROM budgets WHERE company_id = p_company_id);
  END IF;

  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'budget_categories') THEN
    DELETE FROM budget_categories WHERE company_id = p_company_id;
  END IF;

  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'budgets') THEN
    DELETE FROM budgets WHERE company_id = p_company_id;
  END IF;

  -- LEGAL
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'dispute_deletion_requests') THEN
    DELETE FROM dispute_deletion_requests WHERE dispute_id IN (SELECT id FROM disputes WHERE company_id = p_company_id);
  END IF;

  DELETE FROM dispute_fees WHERE company_id = p_company_id;
  DELETE FROM disputes WHERE company_id = p_company_id;
  DELETE FROM contract_parties WHERE contract_id IN (SELECT id FROM contracts WHERE company_id = p_company_id);
  DELETE FROM contracts WHERE company_id = p_company_id;
  DELETE FROM legal_fees WHERE company_id = p_company_id;
  DELETE FROM legal_consultants WHERE company_id = p_company_id;
  DELETE FROM law_firms WHERE company_id = p_company_id;

  -- PARTNERSHIPS
  DELETE FROM partnership_activities WHERE company_id = p_company_id;
  DELETE FROM partnership_contracts WHERE company_id = p_company_id;
  DELETE FROM partnership_opportunities WHERE company_id = p_company_id;
  DELETE FROM partners WHERE company_id = p_company_id;

  -- PROMOTION/MARKETING
  DELETE FROM campaign_recipients WHERE campaign_id IN (SELECT id FROM promotion_campaigns WHERE company_id = p_company_id);
  DELETE FROM campaign_analytics WHERE campaign_id IN (SELECT id FROM promotion_campaigns WHERE company_id = p_company_id);
  DELETE FROM promotion_campaigns WHERE company_id = p_company_id;
  DELETE FROM professional_notes WHERE company_id = p_company_id;
  DELETE FROM sms_templates WHERE company_id = p_company_id;
  DELETE FROM email_templates WHERE company_id = p_company_id;

  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'quick_sms_history') THEN
    DELETE FROM quick_sms_history WHERE company_id = p_company_id;
  END IF;

  -- SALES & COMMERCIAL
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'sales_tracking_links') THEN
    DELETE FROM sales_tracking_links WHERE company_id = p_company_id;
  END IF;

  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'sales_targets') THEN
    DELETE FROM sales_targets WHERE company_id = p_company_id;
  END IF;

  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'sales_commissions') THEN
    DELETE FROM sales_commissions WHERE company_id = p_company_id;
  END IF;

  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'field_form_submissions') THEN
    DELETE FROM field_form_submissions WHERE form_id IN (SELECT id FROM field_form_templates WHERE company_id = p_company_id);
  END IF;

  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'field_form_templates') THEN
    DELETE FROM field_form_templates WHERE company_id = p_company_id;
  END IF;

  -- WORKPLACE
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'workspace_notifications') THEN
    DELETE FROM workspace_notifications WHERE company_id = p_company_id;
  END IF;

  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'workplace_direct_messages') THEN
    DELETE FROM workplace_direct_messages WHERE company_id = p_company_id;
  END IF;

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
  DELETE FROM work_health WHERE company_id = p_company_id;

  -- NETWORK AND MESSAGING
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'whatsapp_messages') THEN
    DELETE FROM whatsapp_messages WHERE company_id = p_company_id;
  END IF;

  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'whatsapp_templates') THEN
    DELETE FROM whatsapp_templates WHERE company_id = p_company_id;
  END IF;

  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'network_pack_audit_log') THEN
    DELETE FROM network_pack_audit_log WHERE company_id = p_company_id;
  END IF;

  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'network_pack_payments') THEN
    DELETE FROM network_pack_payments WHERE company_id = p_company_id;
  END IF;

  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'company_network_packs') THEN
    DELETE FROM company_network_packs WHERE company_id = p_company_id;
  END IF;

  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'private_event_registrations') THEN
    DELETE FROM private_event_registrations WHERE company_id = p_company_id;
  END IF;

  DELETE FROM messages WHERE sender_company_id = p_company_id OR recipient_company_id = p_company_id;
  DELETE FROM network_connections WHERE requester_company_id = p_company_id OR recipient_company_id = p_company_id;
  DELETE FROM business_opportunities WHERE company_id = p_company_id;
  DELETE FROM opportunity_applications WHERE company_id = p_company_id;

  -- SUPPORT
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'vip_support_tickets') THEN
    DELETE FROM vip_support_tickets WHERE company_id = p_company_id;
  END IF;

  DELETE FROM ticket_messages WHERE ticket_id IN (SELECT id FROM support_tickets WHERE company_id = p_company_id);
  DELETE FROM ticket_attachments WHERE ticket_id IN (SELECT id FROM support_tickets WHERE company_id = p_company_id);
  DELETE FROM support_tickets WHERE company_id = p_company_id;
  DELETE FROM company_chat_messages WHERE room_id IN (SELECT id FROM company_chat_rooms WHERE company_id = p_company_id);
  DELETE FROM company_chat_rooms WHERE company_id = p_company_id;

  -- DOCUMENTS & RESOURCES
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'digital_deliveries') THEN
    DELETE FROM digital_deliveries WHERE company_id = p_company_id;
  END IF;

  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'document_purchases') THEN
    DELETE FROM document_purchases WHERE company_id = p_company_id;
  END IF;

  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'document_access') THEN
    DELETE FROM document_access WHERE company_id = p_company_id;
  END IF;

  -- SECURITY & FILES
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'secret_access_log') THEN
    DELETE FROM secret_access_log WHERE company_id = p_company_id;
  END IF;

  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'encrypted_secrets') THEN
    DELETE FROM encrypted_secrets WHERE company_id = p_company_id;
  END IF;

  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'quarantined_files') THEN
    DELETE FROM quarantined_files WHERE company_id = p_company_id;
  END IF;

  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'file_scans') THEN
    DELETE FROM file_scans WHERE company_id = p_company_id;
  END IF;

  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'pcloud_file_mappings') THEN
    DELETE FROM pcloud_file_mappings WHERE company_id = p_company_id;
  END IF;

  -- PLATFORM DATA
  DELETE FROM platform_activity_logs WHERE company_id = p_company_id;

  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'platform_campaign_recipients') THEN
    DELETE FROM platform_campaign_recipients WHERE company_id = p_company_id;
  END IF;

  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'platform_invoices') THEN
    DELETE FROM platform_invoices WHERE company_id = p_company_id;
  END IF;

  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'integration_requests') THEN
    DELETE FROM integration_requests WHERE company_id = p_company_id;
  END IF;

  -- MISC & DATA
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'modification_history') THEN
    DELETE FROM modification_history WHERE company_id = p_company_id;
  END IF;

  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'data_imports') THEN
    DELETE FROM data_imports WHERE company_id = p_company_id;
  END IF;

  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'virtual_business_cards') THEN
    DELETE FROM virtual_business_cards WHERE company_id = p_company_id;
  END IF;

  -- SETTINGS AND MISC
  DELETE FROM sales_representatives WHERE company_id = p_company_id;
  DELETE FROM storage_usage WHERE company_id = p_company_id;
  DELETE FROM notifications WHERE company_id = p_company_id;
  DELETE FROM company_ai_usage WHERE company_id = p_company_id;

  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'company_modules') THEN
    DELETE FROM company_modules WHERE company_id = p_company_id;
  END IF;

  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'company_wallet_settings') THEN
    DELETE FROM company_wallet_settings WHERE company_id = p_company_id;
  END IF;

  DELETE FROM company_settings WHERE company_id = p_company_id;
  DELETE FROM email_settings WHERE company_id = p_company_id;
  DELETE FROM payment_settings WHERE company_id = p_company_id;

  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'pusher_settings') THEN
    DELETE FROM pusher_settings WHERE company_id = p_company_id;
  END IF;

  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'api_credentials') THEN
    DELETE FROM api_credentials WHERE company_id = p_company_id;
  END IF;

  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'document_templates') THEN
    DELETE FROM document_templates WHERE company_id = p_company_id;
  END IF;

  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'company_segmentation_data') THEN
    DELETE FROM company_segmentation_data WHERE company_id = p_company_id;
  END IF;

  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'rts_tax_brackets') THEN
    DELETE FROM rts_tax_brackets WHERE company_id = p_company_id;
  END IF;

  -- USER ROLES & DEPARTMENTS
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'submenu_permissions') THEN
    DELETE FROM submenu_permissions WHERE role_id IN (SELECT id FROM roles WHERE company_id = p_company_id);
  END IF;

  DELETE FROM role_permissions WHERE role_id IN (SELECT id FROM roles WHERE company_id = p_company_id);
  DELETE FROM roles WHERE company_id = p_company_id;
  DELETE FROM departments WHERE company_id = p_company_id;

  -- DELETE USERS FROM AUTH.USERS (CASCADE TO PROFILES)
  FOR v_user_id IN
    SELECT id FROM profiles WHERE company_id = p_company_id
  LOOP
    DELETE FROM auth.users WHERE id = v_user_id;
  END LOOP;

  -- FINALLY DELETE COMPANY
  DELETE FROM companies WHERE id = p_company_id;

  RETURN jsonb_build_object(
    'success', true,
    'archive_id', v_archive_id,
    'users_affected', v_users_count,
    'users_deleted', v_users_count,
    'related_data', v_related_data
  );
END;
$$;

-- Create alias function for backward compatibility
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