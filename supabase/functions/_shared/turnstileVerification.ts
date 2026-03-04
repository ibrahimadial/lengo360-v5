/**
 * Cloudflare Turnstile Verification Helper
 *
 * Vérifie la validité d'un token Turnstile côté serveur.
 * Protège contre les bots en validant que l'utilisateur a bien
 * passé le challenge Cloudflare.
 *
 * @see https://developers.cloudflare.com/turnstile/get-started/server-side-validation/
 */

import { createClient } from 'npm:@supabase/supabase-js@2';

export interface TurnstileVerificationResult {
  success: boolean;
  error?: string;
  challenge_ts?: string;
  hostname?: string;
  action?: string;
  cdata?: string;
}

/**
 * Vérifie un token Turnstile auprès de l'API Cloudflare
 *
 * @param token - Token Turnstile reçu du frontend
 * @param remoteIp - IP du client (optionnel mais recommandé)
 * @param secretKey - Clé secrète Turnstile (optionnel si utilise platform_settings)
 * @returns Résultat de la vérification
 */
export async function verifyTurnstileToken(
  token: string | null | undefined,
  remoteIp?: string,
  secretKey?: string
): Promise<TurnstileVerificationResult> {
  try {
    // Récupérer la configuration depuis platform_settings
    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

    let smartMode = false;
    let turnstileEnabled = true;

    if (supabaseUrl && supabaseKey) {
      const supabase = createClient(supabaseUrl, supabaseKey);

      const { data: settings } = await supabase
        .from('platform_settings')
        .select('turnstile_enabled, turnstile_smart_mode, turnstile_secret_key')
        .single();

      if (settings) {
        turnstileEnabled = settings.turnstile_enabled !== false;
        smartMode = settings.turnstile_smart_mode === true;

        // Si Turnstile est désactivé, on laisse passer
        if (!turnstileEnabled) {
          return { success: true };
        }

        // Si pas de secret key et pas fournie en paramètre
        if (!secretKey && !settings.turnstile_secret_key) {
          if (smartMode) {
            console.warn('[TURNSTILE] Smart Mode: Secret key manquante - accès autorisé avec warning');
            return {
              success: true,
              error: 'Smart Mode: Secret key non configurée'
            };
          } else {
            return {
              success: false,
              error: 'Clé secrète Turnstile non configurée dans platform_settings'
            };
          }
        }

        // Utiliser la secret key de la config si pas fournie
        if (!secretKey) {
          secretKey = settings.turnstile_secret_key;
        }
      }
    }

    // Si pas de token
    if (!token) {
      if (smartMode) {
        console.warn('[TURNSTILE] Smart Mode: Token manquant - accès autorisé avec warning');
        return {
          success: true,
          error: 'Smart Mode: Token manquant'
        };
      }
      return {
        success: false,
        error: 'Token Turnstile manquant'
      };
    }

    // Si pas de secret key à ce stade
    const turnstileSecretKey = secretKey;
    if (!turnstileSecretKey) {
      if (smartMode) {
        console.warn('[TURNSTILE] Smart Mode: Secret key manquante - accès autorisé avec warning');
        return {
          success: true,
          error: 'Smart Mode: Configuration manquante'
        };
      }
      return {
        success: false,
        error: 'Configuration Supabase manquante'
      };
    }

    // Appeler l'API Cloudflare pour vérifier le token
    const formData = new FormData();
    formData.append('secret', turnstileSecretKey);
    formData.append('response', token);

    if (remoteIp) {
      formData.append('remoteip', remoteIp);
    }

    const verifyResponse = await fetch(
      'https://challenges.cloudflare.com/turnstile/v0/siteverify',
      {
        method: 'POST',
        body: formData
      }
    );

    if (!verifyResponse.ok) {
      return {
        success: false,
        error: `Erreur API Cloudflare: ${verifyResponse.status}`
      };
    }

    const result = await verifyResponse.json();

    // Cloudflare retourne success: true si le token est valide
    if (result.success) {
      return {
        success: true,
        challenge_ts: result['challenge_ts'],
        hostname: result.hostname,
        action: result.action,
        cdata: result.cdata
      };
    } else {
      // Cloudflare retourne les codes d'erreur dans error-codes
      const errorCodes = result['error-codes'] || [];
      return {
        success: false,
        error: `Vérification Turnstile échouée: ${errorCodes.join(', ')}`
      };
    }
  } catch (error) {
    console.error('Erreur lors de la vérification Turnstile:', error);
    return {
      success: false,
      error: `Exception: ${error instanceof Error ? error.message : 'Erreur inconnue'}`
    };
  }
}

