import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";
import {
  createErrorResponse,
  createSuccessResponse,
  ErrorCodes,
  handleEdgeFunctionRequest
} from '../_shared/errorHandler.ts';

interface OTPRequest {
  email: string;
  type: 'verification' | 'login' | 'reset';
}

Deno.serve(async (req: Request) => {
  return handleEdgeFunctionRequest(req, async (req: Request) => {
    const origin = req.headers.get('origin');

    try {
      const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
      const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
      const supabase = createClient(supabaseUrl, supabaseKey);

      const { email, type }: OTPRequest = await req.json();

      if (!email || !type) {
        return createErrorResponse(
          "Email et type sont requis",
          ErrorCodes.MISSING_FIELD,
          { email, type },
          origin
        );
      }

    // Créer l'OTP en utilisant le temps de la base de données (10 minutes de validité)
    const { data: otpData, error: otpError } = await supabase.rpc('create_otp_code', {
      p_email: email.toLowerCase(),
      p_verification_type: type,
      p_validity_minutes: 10
    });

    if (otpError) {
      console.error("Failed to create OTP - RPC error:", otpError);
      return createErrorResponse(
        `Erreur création OTP: ${otpError.message || 'Unknown error'}`,
        ErrorCodes.DATABASE_ERROR,
        otpError,
        origin
      );
    }

    if (!otpData || otpData.length === 0) {
      console.error("Failed to create OTP - No data returned");
      return createErrorResponse(
        "Aucun code OTP généré",
        ErrorCodes.DATABASE_ERROR,
        undefined,
        origin
      );
    }

    const otp = otpData[0].otp_code;
    const expiresAt = new Date(otpData[0].expires_at);
    const validitySeconds = 600; // 10 minutes

    // Get platform email settings
    const { data: settings } = await supabase
      .from("platform_settings")
      .select("*")
      .maybeSingle();

    if (!settings) {
      return createErrorResponse(
        "Configuration de la plateforme non trouvée",
        ErrorCodes.MISSING_CONFIG,
        undefined,
        origin
      );
    }

    // Vérifier la configuration email de la plateforme
    if (!settings.email_provider || !settings.sender_email) {
      return createErrorResponse(
        "Email de la plateforme non configuré. Veuillez configurer les paramètres email dans l'admin.",
        ErrorCodes.MISSING_CONFIG,
        undefined,
        origin
      );
    }

    // Get logo URL from platform settings
    const logoUrl = settings.footer_logo_url || settings.platform_logo_url || '';

    // Prepare email content based on type
    let subject = "";
    let htmlContent = "";
    let title = "";
    let message = "";
    let securityNote = "";

    switch (type) {
      case 'verification':
        subject = "Code de vérification Lengo360";
        title = "Vérification de votre email";
        message = "Veuillez utiliser le code ci-dessous pour vérifier votre adresse email et finaliser votre inscription.";
        securityNote = "Si vous n'avez pas demandé ce code, ignorez cet email.";
        break;

      case 'login':
        subject = "Code de connexion Lengo360";
        title = "Connexion sécurisée";
        message = "Votre code de connexion sécurisé est prêt. Utilisez-le pour accéder à votre compte.";
        securityNote = "⚠️ <strong>Important :</strong> Si vous n'êtes pas à l'origine de cette connexion, changez immédiatement votre mot de passe.";
        break;

      case 'reset':
        subject = "Réinitialisation de mot de passe Lengo360";
        title = "Réinitialisation de mot de passe";
        message = "Vous avez demandé la réinitialisation de votre mot de passe. Utilisez le code ci-dessous pour continuer.";
        securityNote = "⚠️ <strong>Important :</strong> Si vous n'avez pas demandé cette réinitialisation, ignorez cet email et sécurisez votre compte.";
        break;
    }

    htmlContent = `
      <!DOCTYPE html>
      <html lang="fr">
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>${subject}</title>
      </head>
      <body style="margin: 0; padding: 0; background-color: #f5f5f5; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Roboto', 'Helvetica Neue', Arial, sans-serif;">
        <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="background-color: #f5f5f5; padding: 40px 20px;">
          <tr>
            <td align="center">
              <!-- Container principal -->
              <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="max-width: 600px; background-color: #ffffff; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);">

                <!-- En-tête avec logo et couleur #2362B0 -->
                <tr>
                  <td style="background: linear-gradient(135deg, #2362B0 0%, #1a4d8a 100%); padding: 40px 30px; text-align: center;">
                    ${logoUrl ? `
                      <img src="${logoUrl}" alt="Lengo360" style="max-width: 180px; height: auto; margin-bottom: 20px; display: inline-block;">
                    ` : `
                      <div style="background-color: rgba(255, 255, 255, 0.2); width: 64px; height: 64px; border-radius: 50%; display: inline-flex; align-items: center; justify-content: center; margin-bottom: 20px;">
                        <span style="color: #ffffff; font-size: 32px; font-weight: bold;">L</span>
                      </div>
                    `}
                    <h1 style="color: #ffffff; font-size: 28px; font-weight: 700; margin: 0; letter-spacing: -0.5px;">${title}</h1>
                  </td>
                </tr>

                <!-- Corps du message -->
                <tr>
                  <td style="padding: 40px 30px;">
                    <p style="color: #333333; font-size: 16px; line-height: 1.6; margin: 0 0 24px 0;">
                      Bonjour,
                    </p>
                    <p style="color: #555555; font-size: 15px; line-height: 1.6; margin: 0 0 30px 0;">
                      ${message}
                    </p>

                    <!-- Code OTP -->
                    <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="margin: 30px 0;">
                      <tr>
                        <td style="background: linear-gradient(135deg, #f8f9fa 0%, #e9ecef 100%); border-radius: 12px; padding: 32px; text-align: center; border: 2px solid #2362B0;">
                          <p style="color: #2362B0; font-size: 13px; font-weight: 600; text-transform: uppercase; letter-spacing: 1px; margin: 0 0 12px 0;">
                            Votre code de vérification
                          </p>
                          <div style="background-color: #ffffff; border-radius: 8px; padding: 20px; margin: 0 auto; display: inline-block; box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);">
                            <h2 style="color: #2362B0; font-size: 42px; font-weight: 700; letter-spacing: 12px; margin: 0; font-family: 'Courier New', monospace;">
                              ${otp}
                            </h2>
                          </div>
                        </td>
                      </tr>
                    </table>

                    <!-- Informations temporelles -->
                    <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="margin: 24px 0;">
                      <tr>
                        <td style="background-color: #fff3cd; border-left: 4px solid #ffc107; padding: 16px 20px; border-radius: 8px;">
                          <p style="color: #856404; font-size: 14px; margin: 0; line-height: 1.5;">
                            <strong>⏱️ Expiration :</strong> Ce code est valide pendant <strong>10 minutes</strong>. Après ce délai, vous devrez en demander un nouveau.
                          </p>
                        </td>
                      </tr>
                    </table>

                    <!-- Note de sécurité -->
                    ${securityNote ? `
                      <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="margin: 24px 0;">
                        <tr>
                          <td style="background-color: #f8d7da; border-left: 4px solid #dc3545; padding: 16px 20px; border-radius: 8px;">
                            <p style="color: #721c24; font-size: 14px; margin: 0; line-height: 1.5;">
                              ${securityNote}
                            </p>
                          </td>
                        </tr>
                      </table>
                    ` : ''}

                  </td>
                </tr>

                <!-- Séparateur -->
                <tr>
                  <td style="padding: 0 30px;">
                    <div style="height: 1px; background: linear-gradient(to right, transparent, #e5e7eb 50%, transparent);"></div>
                  </td>
                </tr>

                <!-- Footer -->
                <tr>
                  <td style="padding: 30px; text-align: center; background-color: #f8f9fa;">
                    <p style="color: #6c757d; font-size: 13px; line-height: 1.6; margin: 0 0 12px 0;">
                      Ceci est un email automatique envoyé par <strong style="color: #2362B0;">Lengo360</strong>
                    </p>
                    <p style="color: #6c757d; font-size: 12px; line-height: 1.5; margin: 0;">
                      Merci de ne pas répondre à cet email. Pour toute question, contactez notre support.
                    </p>
                    <div style="margin-top: 20px; padding-top: 20px; border-top: 1px solid #dee2e6;">
                      <p style="color: #adb5bd; font-size: 11px; margin: 0;">
                        © ${new Date().getFullYear()} Lengo360. Tous droits réservés.
                      </p>
                    </div>
                  </td>
                </tr>

              </table>
            </td>
          </tr>
        </table>
      </body>
      </html>
    `;

    // Envoyer l'email selon le provider configuré
    let emailSent = false;
    let errorMessage = "";

    try {
      if (settings.email_provider === 'elastic_email' && settings.elastic_email_api_key) {
        // Envoyer avec Elastic Email
        const payload = {
          Recipients: {
            To: [email],
          },
          Content: {
            Body: [
              {
                ContentType: "HTML",
                Content: htmlContent,
                Charset: "utf-8",
              },
            ],
            From: settings.sender_email,
            FromName: settings.sender_name || "Lengo360",
            Subject: subject,
          },
        };

        // Note: En production Supabase, les certificats SSL sont correctement gérés
        // En environnement de développement local, on peut avoir des problèmes de certificat
        const response = await fetch('https://api.elasticemail.com/v4/emails/transactional', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-ElasticEmail-ApiKey': settings.elastic_email_api_key,
          },
          body: JSON.stringify(payload),
        });

        if (!response.ok) {
          const errorData = await response.json().catch(() => ({ error: 'Unknown error' }));
          errorMessage = `Elastic Email error: ${JSON.stringify(errorData)}`;
        } else {
          emailSent = true;
        }
      } else if (settings.email_provider === 'amazon_ses' && settings.aws_access_key_id) {
        // Envoyer avec Amazon SES - Implementation simplifiée
        errorMessage = "Amazon SES support coming soon. Please use Elastic Email or SMTP.";
      } else if (settings.email_provider === 'smtp' && settings.smtp_host) {
        // Envoyer avec SMTP
        const { SMTPClient } = await import("https://deno.land/x/denomailer@1.6.0/mod.ts");

        const client = new SMTPClient({
          connection: {
            hostname: settings.smtp_host,
            port: settings.smtp_port || 587,
            tls: settings.smtp_encryption === 'tls',
            auth: {
              username: settings.smtp_username,
              password: settings.smtp_password,
            },
          },
        });

        await client.send({
          from: `${settings.sender_name || "Lengo360"} <${settings.sender_email}>`,
          to: email,
          subject: subject,
          html: htmlContent,
        });

        await client.close();
        emailSent = true;
      } else {
        errorMessage = "No email provider configured in platform settings";
      }

      if (!emailSent) {
        // Supprimer l'OTP si l'email n'a pas pu être envoyé
        await supabase
          .from("email_verifications")
          .delete()
          .eq("email", email.toLowerCase())
          .eq("otp_code", otp);

        return createErrorResponse(
          errorMessage || "Échec de l'envoi de l'email",
          ErrorCodes.EXTERNAL_API_ERROR,
          undefined,
          origin
        );
      }

    } catch (emailError: any) {
      console.error("Email send error:", emailError);

      // Supprimer l'OTP si l'email n'a pas pu être envoyé
      await supabase
        .from("email_verifications")
        .delete()
        .eq("email", email.toLowerCase())
        .eq("otp_code", otp);

      return createErrorResponse(
        emailError.message || "Échec de l'envoi de l'email",
        ErrorCodes.EXTERNAL_API_ERROR,
        emailError.stack,
        origin
      );
    }

    return createSuccessResponse(
      {
        expiresIn: validitySeconds
      },
      "OTP envoyé avec succès",
      origin
    );

    } catch (error: any) {
      console.error("Error in send-otp-email:", error);
      return createErrorResponse(
        error.message || "Erreur interne du serveur",
        ErrorCodes.INTERNAL_ERROR,
        error.stack,
        origin
      );
    }
  });
});
