# Guide des Bonnes Pratiques - Edge Functions

## Problème Résolu

Ce guide documente la correction du problème récurrent **"Edge Function returned a non-2xx status code"**.

### Cause du Problème

Les Edge Functions renvoyaient des codes HTTP 400, 403, 500, etc. pour les erreurs, ce qui causait:
- Des erreurs côté client difficiles à gérer
- Des messages d'erreur peu clairs pour l'utilisateur
- Des problèmes de CORS dans certains cas
- Une expérience utilisateur dégradée

### Solution Implémentée

**TOUJOURS renvoyer un code HTTP 200** avec un objet JSON structuré indiquant le succès ou l'échec.

---

## Architecture de Gestion des Erreurs

### 1. Système Centralisé (`_shared/errorHandler.ts`)

Toutes les Edge Functions DOIVENT utiliser le système de gestion d'erreurs centralisé.

#### Imports Requis

```typescript
import {
  createErrorResponse,
  createSuccessResponse,
  ErrorCodes,
  validateRequiredFields,
  validateEmail,
  handleEdgeFunctionRequest
} from '../_shared/errorHandler.ts';
```

### 2. Structure Standard d'une Edge Function

```typescript
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";
import {
  createErrorResponse,
  createSuccessResponse,
  ErrorCodes,
  handleEdgeFunctionRequest
} from '../_shared/errorHandler.ts';

Deno.serve(async (req: Request) => {
  // Wrapper qui gère automatiquement les erreurs non attrapées et OPTIONS
  return handleEdgeFunctionRequest(req, async (req: Request) => {
    const origin = req.headers.get('origin');

    try {
      // Votre logique ici
      const body = await req.json();

      // Validation avec helpers
      const validationError = validateRequiredFields(
        body,
        ['field1', 'field2'],
        origin
      );
      if (validationError) return validationError;

      // Logique métier
      const result = await processRequest(body);

      // Retour succès
      return createSuccessResponse(
        result,
        'Opération réussie',
        origin
      );
    } catch (error: any) {
      // Retour erreur
      return createErrorResponse(
        error.message,
        ErrorCodes.INTERNAL_ERROR,
        error.stack,
        origin
      );
    }
  });
});
```

---

## Fonctions Utilitaires

### `createErrorResponse()`

**Renvoie TOUJOURS un code 200** avec un objet d'erreur.

```typescript
return createErrorResponse(
  'Message d\'erreur utilisateur',
  ErrorCodes.MISSING_FIELD,
  { additionalInfo: 'optionnel' },
  origin
);
```

**Format de réponse:**
```json
{
  "success": false,
  "error": "Message d'erreur utilisateur",
  "code": "MISSING_FIELD",
  "details": { "additionalInfo": "optionnel" },
  "timestamp": "2026-02-23T12:34:56.789Z"
}
```

### `createSuccessResponse()`

```typescript
return createSuccessResponse(
  { userId: '123', name: 'John' },
  'Utilisateur créé avec succès',
  origin
);
```

**Format de réponse:**
```json
{
  "success": true,
  "data": { "userId": "123", "name": "John" },
  "message": "Utilisateur créé avec succès",
  "timestamp": "2026-02-23T12:34:56.789Z"
}
```

### `validateRequiredFields()`

Valide que les champs requis sont présents.

```typescript
const validationError = validateRequiredFields(
  requestBody,
  ['email', 'password', 'companyId'],
  origin
);
if (validationError) return validationError;
```

### `validateEmail()`

Valide le format d'un email.

```typescript
const emailError = validateEmail(email, origin);
if (emailError) return emailError;
```

---

## Codes d'Erreur Standardisés

Utilisez les codes d'erreur de `ErrorCodes` pour une gestion cohérente:

```typescript
ErrorCodes.UNAUTHORIZED         // Non autorisé
ErrorCodes.MISSING_AUTH         // Header Authorization manquant
ErrorCodes.INVALID_TOKEN        // Token invalide

ErrorCodes.MISSING_FIELD        // Champ requis manquant
ErrorCodes.INVALID_INPUT        // Données invalides
ErrorCodes.INVALID_EMAIL        // Format email invalide

ErrorCodes.MISSING_CONFIG       // Configuration manquante
ErrorCodes.INVALID_CONFIG       // Configuration invalide

ErrorCodes.DATABASE_ERROR       // Erreur base de données
ErrorCodes.NOT_FOUND            // Ressource non trouvée
ErrorCodes.DUPLICATE            // Doublon

ErrorCodes.EXTERNAL_API_ERROR   // Erreur API externe
ErrorCodes.NETWORK_ERROR        // Erreur réseau

ErrorCodes.RATE_LIMIT           // Limite de taux dépassée
ErrorCodes.TURNSTILE_FAILED     // Vérification Turnstile échouée

ErrorCodes.INTERNAL_ERROR       // Erreur interne
ErrorCodes.UNKNOWN_ERROR        // Erreur inconnue
```

