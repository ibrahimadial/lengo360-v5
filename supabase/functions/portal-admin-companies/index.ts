import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.57.4';
import { getCorsHeaders } from '../_shared/corsConfig.ts';

const supabase = createClient(
  Deno.env.get('SUPABASE_URL') ?? '',
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
);

Deno.serve(async (req) => {
  const origin = req.headers.get('origin');
  const corsHeaders = getCorsHeaders(origin);

  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders, status: 200 });
  }

  try {
    const { admin_id, action, company_id, new_status } = await req.json();

    if (!admin_id) {
      return new Response(
        JSON.stringify({ error: 'admin_id manquant' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 400 }
      );
    }

    const { data: admin, error: adminError } = await supabase
      .from('platform_admins')
      .select('id, role, is_active')
      .eq('id', admin_id)
      .eq('is_active', true)
      .maybeSingle();

    if (adminError || !admin) {
      return new Response(
        JSON.stringify({ error: 'Accès non autorisé' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 403 }
      );
    }

    if (action === 'list') {
      try {
        const { data: companies, error: companiesError } = await supabase
          .from('companies')
          .select(`
            id,
            name,
            email,
            phone,
            address,
            business_type,
            business_sector,
            country,
            manager_name,
            manager_title,
            created_at,
            logo_url,
            company_segmentation_data (
              company_size,
              region_guinea,
              country,
              region
            )
          `)
          .order('created_at', { ascending: false });

        if (companiesError) {
          console.error('Error fetching companies:', companiesError);
          throw companiesError;
        }

        if (!companies || companies.length === 0) {
          return new Response(
            JSON.stringify({ companies: [] }),
            { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 200 }
          );
        }

        // Process companies sequentially to avoid overwhelming the database
        const enrichedCompanies = [];
        for (const company of companies) {
          try {
            const [userCount, subscriptionActive, subscriptionLatest, modulesCount] = await Promise.all([
              supabase
                .from('profiles')
                .select('id', { count: 'exact', head: true })
                .eq('company_id', company.id),
              supabase
                .from('company_subscriptions')
                .select(`
                  status,
                  billing_cycle,
                  end_date,
                  trial_end_date,
                  subscription_plans (name)
                `)
                .eq('company_id', company.id)
                .eq('status', 'active')
                .order('created_at', { ascending: false })
                .limit(1)
                .maybeSingle(),
              supabase
                .from('company_subscriptions')
                .select(`
                  status,
                  billing_cycle,
                  end_date,
                  trial_end_date,
                  subscription_plans (name)
                `)
                .eq('company_id', company.id)
                .order('created_at', { ascending: false })
                .limit(1)
                .maybeSingle(),
              supabase
                .from('company_modules')
                .select('id', { count: 'exact', head: true })
                .eq('company_id', company.id)
                .eq('is_enabled', true)
            ]);

            const subscription = subscriptionActive.data || subscriptionLatest.data;

            // Calculate real status based on dates and current status
            let calculatedStatus = subscription?.status || 'none';

            if (subscription) {
              const now = new Date();
              const endDate = subscription.end_date ? new Date(subscription.end_date) : null;
              const trialEndDate = subscription.trial_end_date ? new Date(subscription.trial_end_date) : null;

              // Check if trial expired
              if (trialEndDate && trialEndDate < now && subscription.status !== 'active') {
                calculatedStatus = 'expired';
              }
              // Check if subscription expired
              else if (endDate && endDate < now && subscription.status !== 'active') {
                calculatedStatus = 'expired';
              }
              // Check if in trial period
              else if (trialEndDate && trialEndDate >= now && subscription.status !== 'active') {
                calculatedStatus = 'trial';
              }
              // If status is failed, pending, or cancelled, keep it but check dates
              else if (subscription.status === 'failed' || subscription.status === 'pending') {
                if (endDate && endDate < now) {
                  calculatedStatus = 'expired';
                } else if (trialEndDate && trialEndDate < now) {
                  calculatedStatus = 'expired';
                } else {
                  calculatedStatus = 'suspended';
                }
              }
            }

            enrichedCompanies.push({
              ...company,
              user_count: userCount.count || 0,
              subscription_status: calculatedStatus,
              subscription_plan_name: subscription?.subscription_plans?.name || 'Aucun',
              subscription_billing_cycle: subscription?.billing_cycle || null,
              modules_count: modulesCount.count || 0
            });
          } catch (companyError: any) {
            console.error(`Error enriching company ${company.id}:`, companyError);
            // Add company with default values if enrichment fails
            enrichedCompanies.push({
              ...company,
              user_count: 0,
              subscription_status: 'none',
              subscription_plan_name: 'Aucun',
              subscription_billing_cycle: null,
              modules_count: 0
            });
          }
        }

        return new Response(
          JSON.stringify({ companies: enrichedCompanies }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 200 }
        );
      } catch (listError: any) {
        console.error('List action error:', listError);
        return new Response(
          JSON.stringify({ error: 'Erreur lors du chargement', details: listError.message }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 500 }
        );
      }
    }

    if (action === 'update_status') {
      if (!company_id || !new_status) {
        return new Response(
          JSON.stringify({ error: 'Paramètres manquants' }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 400 }
        );
      }

      const { error: updateError } = await supabase
        .from('company_subscriptions')
        .update({ status: new_status })
        .eq('company_id', company_id);

      if (updateError) throw updateError;

      return new Response(
        JSON.stringify({ success: true }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 200 }
      );
    }

    if (action === 'delete') {
      if (!company_id) {
        return new Response(
          JSON.stringify({ error: 'company_id manquant' }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 400 }
        );
      }

      if (admin.role !== 'super_admin' && admin.role !== 'admin') {
        return new Response(
          JSON.stringify({ error: 'Permissions insuffisantes' }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 403 }
        );
      }

      try {
        const { error: deleteError } = await supabase.rpc('delete_company_complete', {
          p_company_id: company_id
        });

        if (deleteError) {
          console.error('Delete company error:', deleteError);
          return new Response(
            JSON.stringify({ error: 'Erreur lors de la suppression', details: deleteError.message }),
            { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 500 }
          );
        }

        return new Response(
          JSON.stringify({ success: true }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 200 }
        );
      } catch (deleteError: any) {
        console.error('Delete catch error:', deleteError);
        return new Response(
          JSON.stringify({ error: 'Erreur lors de la suppression', details: deleteError.message }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 500 }
        );
      }
    }

    return new Response(
      JSON.stringify({ error: 'Action non reconnue' }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 400 }
    );

  } catch (error: any) {
    console.error('Global error:', error);
    return new Response(
      JSON.stringify({ error: 'Erreur serveur', details: error.message }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 500 }
    );
  }
});