/**
 * Vérifie si Turnstile est activé pour une page donnée
 *
 * @param pagePath - Chemin de la page (ex: '/login', '/signup')
 * @returns true si Turnstile est requis pour cette page
 */
export async function isTurnstileRequiredForPage(
  pagePath: string
): Promise<boolean> {
  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

    if (!supabaseUrl || !supabaseKey) {
      // Par défaut, si pas de config, on protège
      return true;
    }

    const supabase = createClient(supabaseUrl, supabaseKey);

    const { data: settings } = await supabase
      .from('platform_settings')
      .select('turnstile_enabled, turnstile_protected_pages')
      .single();

    if (!settings?.turnstile_enabled) {
      return false;
    }

    const protectedPages = settings.turnstile_protected_pages || [
      '/login',
      '/signup',
      '/forgot-password',
      '/portal-login'
    ];

    return protectedPages.includes(pagePath);
  } catch (error) {
    console.error('Erreur lors de la vérification de la configuration Turnstile:', error);
    // Par défaut, on protège en cas d'erreur
    return true;
  }
}

/**
 * Middleware pour vérifier le token Turnstile dans une requête
 * À utiliser dans les Edge Functions qui nécessitent une protection
 *
 * @param req - Requête HTTP
 * @param pagePath - Chemin de la page concernée
 * @returns Objet { verified: boolean, error?: string, token?: string }
 */
export async function verifyTurnstileRequest(
  req: Request,
  pagePath: string
): Promise<{ verified: boolean; error?: string; token?: string }> {
  try {
    // Vérifier si Turnstile est requis pour cette page
    const isRequired = await isTurnstileRequiredForPage(pagePath);

    if (!isRequired) {
      return { verified: true };
    }

    // Récupérer le token depuis le body ou les headers
    let token: string | null = null;

    try {
      const body = await req.json();
      token = body.turnstileToken || body.cfToken || body.token;
    } catch {
      // Si le body n'est pas du JSON, essayer les headers
      token = req.headers.get('X-Turnstile-Token') || req.headers.get('CF-Turnstile-Token');
    }

    if (!token) {
      return {
        verified: false,
        error: 'Token Turnstile manquant. Veuillez compléter le challenge de sécurité.'
      };
    }

    // Récupérer l'IP du client
    const remoteIp = req.headers.get('CF-Connecting-IP') ||
                     req.headers.get('X-Real-IP') ||
                     req.headers.get('X-Forwarded-For')?.split(',')[0];

    // Vérifier le token
    const result = await verifyTurnstileToken(token, remoteIp);

    if (!result.success) {
      return {
        verified: false,
        error: result.error || 'Vérification Turnstile échouée',
        token
      };
    }

    return {
      verified: true,
      token
    };
  } catch (error) {
    console.error('Erreur dans verifyTurnstileRequest:', error);
    return {
      verified: false,
      error: 'Erreur lors de la vérification de sécurité'
    };
  }
}

/**
 * Codes d'erreur Cloudflare Turnstile
 * @see https://developers.cloudflare.com/turnstile/get-started/server-side-validation/#error-codes
 */
export const TURNSTILE_ERROR_CODES = {
  'missing-input-secret': 'La clé secrète est manquante',
  'invalid-input-secret': 'La clé secrète est invalide',
  'missing-input-response': 'Le token est manquant',
  'invalid-input-response': 'Le token est invalide ou a expiré',
  'bad-request': 'La requête est mal formée',
  'timeout-or-duplicate': 'Le token a expiré ou a déjà été utilisé',
  'internal-error': 'Erreur interne de Cloudflare'
} as const;
