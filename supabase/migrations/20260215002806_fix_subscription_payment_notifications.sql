/*
  # Fix Subscription Payment Notifications
  
  Corrects the notification trigger for subscription payments to use the correct table name.
  
  1. Changes
    - Updates the function to use `company_subscriptions` instead of `subscriptions`
    - Ensures notifications are sent to portal admins when payments are completed
*/

-- Function to notify portal admins about new subscription payments
CREATE OR REPLACE FUNCTION notify_portal_admins_new_subscription_payment()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_admin RECORD;
  v_company_name TEXT;
  v_plan_name TEXT;
BEGIN
  -- Only notify for successful payments
  IF NEW.status = 'completed' THEN
    -- Get company and plan details using company_subscriptions (not subscriptions)
    SELECT c.name, sp.name
    INTO v_company_name, v_plan_name
    FROM company_subscriptions cs
    JOIN companies c ON c.id = cs.company_id
    JOIN subscription_plans sp ON sp.id = cs.plan_id
    WHERE cs.id = NEW.subscription_id;

    -- Create notification for finance admins
    FOR v_admin IN 
      SELECT id 
      FROM platform_admins 
      WHERE role IN ('super_admin', 'finance')
      AND is_active = true
    LOOP
      INSERT INTO portal_notifications (
        admin_id,
        title,
        message,
        type,
        link,
        metadata
      )
      VALUES (
        v_admin.id,
        'Nouveau paiement reçu',
        COALESCE(v_company_name, 'Une entreprise') || ' a payé l''abonnement ' || COALESCE(v_plan_name, ''),
        'success',
        '/portal/admin?menu=invoices',
        jsonb_build_object(
          'payment_id', NEW.id,
          'subscription_id', NEW.subscription_id,
          'amount', NEW.amount
        )
      );
    END LOOP;
  END IF;

  RETURN NEW;
END;
$$;

-- Recreate the trigger to ensure it's active
DROP TRIGGER IF EXISTS trigger_notify_portal_admins_new_subscription_payment ON subscription_payments;
CREATE TRIGGER trigger_notify_portal_admins_new_subscription_payment
  AFTER INSERT ON subscription_payments
  FOR EACH ROW
  EXECUTE FUNCTION notify_portal_admins_new_subscription_payment();
