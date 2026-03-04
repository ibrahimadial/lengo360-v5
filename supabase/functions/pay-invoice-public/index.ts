import 'jsr:@supabase/functions-js/edge-runtime.d.ts';
import { createClient } from 'jsr:@supabase/supabase-js@2';
import { getCorsHeaders, handleCorsOptions } from '../_shared/corsConfig.ts';

interface InvoicePaymentRequest {
  invoice_id: string;
  amount: number;
  currency: string;
  websiteid: string;
  licenseKey: string;
  return_url: string;
  failure_url: string;
  callback_url: string;
  payment_schedule_id?: string;
}

Deno.serve(async (req: Request) => {
  const origin = req.headers.get('origin');
  const corsHeaders = getCorsHeaders(origin);

  if (req.method === 'OPTIONS') {
    return handleCorsOptions(req);
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const body: InvoicePaymentRequest = await req.json();
    const {
      invoice_id,
      amount,
      currency,
      websiteid,
      licenseKey,
      return_url,
      failure_url,
      callback_url,
      payment_schedule_id,
    } = body;

    if (!invoice_id || !amount || !currency || !websiteid || !licenseKey) {
      return new Response(
        JSON.stringify({
          error: 'Missing required fields: invoice_id, amount, currency, websiteid, licenseKey'
        }),
        {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    // Verify invoice exists and is not paid
    const { data: invoice, error: invoiceError } = await supabase
      .from('invoices')
      .select('id, status, company_id, total_amount, amount_paid')
      .eq('id', invoice_id)
      .maybeSingle();

    if (invoiceError || !invoice) {
      return new Response(
        JSON.stringify({ error: 'Invoice not found' }),
        {
          status: 404,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    if (invoice.status === 'paid') {
      return new Response(
        JSON.stringify({ error: 'Invoice is already paid' }),
        {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    // Prepare payment payload
    const paymentPayload = {
      websiteid: websiteid,
      amount: Math.round(amount),
      currency: currency.toUpperCase(),
      return_url: return_url,
      failure_url: failure_url,
      callback_url: callback_url,
    };

    const authHeaderValue = `Basic ${licenseKey}`;
    const response = await fetch('https://portal.lengopay.com/api/v1/payments', {
      method: 'POST',
      headers: {
        'Authorization': authHeaderValue,
        'Accept': 'application/json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(paymentPayload),
    });

    const responseData = await response.json();

    if (response.ok && responseData.status === 'Success' && responseData.payment_url) {
      // Store payment link
      const { error: linkError } = await supabase
        .from('invoice_payment_links')
        .insert({
          invoice_id,
          pay_id: responseData.pay_id,
          payment_url: responseData.payment_url,
          amount,
          currency,
          status: 'pending',
          company_id: invoice.company_id,
          payment_schedule_id: payment_schedule_id || null,
        });

      if (linkError) {
        console.error('[pay-invoice-public] Error storing payment link:', linkError);
      }

      return new Response(
        JSON.stringify({
          success: true,
          pay_id: responseData.pay_id,
          payment_url: responseData.payment_url,
          url: responseData.payment_url,
          message: 'Payment link generated successfully',
        }),
        {
          status: 200,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    } else {
      return new Response(
        JSON.stringify({
          error: 'Failed to generate payment link',
          details: responseData,
        }),
        {
          status: response.status || 500,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }
  } catch (error: any) {
    console.error('[pay-invoice-public] Error:', error);
    return new Response(
      JSON.stringify({
        error: error.message || 'Internal server error',
        details: error.toString()
      }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  }
});
