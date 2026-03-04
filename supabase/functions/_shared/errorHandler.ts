/**
 * Gestionnaire d'erreurs centralisé pour toutes les Edge Functions
 * Garantit que toutes les erreurs renvoient un code 2xx avec un format cohérent
 */

import { getCorsHeaders } from './corsConfig.ts';

export interface ErrorResponse {
  success: false;
  error: string;
  code?: string;
  details?: any;
  timestamp: string;
}

export interface SuccessResponse<T = any> {
  success: true;
  data?: T;
  message?: string;
  timestamp: string;
}

/**
 * Crée une réponse d'erreur standardisée avec code 200
 * IMPORTANT: Toujours retourner 200 pour éviter "non-2xx status code"
 */
export function createErrorResponse(
  error: string | Error,
  code?: string,
  details?: any,
  origin?: string
): Response {
  const corsHeaders = getCorsHeaders(origin);

  const errorMessage = error instanceof Error ? error.message : error;

  const responseBody: ErrorResponse = {
    success: false,
    error: errorMessage,
    timestamp: new Date().toISOString()
  };

  if (code) {
    responseBody.code = code;
  }

  if (details) {
    responseBody.details = details;
  }

  console.error('❌ Error:', errorMessage, code ? `[${code}]` : '', details || '');

  return new Response(
    JSON.stringify(responseBody),
    {
      status: 200, // TOUJOURS 200 pour éviter les erreurs côté client
      headers: {
        ...corsHeaders,
        'Content-Type': 'application/json',
      },
    }
  );
}

/**
 * Crée une réponse de succès standardisée
 */
export function createSuccessResponse<T = any>(
  data?: T,
  message?: string,
  origin?: string
): Response {
  const corsHeaders = getCorsHeaders(origin);

  const responseBody: SuccessResponse<T> = {
    success: true,
    timestamp: new Date().toISOString()
  };

  if (data !== undefined) {
    responseBody.data = data;
  }

  if (message) {
    responseBody.message = message;
  }

  return new Response(
    JSON.stringify(responseBody),
    {
      status: 200,
      headers: {
        ...corsHeaders,
        'Content-Type': 'application/json',
      },
    }
  );
}

/**
 * Wrapper pour gérer les erreurs dans les Edge Functions
 */
export async function handleEdgeFunctionRequest(
  req: Request,
  handler: (req: Request) => Promise<Response>
): Promise<Response> {
  const origin = req.headers.get('origin');

  try {
    // Gérer OPTIONS
    if (req.method === 'OPTIONS') {
      const corsHeaders = getCorsHeaders(origin);
      return new Response(null, {
        status: 204,
        headers: corsHeaders
      });
    }

    // Exécuter le handler
    return await handler(req);
  } catch (error) {
    console.error('❌ Unhandled error in edge function:', error);
    return createErrorResponse(
      error instanceof Error ? error.message : 'Une erreur inattendue s\'est produite',
      'INTERNAL_ERROR',
      error instanceof Error ? error.stack : undefined,
      origin
    );
  }
}

/**
 * Codes d'erreur standardisés
 */
export const ErrorCodes = {
  // Authentification
  UNAUTHORIZED: 'UNAUTHORIZED',
  MISSING_AUTH: 'MISSING_AUTH',
  INVALID_TOKEN: 'INVALID_TOKEN',

  // Validation
  MISSING_FIELD: 'MISSING_FIELD',
  INVALID_INPUT: 'INVALID_INPUT',
  INVALID_EMAIL: 'INVALID_EMAIL',

  // Configuration
  MISSING_CONFIG: 'MISSING_CONFIG',
  INVALID_CONFIG: 'INVALID_CONFIG',

  // Base de données
  DATABASE_ERROR: 'DATABASE_ERROR',
  NOT_FOUND: 'NOT_FOUND',
  DUPLICATE: 'DUPLICATE',

  // Externe
  EXTERNAL_API_ERROR: 'EXTERNAL_API_ERROR',
  NETWORK_ERROR: 'NETWORK_ERROR',

  // Sécurité
  RATE_LIMIT: 'RATE_LIMIT',
  TURNSTILE_FAILED: 'TURNSTILE_FAILED',

  // Générique
  INTERNAL_ERROR: 'INTERNAL_ERROR',
  UNKNOWN_ERROR: 'UNKNOWN_ERROR'
} as const;

/**
 * Helper pour valider les champs requis
 */
export function validateRequiredFields(
  data: any,
  requiredFields: string[],
  origin?: string
): Response | null {
  for (const field of requiredFields) {
    if (!data[field]) {
      return createErrorResponse(
        `Champ requis manquant: ${field}`,
        ErrorCodes.MISSING_FIELD,
        { field },
        origin
      );
    }
  }
  return null;
}

/**
 * Helper pour valider un email
 */
export function validateEmail(email: string, origin?: string): Response | null {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    return createErrorResponse(
      'Format d\'email invalide',
      ErrorCodes.INVALID_EMAIL,
      { email },
      origin
    );
  }
  return null;
}
