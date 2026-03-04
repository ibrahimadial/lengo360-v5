import { createClient } from 'npm:@supabase/supabase-js@2';
import { getCorsHeaders, handleCorsOptions } from '../_shared/corsConfig.ts';

Deno.serve(async (req: Request) => {
  const origin = req.headers.get('origin');
  const corsHeaders = getCorsHeaders(origin);

  if (req.method === 'OPTIONS') {
    return handleCorsOptions(req);
  }

  try {
    const body = await req.json();

    const { email, first_name, last_name, phone, company_id, department_id, role_id, is_active, requesting_user_id, employee_id } = body;

    if (!email || !first_name || !last_name || !company_id || !requesting_user_id) {
      return new Response(
        JSON.stringify({
          error: 'Champs requis manquants',
          missing: { email: !email, first_name: !first_name, last_name: !last_name, company_id: !company_id, requesting_user_id: !requesting_user_id }
        }),
        {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const randomPassword = Math.random().toString(36).slice(-12) + Math.random().toString(36).toUpperCase().slice(-4);

    // Vérifier l'utilisateur existant
    const { data: existingProfile } = await supabase
      .from('profiles')
      .select('id, employee_id')
      .eq('email', email)
      .maybeSingle();

    if (existingProfile) {
      return new Response(
        JSON.stringify({ error: 'Un utilisateur avec cet email existe déjà' }),
        {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    // Créer l'utilisateur auth
    const { data: authData, error: authError } = await supabase.auth.admin.createUser({
      email,
      password: randomPassword,
      email_confirm: true,
      user_metadata: {
        first_name,
        last_name,
        phone: phone || '',
        company_id
      }
    });

    if (authError || !authData.user) {
      console.error('[CREATE-APP-USER-SIMPLE] Auth error:', authError);
      return new Response(
        JSON.stringify({ error: authError?.message || 'Erreur lors de la création du compte' }),
        {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    const authUserId = authData.user.id;
    // Créer le profil
    const profileData = {
      id: authUserId,
      first_name,
      last_name,
      email,
      phone: phone || null,
      company_id,
      role_id: role_id || null,
      is_active: is_active !== undefined ? is_active : true,
      employee_id: employee_id || null,
      role: 'user',
      force_password_change: true,
      temp_password: randomPassword
    };

    const { error: profileError } = await supabase
      .from('profiles')
      .insert(profileData);

    if (profileError) {
      console.error('[CREATE-APP-USER-SIMPLE] Profile error:', profileError);
      // Rollback: supprimer l'utilisateur auth
      await supabase.auth.admin.deleteUser(authUserId);

      return new Response(
        JSON.stringify({
          error: 'Erreur lors de la création du profil: ' + profileError.message,
          code: profileError.code,
          details: profileError.details,
          hint: profileError.hint
        }),
        {
          status: 500,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    return new Response(
      JSON.stringify({
        success: true,
        user: {
          id: authUserId,
          email,
          first_name,
          last_name,
          phone
        },
        temp_password: randomPassword,
        message: `Utilisateur créé avec succès. Mot de passe temporaire: ${randomPassword}`
      }),
      {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  } catch (error: any) {
    console.error('[CREATE-APP-USER-SIMPLE] Global error:', error);
    return new Response(
      JSON.stringify({
        error: 'Erreur serveur',
        message: error?.message,
        stack: error?.stack?.substring(0, 500)
      }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  }
});
