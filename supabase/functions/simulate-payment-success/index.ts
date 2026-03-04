import 'jsr:@supabase/functions-js/edge-runtime.d.ts';
import { createClient } from 'jsr:@supabase/supabase-js@2';
import { getCorsHeaders, handleCorsOptions } from '../_shared/corsConfig.ts';

interface SimulatePaymentRequest {
  pay_id: string;
  payment_type: 'network_pack' | 'subscription' | 'invoice' | 'ai_token';
}

Deno.serve(async (req: Request) => {
  const origin = req.headers.get('origin');
  const corsHeaders = getCorsHeaders(origin);

  if (req.method === 'OPTIONS') {
    return handleCorsOptions(req);
  }

  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(
        JSON.stringify({ error: 'Missing authorization header' }),
        {
          status: 401,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const body: SimulatePaymentRequest = await req.json();
    const { pay_id, payment_type } = body;

    if (!pay_id || !payment_type) {
      return new Response(
        JSON.stringify({ error: 'Missing pay_id or payment_type' }),
        {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    if (payment_type === 'network_pack') {
      const { data: networkPackPayment } = await supabase
        .from('network_pack_payments')
        .select('*')
        .eq('transaction_id', pay_id)
        .single();

      if (!networkPackPayment) {
        return new Response(
          JSON.stringify({ error: 'Network pack payment not found' }),
          {
            status: 404,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          }
        );
      }

      await supabase
        .from('network_pack_payments')
        .update({
          status: 'completed',
          payment_date: new Date().toISOString(),
          notes: `${networkPackPayment.notes || ''}\n[DEV] Simulated payment success`,
        })
        .eq('transaction_id', pay_id);

      const expiresAt = new Date();
      if (networkPackPayment.billing_cycle === 'monthly') {
        expiresAt.setMonth(expiresAt.getMonth() + 1);
      } else {
        expiresAt.setFullYear(expiresAt.getFullYear() + 1);
      }

      const { data: existingPack } = await supabase
        .from('company_network_packs')
        .select('*')
        .eq('company_id', networkPackPayment.company_id)
        .maybeSingle();

      if (existingPack) {
        await supabase
          .from('company_network_packs')
          .update({
            pack_id: networkPackPayment.pack_id,
            billing_cycle: networkPackPayment.billing_cycle,
            expires_at: expiresAt.toISOString(),
            status: 'active',
            payment_id: networkPackPayment.id,
            updated_at: new Date().toISOString(),
          })
          .eq('id', existingPack.id);
      } else {
        await supabase
          .from('company_network_packs')
          .insert({
            company_id: networkPackPayment.company_id,
            pack_id: networkPackPayment.pack_id,
            billing_cycle: networkPackPayment.billing_cycle,
            expires_at: expiresAt.toISOString(),
            status: 'active',
            payment_id: networkPackPayment.id,
            purchased_at: new Date().toISOString(),
          });
      }

      return new Response(
        JSON.stringify({
          success: true,
          message: 'Payment simulated successfully',
          pack_id: networkPackPayment.pack_id,
          expires_at: expiresAt.toISOString(),
        }),
        {
          status: 200,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    return new Response(
      JSON.stringify({ error: 'Payment type not supported yet' }),
      {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  } catch (error: any) {
    console.error('Error simulating payment:', error);
    return new Response(
      JSON.stringify({
        error: error.message || 'Internal server error',
        details: error.toString(),
      }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  }
});
