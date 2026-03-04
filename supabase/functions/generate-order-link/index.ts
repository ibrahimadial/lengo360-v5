import { createClient } from 'jsr:@supabase/supabase-js@2';
import { corsHeaders } from '../_shared/corsConfig.ts';

const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(
        JSON.stringify({ error: 'Authorization header manquant' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const token = authHeader.replace('Bearer ', '');
    const { data: { user }, error: authError } = await supabase.auth.getUser(token);

    if (authError || !user) {
      return new Response(
        JSON.stringify({ error: 'Non autorisé' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const { order_id, expiry_days = 10 } = await req.json();

    if (!order_id) {
      return new Response(
        JSON.stringify({ error: 'order_id requis' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Vérifier que l'utilisateur a accès à cette commande
    const { data: order, error: orderError } = await supabase
      .from('orders')
      .select('id, company_id')
      .eq('id', order_id)
      .maybeSingle();

    if (orderError || !order) {
      return new Response(
        JSON.stringify({ error: 'Commande introuvable' }),
        { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Vérifier que l'utilisateur appartient à la même entreprise
    const { data: profile } = await supabase
      .from('profiles')
      .select('company_id')
      .eq('id', user.id)
      .maybeSingle();

    if (!profile || profile.company_id !== order.company_id) {
      return new Response(
        JSON.stringify({ error: 'Accès refusé' }),
        { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Vérifier si un lien non expiré existe déjà
    const { data: existingLink } = await supabase
      .from('order_access_links')
      .select('access_token, expires_at')
      .eq('order_id', order_id)
      .gt('expires_at', new Date().toISOString())
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (existingLink) {
      const baseUrl = req.headers.get('origin') || supabaseUrl.replace('supabase.co', 'vercel.app');
      return new Response(
        JSON.stringify({
          success: true,
          access_token: existingLink.access_token,
          expires_at: existingLink.expires_at,
          url: `${baseUrl}/order/${existingLink.access_token}`
        }),
        { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Générer un nouveau token
    const { data: tokenData, error: tokenError } = await supabase
      .rpc('generate_order_access_token');

    if (tokenError) {
      console.error('Erreur RPC generate_order_access_token:', tokenError);
      return new Response(
        JSON.stringify({
          error: 'Erreur lors de la génération du token',
          details: tokenError.message
        }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (!tokenData) {
      return new Response(
        JSON.stringify({ error: 'Token vide reçu de la fonction' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const accessToken = tokenData;

    // Calculer la date d'expiration
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + expiry_days);

    // Créer le lien d'accès (service role bypass RLS automatiquement)
    const { data: link, error: linkError } = await supabase
      .from('order_access_links')
      .insert({
        order_id,
        access_token: accessToken,
        expires_at: expiresAt.toISOString(),
        created_by: user.id
      })
      .select()
      .single();

    if (linkError) {
      console.error('Erreur insertion order_access_links:', linkError);
      return new Response(
        JSON.stringify({
          error: 'Erreur lors de la création du lien',
          details: linkError.message,
          code: linkError.code
        }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (!link) {
      return new Response(
        JSON.stringify({ error: 'Aucun lien créé (réponse vide)' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Construire l'URL complète
    const baseUrl = req.headers.get('origin') || supabaseUrl.replace('supabase.co', 'vercel.app');
    const fullUrl = `${baseUrl}/order/${accessToken}`;

    return new Response(
      JSON.stringify({
        success: true,
        access_token: accessToken,
        expires_at: link.expires_at,
        url: fullUrl
      }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error: any) {
    console.error('Erreur dans generate-order-link:', error);
    return new Response(
      JSON.stringify({
        error: error.message || 'Erreur interne du serveur',
        details: error.toString()
      }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
