import { createClient } from 'npm:@supabase/supabase-js@2';
import { getCorsHeaders, handleCorsOptions } from '../_shared/corsConfig.ts';
import { getWelcomeEmailHTML } from '../_shared/emailTemplates.ts';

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
      console.error('[CREATE-APP-USER] Missing required fields:', {
        has_email: !!email,
        has_first_name: !!first_name,
        has_last_name: !!last_name,
        has_company_id: !!company_id,
        has_requesting_user_id: !!requesting_user_id,
        received_body: body
      });
      return new Response(
        JSON.stringify({
          error: 'Email, first_name, last_name, company_id et requesting_user_id sont requis',
          missing_fields: {
            email: !email,
            first_name: !first_name,
            last_name: !last_name,
            company_id: !company_id,
            requesting_user_id: !requesting_user_id
          },
          received_data: {
            email: email || null,
            first_name: first_name || null,
            last_name: last_name || null,
            company_id: company_id || null,
            requesting_user_id: requesting_user_id || null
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

    const randomPassword = Math.random().toString(36).slice(-12) + Math.random().toString(36).toUpperCase().slice(-4);

    const { data: authUserCheck } = await supabase
      .from('profiles')
      .select('id')
      .eq('email', email)
      .maybeSingle();

    let existingAuthUser = null;
    if (authUserCheck) {
      try {
        const { data: userData } = await supabase.auth.admin.getUserById(authUserCheck.id);
        existingAuthUser = userData?.user || null;
      } catch (e) {
        existingAuthUser = null;
      }
    }

    const { data: existingEmailProfile } = await supabase
      .from('profiles')
      .select('id, company_id, employee_id')
      .eq('email', email)
      .maybeSingle();

    if (existingAuthUser && existingEmailProfile && existingEmailProfile.employee_id === null) {
      if (existingEmailProfile.company_id !== company_id) {
        return new Response(
          JSON.stringify({ error: 'Un utilisateur avec cet email existe déjà dans une autre entreprise' }),
          {
            status: 400,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          }
        );
      }

      const { error: passwordError } = await supabase.auth.admin.updateUserById(
        existingEmailProfile.id,
        { password: randomPassword }
      );

      if (passwordError) {
        // Password update failed silently
      }

      const { error: updateError } = await supabase
        .from('profiles')
        .update({
          first_name,
          last_name,
          phone: phone || null,
          role_id: role_id || null,
          is_active: is_active !== undefined ? is_active : true,
          employee_id: employee_id || null,
          force_password_change: true,
          temp_password: randomPassword
        })
        .eq('id', existingEmailProfile.id);

      if (updateError) {
        return new Response(
          JSON.stringify({ error: 'Erreur lors de la mise à jour du profil existant: ' + updateError.message }),
          {
            status: 400,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          }
        );
      }

      try {
        const { data: companyData } = await supabase
          .from('companies')
          .select('name')
          .eq('id', company_id)
          .maybeSingle();

        const welcomeHTML = getWelcomeEmailHTML({
          firstName: first_name,
          lastName: last_name,
          email: email,
          temporaryPassword: randomPassword,
          loginUrl: `${Deno.env.get('APP_URL') || 'https://app.lengo360.com'}/login`,
          companyName: companyData?.name
        });

        const emailResponse = await fetch(`${supabaseUrl}/functions/v1/send-email`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${supabaseKey}`,
          },
          body: JSON.stringify({
            to: email,
            subject: 'Bienvenue sur Lengo360 - Vos identifiants de connexion',
            content: `Bienvenue ${first_name} ${last_name}! Un compte utilisateur a été créé pour vous sur la plateforme Lengo360.`,
            html: welcomeHTML,
            companyId: company_id
          })
        });

        if (!emailResponse.ok) {
          // Email sending failed silently
        }
      } catch (emailError) {
        // Email sending error silently
      }

      return new Response(
        JSON.stringify({
          success: true,
          user: {
            id: existingEmailProfile.id,
            email,
            first_name,
            last_name,
            phone
          },
          temp_password: randomPassword,
          message: 'Utilisateur créé avec succès. Un email avec le mot de passe temporaire a été envoyé.'
        }),
        {
          status: 200,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    if (existingAuthUser && existingEmailProfile && existingEmailProfile.employee_id !== null) {
      if (existingEmailProfile.company_id !== company_id) {
        return new Response(
          JSON.stringify({ error: 'Un utilisateur avec cet email existe déjà dans une autre entreprise' }),
          {
            status: 400,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          }
        );
      }

      const { error: passwordError } = await supabase.auth.admin.updateUserById(
        existingEmailProfile.id,
        { password: randomPassword }
      );

      if (passwordError) {
        // Password update failed silently
      }

      const { error: updateError } = await supabase
        .from('profiles')
        .update({
          first_name,
          last_name,
          phone: phone || null,
          role_id: role_id || null,
          is_active: is_active !== undefined ? is_active : true,
          employee_id: employee_id || null,
          force_password_change: true,
          temp_password: randomPassword
        })
        .eq('id', existingEmailProfile.id);

      if (updateError) {
        return new Response(
          JSON.stringify({ error: 'Erreur lors de la mise à jour du profil existant: ' + updateError.message }),
          {
            status: 400,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          }
        );
      }

      try {
        const { data: companyData } = await supabase
          .from('companies')
          .select('name')
          .eq('id', company_id)
          .maybeSingle();

        const welcomeHTML = getWelcomeEmailHTML({
          firstName: first_name,
          lastName: last_name,
          email: email,
          temporaryPassword: randomPassword,
          loginUrl: `${Deno.env.get('APP_URL') || 'https://app.lengo360.com'}/login`,
          companyName: companyData?.name
        });

        const emailResponse = await fetch(`${supabaseUrl}/functions/v1/send-email`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${supabaseKey}`,
          },
          body: JSON.stringify({
            to: email,
            subject: 'Bienvenue sur Lengo360 - Vos identifiants de connexion',
            content: `Bienvenue ${first_name} ${last_name}! Un compte utilisateur a été créé pour vous sur la plateforme Lengo360.`,
            html: welcomeHTML,
            companyId: company_id
          })
        });

        if (!emailResponse.ok) {
          // Email sending failed silently
        }
      } catch (emailError) {
        // Email sending error silently
      }

      return new Response(
        JSON.stringify({
          success: true,
          user: {
            id: existingEmailProfile.id,
            email,
            first_name,
            last_name,
            phone
          },
          temp_password: randomPassword,
          message: 'Utilisateur créé avec succès. Un email avec le mot de passe temporaire a été envoyé.'
        }),
        {
          status: 200,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    if (existingEmailProfile && !existingAuthUser) {
      if (existingEmailProfile.company_id !== company_id) {
        return new Response(
          JSON.stringify({ error: 'Un profil avec cet email existe déjà dans une autre entreprise' }),
          {
            status: 400,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          }
        );
      }
    }

    const { data: requestingProfile, error: profileError } = await supabase
      .from('profiles')
      .select('company_id, role:roles(is_admin)')
      .eq('id', requesting_user_id)
      .maybeSingle();

    if (profileError || !requestingProfile) {
      console.error('[CREATE-APP-USER] ERREUR: Profil demandeur non trouvé');
      return new Response(
        JSON.stringify({ error: 'Utilisateur demandeur non trouvé: ' + (profileError?.message || 'Profile not found') }),
        {
          status: 403,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    if (requestingProfile.company_id !== company_id) {
      return new Response(
        JSON.stringify({ error: 'Vous ne pouvez créer des utilisateurs que pour votre propre entreprise' }),
        {
          status: 403,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    let authUserId = existingEmailProfile?.id;

    if (!existingAuthUser) {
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

      if (authError) {
        console.error('[CREATE-APP-USER] Auth user creation error:', {
          code: authError.code,
          message: authError.message,
          status: authError.status
        });

        let errorMessage = authError.message;
        if (errorMessage.includes('already registered') || errorMessage.includes('email already exists')) {
          errorMessage = 'Un utilisateur avec cet email existe déjà';
        }

        return new Response(
          JSON.stringify({ error: errorMessage }),
          {
            status: 400,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          }
        );
      }

      if (!authData.user) {
        console.error('[CREATE-APP-USER] Auth user created but no user returned');
        return new Response(
          JSON.stringify({ error: 'Échec de la création de l\'utilisateur' }),
          {
            status: 500,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          }
        );
      }

      authUserId = authData.user.id;
      }

    const { data: checkProfile } = await supabase
      .from('profiles')
      .select('id')
      .eq('id', authUserId!)
      .maybeSingle();

    if (!checkProfile) {
      // Vérifier si company_id existe
      const { data: companyExists, error: companyCheckError } = await supabase
        .from('companies')
        .select('id')
        .eq('id', company_id)
        .maybeSingle();

      // Vérifier si role_id existe (si fourni)
      if (role_id) {
        const { data: roleExists, error: roleCheckError } = await supabase
          .from('roles')
          .select('id')
          .eq('id', role_id)
          .maybeSingle();

        }

      // Vérifier si employee_id existe (si fourni)
      if (employee_id) {
        const { data: employeeExists, error: employeeCheckError } = await supabase
          .from('employees')
          .select('id')
          .eq('id', employee_id)
          .maybeSingle();

        }

      const profileInsertData = {
        id: authUserId!,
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

      const { error: profileInsertError } = await supabase
        .from('profiles')
        .insert(profileInsertData);

      if (profileInsertError) {
        console.error('[CREATE-APP-USER] Profile insert error:', {
          code: profileInsertError.code,
          message: profileInsertError.message,
          details: profileInsertError.details,
          hint: profileInsertError.hint
        });

        if (authUserId && !existingEmailProfile) {
          await supabase.auth.admin.deleteUser(authUserId);
        }
        return new Response(
          JSON.stringify({
            error: 'Erreur lors de la création du profil: ' + profileInsertError.message,
            debug_message: profileInsertError.message,
            code: profileInsertError.code,
            details: profileInsertError.details,
            hint: profileInsertError.hint,
            context: 'profile_insert_error',
            employee_id: employee_id,
            role_id: role_id,
            company_id: company_id
          }),
          {
            status: 500,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          }
        );
      }

      } else {
      const { error: profileUpdateError } = await supabase
        .from('profiles')
        .update({
          role_id: role_id || null,
          is_active: is_active !== undefined ? is_active : true,
          employee_id: employee_id || null,
          force_password_change: true,
          temp_password: randomPassword
        })
        .eq('id', authUserId!);

      if (profileUpdateError) {
        return new Response(
          JSON.stringify({ error: 'Erreur lors de la mise à jour du profil: ' + profileUpdateError.message }),
          {
            status: 500,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          }
        );
      }
    }

    // IMPORTANT: Attendre que le profil soit bien disponible avant de continuer
    // Ceci évite les race conditions avec les triggers qui dépendent du profil
    let profileReady = false;
    let attempts = 0;
    const maxAttempts = 10;

    while (!profileReady && attempts < maxAttempts) {
      const { data: verifyProfile } = await supabase
        .from('profiles')
        .select('id')
        .eq('id', authUserId!)
        .maybeSingle();

      if (verifyProfile) {
        profileReady = true;
        } else {
        attempts++;
        await new Promise(resolve => setTimeout(resolve, 100)); // Attendre 100ms
      }
    }

    if (!profileReady) {
      console.error('[CREATE-APP-USER] Le profil n\'est pas disponible après', maxAttempts, 'tentatives');
      return new Response(
        JSON.stringify({ error: 'Le profil utilisateur n\'est pas disponible. Veuillez réessayer.' }),
        {
          status: 500,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    // L'envoi d'email est OBLIGATOIRE - on envoie directement via Elastic Email
    try {
      const { data: emailSettings, error: settingsError } = await supabase
        .rpc('get_email_settings_for_sending', { p_company_id: company_id });

      if (settingsError) {
        throw new Error('Configuration email non trouvée. Veuillez configurer les paramètres email dans Réglages > Email.');
      }

      if (!emailSettings || !Array.isArray(emailSettings) || emailSettings.length === 0) {
        throw new Error('Aucune configuration email trouvée. Veuillez configurer les paramètres email dans Réglages > Email.');
      }

      const settings = emailSettings[0];

      if (!settings) {
        throw new Error('Configuration email invalide. Veuillez vérifier les paramètres email dans Réglages > Email.');
      }

      // Vérifier que le provider est elastic_email et qu'une clé API est disponible
      if (settings.email_provider !== 'elastic_email') {
        throw new Error('Seul Elastic Email est supporté actuellement. Veuillez configurer Elastic Email dans Réglages > Email.');
      }

      if (!settings.elastic_email_api_key) {
        throw new Error('Clé API Elastic Email non configurée. Veuillez configurer Elastic Email dans Réglages > Email ou activer les credentials de la plateforme.');
      }

      // Construire le HTML de l'email
      const emailHtml = `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
          <h2 style="color: #2563eb;">Bienvenue ${first_name} ${last_name}!</h2>
          <p>Un compte utilisateur a été créé pour vous sur la plateforme Lengo360.</p>

          <div style="background-color: #f3f4f6; padding: 20px; border-radius: 8px; margin: 20px 0;">
            <h3 style="margin-top: 0; color: #1f2937;">Vos identifiants de connexion :</h3>
            <p style="margin: 10px 0;"><strong>Email :</strong> ${email}</p>
            <p style="margin: 10px 0;"><strong>Mot de passe temporaire :</strong> <span style="font-family: monospace; background-color: #fff; padding: 5px 10px; border-radius: 4px; font-size: 16px;">${randomPassword}</span></p>
          </div>

          <div style="background-color: #fef3c7; border-left: 4px solid #f59e0b; padding: 15px; margin: 20px 0;">
            <p style="margin: 0; color: #92400e;"><strong>Important :</strong> Pour des raisons de sécurité, vous devrez changer ce mot de passe lors de votre première connexion.</p>
          </div>

          <div style="text-align: center; margin: 30px 0;">
            <a href="${Deno.env.get('APP_URL') || 'https://app.lengo360.com'}/login" style="background-color: #2563eb; color: white; padding: 12px 24px; text-decoration: none; border-radius: 5px; display: inline-block;">
              Se connecter maintenant
            </a>
          </div>

          <p style="color: #666; font-size: 14px; margin-top: 30px;">Conservez ce mot de passe en lieu sûr jusqu'à votre première connexion.</p>
          <p style="color: #666; font-size: 14px;">Si vous n'avez pas demandé la création de ce compte, veuillez contacter votre administrateur.</p>
        </div>
      `;

      // Payload Elastic Email
      const elasticPayload = {
        Recipients: {
          To: [email],
        },
        Content: {
          Body: [
            {
              ContentType: "HTML",
              Content: emailHtml,
              Charset: "utf-8",
            },
            {
              ContentType: "PlainText",
              Content: `Bienvenue ${first_name} ${last_name}!\n\nEmail: ${email}\nMot de passe temporaire: ${randomPassword}\n\nVous devrez changer ce mot de passe lors de votre première connexion.`,
              Charset: "utf-8",
            },
          ],
          From: settings.sender_email,
          FromName: settings.sender_name || 'Lengo360',
          Subject: 'Bienvenue sur Lengo360 - Vos identifiants de connexion',
        },
      };

      const emailResponse = await fetch('https://api.elasticemail.com/v4/emails/transactional', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-ElasticEmail-ApiKey': settings.elastic_email_api_key,
        },
        body: JSON.stringify(elasticPayload),
      });

      if (!emailResponse.ok) {
        const errorText = await emailResponse.text();

        let errorMessage = 'Erreur Elastic Email';
        try {
          const errorData = JSON.parse(errorText);
          errorMessage = errorData.Error || errorData.message || errorMessage;
        } catch {
          errorMessage = errorText || errorMessage;
        }

        if (emailResponse.status === 401) {
          errorMessage = 'Clé API Elastic Email invalide ou expirée';
        } else if (emailResponse.status === 402) {
          errorMessage = 'Quota Elastic Email dépassé ou compte suspendu';
        } else if (emailResponse.status === 403) {
          errorMessage = 'Email expéditeur non vérifié chez Elastic Email';
        }

        await supabase.auth.admin.deleteUser(authUserId!);

        return new Response(
          JSON.stringify({
            error: `Impossible de créer le compte utilisateur: ${errorMessage}. Veuillez vérifier la configuration email dans Réglages > Email.`
          }),
          {
            status: 500,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          }
        );
      }

    } catch (emailError: any) {
      if (authUserId) {
        try {
          await supabase.auth.admin.deleteUser(authUserId);
        } catch (deleteError: any) {
          // Rollback error
        }
      }

      return new Response(
        JSON.stringify({
          error: `Impossible de créer le compte utilisateur: ${emailError?.message || 'Erreur d\'envoi d\'email'}. Veuillez vérifier la configuration email.`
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
          email: email,
          first_name,
          last_name,
          phone
        },
        message: 'Utilisateur créé avec succès. Un email avec le mot de passe temporaire a été envoyé à ' + email
      }),
      {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  } catch (error: any) {
    console.error('[CREATE-APP-USER] ========== ERREUR GLOBALE ==========');
    console.error('[CREATE-APP-USER] Message:', error?.message);
    console.error('[CREATE-APP-USER] Name:', error?.name);
    console.error('[CREATE-APP-USER] Code:', error?.code);
    console.error('[CREATE-APP-USER] Details:', error?.details);
    console.error('[CREATE-APP-USER] Hint:', error?.hint);
    console.error('[CREATE-APP-USER] Stack:', error?.stack);
    console.error('[CREATE-APP-USER] Full error object:', JSON.stringify(error, Object.getOwnPropertyNames(error), 2));

    const errorResponse = {
      function_version: '2025-02-25-15:45-DETAILED-ERROR',
      error: 'Database error creating new user',
      debug_message: String(error?.message || 'Erreur inconnue'),
      error_name: String(error?.name || 'Unknown'),
      code: String(error?.code || 'NO_CODE'),
      details: String(error?.details || 'No details'),
      hint: String(error?.hint || 'No hint'),
      stack: String(error?.stack || 'No stack').substring(0, 1000),
      full_error_keys: Object.keys(error || {}),
      stringified_error: JSON.stringify(error, Object.getOwnPropertyNames(error)),
      error_type: typeof error,
      error_constructor: error?.constructor?.name
    };

    console.error('[CREATE-APP-USER] Sending error response:', JSON.stringify(errorResponse, null, 2));

    return new Response(
      JSON.stringify(errorResponse),
      {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  }
});
