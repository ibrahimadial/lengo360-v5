import { createClient } from 'npm:@supabase/supabase-js@2.57.4';
import { corsHeaders } from '../_shared/corsConfig.ts';

const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const supabase = createClient(supabaseUrl, supabaseKey);

    const { code, company_id, plan_id, amount, subscription_payment_id, is_renewal } = await req.json();

    if (!code || !company_id || !plan_id || !amount) {
      return new Response(
        JSON.stringify({
          error: 'Code, company_id, plan_id et amount sont requis'
        }),
        {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      );
    }

    // Appeler la fonction d'application du code promo
    const { data, error } = await supabase.rpc('apply_promo_code', {
      p_code: code,
      p_company_id: company_id,
      p_plan_id: plan_id,
      p_amount: amount,
      p_subscription_payment_id: subscription_payment_id || null,
      p_is_renewal: is_renewal || false
    });

    if (error) {
      console.error('Erreur lors de l\'application du code:', error);
      return new Response(
        JSON.stringify({ error: error.message }),
        {
          status: 500,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      );
    }

    // Vérifier si le code est valide
    if (!data.valid) {
      return new Response(
        JSON.stringify(data),
        {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      );
    }

    return new Response(
      JSON.stringify({
        success: true,
        ...data
      }),
      {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );
  } catch (error: any) {
    console.error('Erreur:', error);
    return new Response(
      JSON.stringify({ error: error.message }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );
  }
});
