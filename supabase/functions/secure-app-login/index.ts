import { createClient } from 'npm:@supabase/supabase-js@2';
import { getCorsHeaders, handleCorsOptions } from '../_shared/corsConfig.ts';
import { applyRateLimit, RateLimitConfigs, getClientIP } from '../_shared/rateLimit.ts';
import { verifyTurnstileToken } from '../_shared/turnstileVerification.ts';

Deno.serve(async (req: Request) => {
  const origin = req.headers.get('origin');
  const corsHeaders = getCorsHeaders(origin);

  if (req.method === 'OPTIONS') {
    return handleCorsOptions(req);
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
  const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
  const supabase = createClient(supabaseUrl, supabaseKey);

  const ipAddress = getClientIP(req);
  const userAgent = req.headers.get('user-agent') || 'unknown';

  try {
    const body = await req.json();
    const { email, password, phone, turnstileToken } = body;
    if ((!email && !phone) || !password) {
      return new Response(
        JSON.stringify({ error: 'Identifiants manquants' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // VÉRIFIER LE TOKEN TURNSTILE
    const turnstileResult = await verifyTurnstileToken(
      turnstileToken,
      ipAddress
    );

    if (!turnstileResult.success) {
      return new Response(
        JSON.stringify({
          error: 'Vérification de sécurité échouée',
          details: turnstileResult.error
        }),
        { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }
    const identifier = email || phone;
    // CHECK RATE LIMIT (5 tentatives par 15 minutes)
    const rateLimitResponse = await applyRateLimit(
      req,
      null,
      RateLimitConfigs.AUTH_LOGIN,
      corsHeaders
    );

    if (rateLimitResponse) {
      return rateLimitResponse;
    }
    // Tenter la connexion avec Supabase Auth
    let authResult;

    if (email) {
      authResult = await supabase.auth.signInWithPassword({
        email,
        password
      });
    } else if (phone) {
      authResult = await supabase.auth.signInWithPassword({
        phone,
        password
      });
    }

    if (authResult?.error) {
      }

    if (authResult?.error) {
      return new Response(
        JSON.stringify({ error: 'Identifiants incorrects' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Vérifier que le compte est actif
    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('id, company_id, first_name, last_name, email, phone')
      .eq('id', authResult.data.user.id)
      .maybeSingle();

    if (profileError) {
      }

    if (!profile) {
      return new Response(
        JSON.stringify({ error: 'Profil utilisateur non trouvé' }),
        { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Vérifier l'abonnement de l'entreprise
    const { data: subscription, error: subError } = await supabase
      .from('company_subscriptions')
      .select('status, plan_id, subscription_plans(name)')
      .eq('company_id', profile.company_id)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (subError) {
      }

    return new Response(
      JSON.stringify({
        success: true,
        session: authResult.data.session,
        user: {
          id: authResult.data.user.id,
          email: authResult.data.user.email,
          phone: authResult.data.user.phone,
          profile: profile
        },
        subscription: subscription
      }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    console.error('[ERROR] Login error:', error);
    console.error('[ERROR] Stack trace:', error.stack);
    return new Response(
      JSON.stringify({
        error: 'Erreur lors de la connexion',
        details: error.message
      }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
