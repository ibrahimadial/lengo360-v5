import { createClient } from 'npm:@supabase/supabase-js@2';
import { getCorsHeaders, handleCorsOptions } from '../_shared/corsConfig.ts';

/**
 * NOUVELLE FONCTION SIMPLIFIÉE - create-employee-user-account-simple
 * Version sans triggers - crée manuellement le profil
 * Version: 2025-02-25-SIMPLE-V2-FIXED
 */
Deno.serve(async (req: Request) => {
  const origin = req.headers.get('origin');
  const corsHeaders = getCorsHeaders(origin);

  if (req.method === 'OPTIONS') {
    return handleCorsOptions(req);
  }

  try {
    const body = await req.json();
    const { email, first_name, last_name, phone, company_id, department_id, role_id, is_active, employee_id } = body;

    // Validation
    if (!email || !first_name || !last_name || !company_id) {
      return new Response(
        JSON.stringify({ error: 'Champs requis manquants' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    // Vérifier si l'utilisateur existe déjà
    const { data: existingProfile } = await supabase
      .from('profiles')
      .select('id, email')
      .eq('email', email)
      .maybeSingle();

    if (existingProfile) {
      return new Response(
        JSON.stringify({ error: 'Un utilisateur avec cet email existe déjà' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Générer un mot de passe temporaire
    const randomPassword = Math.random().toString(36).slice(-12) + Math.random().toString(36).toUpperCase().slice(-4) + '!';
    // Créer l'utilisateur dans auth.users AVEC metadata pour que les triggers fonctionnent
    const { data: authData, error: authError } = await supabase.auth.admin.createUser({
      email,
      password: randomPassword,
      email_confirm: true,
      phone: phone || undefined,
      user_metadata: {
        first_name,
        last_name,
        phone: phone || null
      },
      app_metadata: {
        company_id,
        employee_id: employee_id || null
      }
    });

    if (authError || !authData.user) {
      console.error('❌ [SIMPLE-CREATE] Auth error:', authError);
      return new Response(
        JSON.stringify({
          error: 'Erreur création auth',
          details: authError?.message,
          code: authError?.code
        }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const authUserId = authData.user.id;
    // Attendre que les triggers auth finissent (création automatique du profil)
    await new Promise(resolve => setTimeout(resolve, 2000));

    // Vérifier si un profil a été créé automatiquement
    const { data: autoProfile } = await supabase
      .from('profiles')
      .select('id')
      .eq('id', authUserId)
      .maybeSingle();

    if (autoProfile) {
      // Mettre à jour le profil existant avec toutes les données
      const { error: updateError } = await supabase
        .from('profiles')
        .update({
          first_name,
          last_name,
          phone: phone || null,
          company_id,
          role_id: role_id || null,
          department_id: department_id || null,
          employee_id: employee_id || null,
          is_active: is_active !== undefined ? is_active : true,
          force_password_change: true,
          temp_password: randomPassword
        })
        .eq('id', authUserId);

      if (updateError) {
        console.error('❌ [SIMPLE-CREATE] Update error:', updateError);

        // Rollback: supprimer l'utilisateur auth
        await supabase.auth.admin.deleteUser(authUserId);

        return new Response(
          JSON.stringify({
            error: 'Erreur mise à jour profil',
            details: updateError.message
          }),
          { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      } else {
      // Créer le profil manuellement
      const { error: insertError } = await supabase
        .from('profiles')
        .insert({
          id: authUserId,
          email,
          first_name,
          last_name,
          phone: phone || null,
          company_id,
          role_id: role_id || null,
          department_id: department_id || null,
          employee_id: employee_id || null,
          role: 'user',
          is_active: is_active !== undefined ? is_active : true,
          force_password_change: true,
          temp_password: randomPassword
        });

      if (insertError) {
        console.error('❌ [SIMPLE-CREATE] Insert error:', insertError);

        // Rollback: supprimer l'utilisateur auth
        await supabase.auth.admin.deleteUser(authUserId);

        return new Response(
          JSON.stringify({
            error: 'Erreur création profil',
            details: insertError.message
          }),
          { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      }

    // IMPORTANT: Attendre que le profil soit bien commit dans la DB avant de lier l'employee
    await new Promise(resolve => setTimeout(resolve, 1000));

    // Vérifier que le profil existe bien dans profiles
    const { data: finalProfile, error: checkError } = await supabase
      .from('profiles')
      .select('id, email, company_id')
      .eq('id', authUserId)
      .maybeSingle();

    if (!finalProfile || checkError) {
      console.error('❌ [SIMPLE-CREATE] Profile verification failed:', checkError);

      // Rollback complet
      await supabase.auth.admin.deleteUser(authUserId);

      return new Response(
        JSON.stringify({
          error: 'Profil non créé',
          details: 'Le profil n\'a pas été créé correctement'
        }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // MAINTENANT on peut lier l'employee en toute sécurité
    // Le trigger sync_employee_to_workplace_department va s'exécuter
    // mais cette fois le profil existe déjà dans profiles
    if (employee_id) {
      const { error: linkError } = await supabase
        .from('employees')
        .update({ user_id: authUserId })
        .eq('id', employee_id);

      if (linkError) {
        console.error('⚠️ [SIMPLE-CREATE] Employee link error (non-critical):', linkError);
      } else {
        }
    }

    return new Response(
      JSON.stringify({
        success: true,
        user: { id: authUserId, email, first_name, last_name },
        temp_password: randomPassword,
        message: 'Compte créé avec succès'
      }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error: any) {
    console.error('💥 [SIMPLE-CREATE] Unexpected error:', error);
    return new Response(
      JSON.stringify({ error: 'Erreur serveur', message: error?.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
