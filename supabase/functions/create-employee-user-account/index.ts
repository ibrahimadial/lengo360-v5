import { createClient } from 'npm:@supabase/supabase-js@2';
import { getCorsHeaders, handleCorsOptions } from '../_shared/corsConfig.ts';

/**
 * NOUVELLE FONCTION - create-employee-user-account
 * Crée un compte utilisateur pour un employé existant
 * Version: 2025-02-25-FINAL-V1
 */
Deno.serve(async (req: Request) => {
  const origin = req.headers.get('origin');
  const corsHeaders = getCorsHeaders(origin);

  if (req.method === 'OPTIONS') {
    return handleCorsOptions(req);
  }

  try {
    const body = await req.json();
    const { email, first_name, last_name, phone, company_id, department_id, role_id, is_active, requesting_user_id, employee_id } = body;

    // Validation des champs obligatoires
    if (!email || !first_name || !last_name || !company_id || !requesting_user_id) {
      console.error('❌ [CREATE-EMPLOYEE-USER] Missing required fields');
      return new Response(
        JSON.stringify({
          error: 'Champs requis manquants',
          missing: {
            email: !email,
            first_name: !first_name,
            last_name: !last_name,
            company_id: !company_id,
            requesting_user_id: !requesting_user_id
          }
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

    // Générer un mot de passe temporaire fort
    const randomPassword = Math.random().toString(36).slice(-12) + Math.random().toString(36).toUpperCase().slice(-4) + '!';

    // Vérifier si l'utilisateur existe déjà
    const { data: existingProfile } = await supabase
      .from('profiles')
      .select('id, employee_id, email')
      .eq('email', email)
      .maybeSingle();

    if (existingProfile) {
      console.error('❌ [CREATE-EMPLOYEE-USER] User already exists with email:', email);
      return new Response(
        JSON.stringify({
          error: 'Un utilisateur avec cet email existe déjà',
          existing_user_id: existingProfile.id,
          existing_email: existingProfile.email
        }),
        {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    // Vérifier si l'email existe dans auth.users (même supprimé)
    const { data: existingAuthUsers } = await supabase
      .from('user_profiles_with_email')
      .select('id, email')
      .eq('email', email)
      .limit(1);

    if (existingAuthUsers && existingAuthUsers.length > 0) {
      console.error('❌ [CREATE-EMPLOYEE-USER] Email already exists in auth.users:', existingAuthUsers[0].id);
      return new Response(
        JSON.stringify({
          error: 'Cet email existe déjà dans le système auth',
          existing_auth_user_id: existingAuthUsers[0].id,
          hint: 'Utilisez la fonction de réinitialisation de mot de passe ou supprimez l\'ancien compte.'
        }),
        {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    // Créer l'utilisateur dans auth.users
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
      console.error('❌ [CREATE-EMPLOYEE-USER] Auth creation failed - FULL ERROR:', JSON.stringify(authError, null, 2));
      console.error('❌ [CREATE-EMPLOYEE-USER] Error message:', authError?.message);
      console.error('❌ [CREATE-EMPLOYEE-USER] Error code:', authError?.code);
      console.error('❌ [CREATE-EMPLOYEE-USER] Error status:', authError?.status);
      console.error('❌ [CREATE-EMPLOYEE-USER] Error name:', authError?.name);

      return new Response(
        JSON.stringify({
          error: 'Erreur lors de la création du compte auth',
          auth_error: authError?.message,
          code: authError?.code,
          status: authError?.status,
          name: authError?.name,
          full_error: JSON.stringify(authError)
        }),
        {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    const authUserId = authData.user.id;
    // IMPORTANT: Ne pas créer le profil manuellement!
    // Les triggers "auto_create_employee_profile" et "create_profile_for_new_auth_user"
    // le créent automatiquement. On attend qu'ils finissent leur travail.
    // Attendre que le profil soit créé par les triggers (max 3 secondes)
    let profile = null;
    let attempts = 0;
    const maxAttempts = 6;

    while (!profile && attempts < maxAttempts) {
      await new Promise(resolve => setTimeout(resolve, 500)); // Attendre 500ms

      const { data: profileData } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', authUserId)
        .maybeSingle();

      if (profileData) {
        profile = profileData;
        break;
      }

      attempts++;
      }

    if (!profile) {
      console.error('❌ [CREATE-EMPLOYEE-USER] Profile was not auto-created by triggers!');

      // Rollback: supprimer l'utilisateur auth créé
      await supabase.auth.admin.deleteUser(authUserId);

      return new Response(
        JSON.stringify({
          error: 'Le profil n\'a pas été créé automatiquement par les triggers',
          hint: 'Vérifiez que les triggers auto_create_employee_profile et create_profile_for_new_auth_user sont actifs'
        }),
        {
          status: 500,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    // Maintenant, mettre à jour le profil avec les bonnes informations
    const profileUpdateData: any = {
      role_id: role_id || null,
      department_id: department_id || null,
      is_active: is_active !== undefined ? is_active : true,
      force_password_change: true,
      temp_password: randomPassword
    };

    // Si employee_id est fourni, l'ajouter
    if (employee_id) {
      profileUpdateData.employee_id = employee_id;
    }

    const { error: profileUpdateError } = await supabase
      .from('profiles')
      .update(profileUpdateData)
      .eq('id', authUserId);

    if (profileUpdateError) {
      console.error('❌ [CREATE-EMPLOYEE-USER] Profile update failed:', {
        message: profileUpdateError.message,
        code: profileUpdateError.code
      });

      // Ne pas rollback ici car le profil existe déjà
      // L'admin peut le corriger manuellement
    } else {
      }

    // Lier l'employee_id si fourni
    if (employee_id) {
      const { error: employeeUpdateError } = await supabase
        .from('employees')
        .update({ user_id: authUserId })
        .eq('id', employee_id);

      if (employeeUpdateError) {
        console.warn('⚠️ [CREATE-EMPLOYEE-USER] Failed to link employee:', employeeUpdateError.message);
      } else {
        }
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
        message: `Compte utilisateur créé avec succès. Mot de passe temporaire: ${randomPassword}`
      }),
      {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );

  } catch (error: any) {
    console.error('💥 [CREATE-EMPLOYEE-USER] Global error:', error);
    console.error('💥 [CREATE-EMPLOYEE-USER] Error message:', error?.message);
    console.error('💥 [CREATE-EMPLOYEE-USER] Error stack:', error?.stack);

    return new Response(
      JSON.stringify({
        error: 'Erreur serveur critique',
        message: error?.message || 'Unknown error',
        stack: error?.stack?.substring(0, 500)
      }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  }
});