---

## Gestion des Cas Spécifiques

### Authentification

```typescript
const authHeader = req.headers.get("Authorization");
if (!authHeader) {
  return createErrorResponse(
    "Authorization header manquant",
    ErrorCodes.MISSING_AUTH,
    undefined,
    origin
  );
}

const { data: { user }, error: authError } = await supabase.auth.getUser(token);
if (authError || !user) {
  return createErrorResponse(
    "Non autorisé",
    ErrorCodes.UNAUTHORIZED,
    undefined,
    origin
  );
}
```

### Erreurs de Base de Données

```typescript
const { data, error } = await supabase
  .from('table')
  .select('*');

if (error) {
  return createErrorResponse(
    `Erreur base de données: ${error.message}`,
    ErrorCodes.DATABASE_ERROR,
    undefined,
    origin
  );
}

if (!data) {
  return createErrorResponse(
    "Ressource non trouvée",
    ErrorCodes.NOT_FOUND,
    undefined,
    origin
  );
}
```

### API Externes

```typescript
try {
  const response = await fetch('https://api.externe.com/endpoint');

  if (!response.ok) {
    return createErrorResponse(
      `Erreur API externe: ${response.status}`,
      ErrorCodes.EXTERNAL_API_ERROR,
      await response.text(),
      origin
    );
  }

  const data = await response.json();
  return createSuccessResponse(data, 'Succès', origin);
} catch (error: any) {
  return createErrorResponse(
    `Erreur réseau: ${error.message}`,
    ErrorCodes.NETWORK_ERROR,
    error.stack,
    origin
  );
}
```

---

## Gestion Côté Client

### TypeScript/React

```typescript
interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
  code?: string;
  details?: any;
  timestamp: string;
}

async function callEdgeFunction<T>(
  functionName: string,
  payload: any
): Promise<T> {
  const response = await supabase.functions.invoke<ApiResponse<T>>(
    functionName,
    { body: payload }
  );

  // La réponse est TOUJOURS 200, vérifier success
  if (response.data?.success) {
    return response.data.data as T;
  } else {
    throw new Error(response.data?.error || 'Erreur inconnue');
  }
}

// Utilisation
try {
  const result = await callEdgeFunction('send-email', {
    companyId: '123',
    to: 'user@example.com',
    subject: 'Test',
    content: 'Hello'
  });
  console.log('Email envoyé:', result);
} catch (error) {
  console.error('Erreur:', error.message);
  toast.error(error.message);
}
```

---

## Checklist de Migration

Pour migrer une Edge Function existante:

- [ ] Importer les fonctions du `errorHandler.ts`
- [ ] Wrapper le handler avec `handleEdgeFunctionRequest()`
- [ ] Remplacer tous les `throw new Error()` par `createErrorResponse()`
- [ ] Remplacer tous les `return new Response()` de succès par `createSuccessResponse()`
- [ ] Utiliser `validateRequiredFields()` pour la validation
- [ ] Utiliser `validateEmail()` pour les emails
- [ ] Utiliser les codes `ErrorCodes` appropriés
- [ ] Tester avec des cas d'erreur
- [ ] Déployer avec `mcp__supabase__deploy_edge_function`

---

## Fonctions Déjà Migrées

- ✅ `send-email` - Envoi d'emails
- ✅ `register-user` - Inscription utilisateur

---

## Avantages

1. **Expérience Utilisateur**: Messages d'erreur clairs et cohérents
2. **Gestion Client Simplifiée**: Toujours un code 200, pas besoin de gérer les codes HTTP
3. **Debugging Facilité**: Logs structurés et codes d'erreur standardisés
4. **CORS Simplifié**: Moins de problèmes avec les erreurs
5. **Maintenance**: Code centralisé et réutilisable
6. **Type Safety**: Types TypeScript pour toutes les réponses

---

## Tests Recommandés

Pour chaque Edge Function, tester:

1. ✅ Cas de succès
2. ✅ Champs manquants
3. ✅ Format invalide (email, etc.)
4. ✅ Authentification manquante
5. ✅ Token invalide
6. ✅ Ressource non trouvée
7. ✅ Erreur base de données
8. ✅ Erreur API externe
9. ✅ Erreur réseau

**Tous les tests doivent renvoyer un code 200 avec `success: false`.**

---

## Support

Pour toute question ou problème:
1. Vérifier que le système d'erreur centralisé est bien importé
2. Vérifier que tous les retours utilisent `createErrorResponse()` ou `createSuccessResponse()`
3. Vérifier les logs côté serveur pour identifier l'erreur
4. Consulter ce guide pour les patterns recommandés
