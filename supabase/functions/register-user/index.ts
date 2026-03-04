import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";
import { getCorsHeaders, handleCorsOptions } from '../_shared/corsConfig.ts';
import { verifyTurnstileToken } from '../_shared/turnstileVerification.ts';
import {
  createErrorResponse,
  createSuccessResponse,
  ErrorCodes,
  validateRequiredFields,
  validateEmail,
  handleEdgeFunctionRequest
} from '../_shared/errorHandler.ts';

Deno.serve(async (req: Request) => {
  return handleEdgeFunctionRequest(req, async (req: Request) => {
    const origin = req.headers.get('origin');

    try {
      const body = await req.json();
      const { email, password, phone, turnstileToken } = body;

      // Validation des champs requis
      const validationError = validateRequiredFields(
        body,
        ['email', 'password'],
        origin
      );
      if (validationError) return validationError;

      // Validation du format email
      const emailError = validateEmail(email, origin);
      if (emailError) return emailError;

    // VÉRIFIER LE TOKEN TURNSTILE (optionnel)
    if (turnstileToken) {
      const clientIP = req.headers.get('CF-Connecting-IP') ||
                       req.headers.get('X-Real-IP') ||
                       req.headers.get('X-Forwarded-For')?.split(',')[0] ||
                       'unknown';

      const turnstileResult = await verifyTurnstileToken(turnstileToken, clientIP);

      if (!turnstileResult.success) {
        return createErrorResponse(
          'Vérification de sécurité échouée',
          ErrorCodes.TURNSTILE_FAILED,
          turnstileResult.error,
          origin
        );
      }
      } else {
      }

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    // Vérifier si l'utilisateur existe déjà
    const { data: existingUser, error: checkAuthError } = await supabase.auth.admin.listUsers();

    if (existingUser && existingUser.users) {
      const userExists = existingUser.users.find(u => u.email?.toLowerCase() === email.toLowerCase());

        if (userExists) {
          console.error('[REGISTER] Email existe déjà dans auth.users:', userExists.id);
          return createErrorResponse(
            'Cet email est déjà utilisé. Veuillez vous connecter ou utiliser un autre email.',
            ErrorCodes.DUPLICATE,
            { user_id: userExists.id },
            origin
          );
        }
      }

    // Créer l'utilisateur avec confirmation automatique
    const { data: authData, error: authError } = await supabase.auth.admin.createUser({
      email,
      password,
      email_confirm: true, // Confirmer automatiquement l'email
      phone: phone || undefined,
      user_metadata: {
        phone: phone || ''
      }
    });

      if (authError) {
        console.error('[REGISTER] Erreur Auth:', authError);

        // Message plus clair pour l'utilisateur
        let userMessage = authError.message;
        if (authError.message.includes('already') || authError.message.includes('duplicate')) {
          userMessage = 'Cet email est déjà utilisé. Veuillez vous connecter ou utiliser un autre email.';
        } else if (authError.message.includes('invalid')) {
          userMessage = 'Email ou mot de passe invalide. Veuillez vérifier vos informations.';
        }

        return createErrorResponse(
          userMessage,
          ErrorCodes.DATABASE_ERROR,
          { original_error: authError.message },
          origin
        );
      }

      if (!authData.user) {
        return createErrorResponse(
          'Échec de la création de l\'utilisateur',
          ErrorCodes.INTERNAL_ERROR,
          undefined,
          origin
        );
      }

    // Créer le profil
    const { error: profileError } = await supabase
      .from('profiles')
      .insert({
        id: authData.user.id,
        phone: phone || null,
        role: 'user'
      });

      if (profileError) {
        // Ne pas supprimer l'utilisateur si le profil existe déjà
        if (!profileError.message.includes('duplicate key')) {
          await supabase.auth.admin.deleteUser(authData.user.id);
          return createErrorResponse(
            'Erreur lors de la création du profil: ' + profileError.message,
            ErrorCodes.DATABASE_ERROR,
            undefined,
            origin
          );
        }
      }

      return createSuccessResponse(
        {
          user: authData.user
        },
        'Utilisateur créé avec succès',
        origin
      );
    } catch (error: any) {
      return createErrorResponse(
        error.message || 'Erreur lors de l\'inscription',
        ErrorCodes.INTERNAL_ERROR,
        error.stack,
        origin
      );
    }
  });
});
