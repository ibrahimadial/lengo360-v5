import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Récupérer la clé API Elastic Email depuis platform_settings
    const { data: platformSettings, error: settingsError } = await supabase
      .from('platform_settings')
      .select('elastic_email_api_key, sender_email')
      .single();

    if (settingsError || !platformSettings) {
      throw new Error('Configuration plateforme non trouvée: ' + settingsError?.message);
    }

    if (!platformSettings.elastic_email_api_key) {
      throw new Error('Clé API Elastic Email manquante dans platform_settings');
    }

    // Récupérer l'email de test depuis la requête
    const { testEmail } = await req.json();
    const targetEmail = testEmail || 'test@example.com';

    // Test direct de l'API Elastic Email
    const payload = {
      Recipients: {
        To: [targetEmail],
      },
      Content: {
        Body: [
          {
            ContentType: "HTML",
            Content: `
              <div style="font-family: Arial, sans-serif; padding: 20px;">
                <h2 style="color: #2563eb;">Test Email - Lengo360</h2>
                <p>Ceci est un email de test pour vérifier la configuration Elastic Email.</p>
                <p>Si vous recevez cet email, la configuration fonctionne correctement.</p>
                <p style="color: #666; font-size: 12px; margin-top: 30px;">
                  Email envoyé le ${new Date().toLocaleString('fr-FR')}
                </p>
              </div>
            `,
            Charset: "utf-8",
          },
          {
            ContentType: "PlainText",
            Content: "Test Email Lengo360 - Si vous recevez cet email, la configuration fonctionne correctement.",
            Charset: "utf-8",
          },
        ],
        From: platformSettings.sender_email,
        FromName: "Lengo360 Test",
        Subject: "Test Configuration Email - Lengo360",
      },
    };

    const response = await fetch('https://api.elasticemail.com/v4/emails/transactional', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-ElasticEmail-ApiKey': platformSettings.elastic_email_api_key,
      },
      body: JSON.stringify(payload),
    });

    const responseText = await response.text();
    let responseData;
    try {
      responseData = JSON.parse(responseText);
    } catch {
      responseData = { raw: responseText };
    }

    if (!response.ok) {
      console.error('❌ Erreur API Elastic Email');
      return new Response(
        JSON.stringify({
          success: false,
          error: 'Erreur API Elastic Email',
          status: response.status,
          details: responseData,
          diagnosis: response.status === 401
            ? 'Clé API invalide ou expirée'
            : response.status === 402
            ? 'Quota dépassé ou compte suspendu'
            : response.status === 403
            ? 'Email expéditeur non vérifié'
            : 'Erreur inconnue - vérifiez les logs'
        }),
        {
          status: 200,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    return new Response(
      JSON.stringify({
        success: true,
        message: 'Email de test envoyé avec succès!',
        transactionId: responseData.TransactionID,
        sentTo: targetEmail,
        details: responseData
      }),
      {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );

  } catch (error: any) {
    console.error('❌ Erreur:', error);
    return new Response(
      JSON.stringify({
        success: false,
        error: error.message || 'Erreur inconnue',
        stack: error.stack
      }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  }
});
