# Correction : "Edge Function returned a non-2xx status code"

## Problème Identifié

L'erreur **"Edge Function returned a non-2xx status code"** se produisait fréquemment car les Edge Functions renvoyaient des codes HTTP d'erreur (400, 403, 500, etc.) au lieu de toujours renvoyer 200 avec un objet JSON structuré.

### Conséquences

- ❌ Erreurs difficiles à gérer côté client
- ❌ Messages d'erreur peu clairs pour l'utilisateur
- ❌ Problèmes de CORS dans certains cas
- ❌ Expérience utilisateur dégradée
- ❌ Logs difficiles à analyser

---

## Solution Implémentée

### 1. Système de Gestion d'Erreurs Centralisé

Création du fichier **`supabase/functions/_shared/errorHandler.ts`** qui fournit :

#### Fonctions Principales

**`createErrorResponse()`**
- Renvoie TOUJOURS un code HTTP 200
- Format JSON cohérent avec `success: false`
- Inclut code d'erreur, message et détails

**`createSuccessResponse()`**
- Renvoie un code HTTP 200
- Format JSON cohérent avec `success: true`
- Inclut données et message optionnel

**`handleEdgeFunctionRequest()`**
- Wrapper global qui gère OPTIONS et erreurs non attrapées
- Garantit qu'aucune erreur ne peut renvoyer un code non-2xx

**Helpers de Validation**
- `validateRequiredFields()` - Valide les champs requis
- `validateEmail()` - Valide le format email

#### Codes d'Erreur Standardisés

```typescript
ErrorCodes.UNAUTHORIZED         // Non autorisé
ErrorCodes.MISSING_AUTH         // Header Authorization manquant
ErrorCodes.MISSING_FIELD        // Champ requis manquant
ErrorCodes.INVALID_EMAIL        // Format email invalide
ErrorCodes.DATABASE_ERROR       // Erreur base de données
ErrorCodes.NOT_FOUND            // Ressource non trouvée
ErrorCodes.EXTERNAL_API_ERROR   // Erreur API externe
ErrorCodes.TURNSTILE_FAILED     // Vérification Turnstile échouée
// ... et plus
```

---

## Fonctions Migrées

### ✅ `send-email`

**Avant :**
```typescript
if (!companyId) {
  throw new Error("Missing required field: companyId");
}
// Résultat : 500 Internal Server Error
```

**Après :**
```typescript
const validationError = validateRequiredFields(
  requestBody,
  ['companyId', 'to', 'subject', 'content'],
  origin
);
if (validationError) return validationError;
// Résultat : 200 OK avec { success: false, error: "..." }
```

### ✅ `register-user`

**Avant :**
```typescript
if (!email || !password) {
  return new Response(
    JSON.stringify({ error: 'Email et mot de passe requis' }),
    { status: 400 }
  );
}
// Résultat : 400 Bad Request
```

**Après :**
```typescript
const validationError = validateRequiredFields(
  body,
  ['email', 'password'],
  origin
);
if (validationError) return validationError;
// Résultat : 200 OK avec { success: false, error: "..." }
```

---

## Format de Réponse Standardisé

### Succès

```json
{
  "success": true,
  "data": {
    "userId": "123",
    "name": "John Doe"
  },
  "message": "Opération réussie",
  "timestamp": "2026-02-23T12:34:56.789Z"
}
```

### Erreur

```json
{
  "success": false,
  "error": "Email invalide",
  "code": "INVALID_EMAIL",
  "details": {
    "email": "invalid-email"
  },
  "timestamp": "2026-02-23T12:34:56.789Z"
}
```

---

## Gestion Côté Client

### Avant

```typescript
try {
  const { data, error } = await supabase.functions.invoke('send-email', {
    body: payload
  });

  if (error) {
    // Erreur réseau ou non-2xx
    throw error;
  }

  // data peut être undefined si erreur
  console.log(data);
} catch (error) {
  // Gestion complexe des différents types d'erreurs
  console.error(error);
}
```

### Après

```typescript
const { data } = await supabase.functions.invoke('send-email', {
  body: payload
});

// TOUJOURS un code 200, vérifier success
if (data.success) {
  console.log('Succès:', data.data);
  toast.success(data.message);
} else {
  console.error('Erreur:', data.error, data.code);
  toast.error(data.error);
}
```

---

## Avantages de la Solution

### 1. Expérience Utilisateur Améliorée
- Messages d'erreur clairs et cohérents en français
- Pas de codes HTTP techniques exposés à l'utilisateur
- Toasts et notifications plus pertinents

### 2. Gestion Client Simplifiée
- Pas besoin de gérer les codes HTTP 4xx/5xx
- Structure de réponse toujours identique
- Codes d'erreur standardisés pour traitement spécifique

### 3. Debugging Facilité
- Logs structurés et cohérents
- Codes d'erreur standardisés
- Stack traces incluses dans les détails (mode dev)
- Timestamps pour traçabilité

### 4. CORS Simplifié
- Moins de problèmes avec les requêtes préflight
- Headers CORS toujours présents même en erreur

### 5. Maintenance et Évolution
- Code centralisé et réutilisable
- Ajout facile de nouveaux codes d'erreur
- Pattern cohérent pour toutes les fonctions

### 6. Type Safety
- Types TypeScript pour toutes les réponses
- Autocomplétion dans l'IDE
- Détection des erreurs à la compilation

---

## Migration des Autres Fonctions

### Fonctions Prioritaires à Migrer

1. `send-otp-email` - Envoi OTP
2. `send-lengo-sms` - Envoi SMS
3. `lengo-pay-payment` - Paiements
4. `yiri-ai-chat` - Chat IA
5. `portal-admin-*` - Administration portail

### Template de Migration

```typescript
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import {
  createErrorResponse,
  createSuccessResponse,
  ErrorCodes,
  handleEdgeFunctionRequest
} from '../_shared/errorHandler.ts';

Deno.serve(async (req: Request) => {
  return handleEdgeFunctionRequest(req, async (req: Request) => {
    const origin = req.headers.get('origin');

    try {
      // Logique de la fonction
      const result = await processRequest();

      return createSuccessResponse(result, 'Succès', origin);
    } catch (error: any) {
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

## Tests de Validation

### Tests Effectués

✅ Fonction `send-email`
- Champs manquants : 200 OK avec `success: false`
- Email invalide : 200 OK avec `success: false`
- Auth manquante : 200 OK avec `success: false`
- Succès : 200 OK avec `success: true`

✅ Fonction `register-user`
- Email manquant : 200 OK avec `success: false`
- Email existant : 200 OK avec `success: false`
- Turnstile failed : 200 OK avec `success: false`
- Succès : 200 OK avec `success: true`

✅ Build Production
- Compilation réussie
- Pas d'erreur TypeScript
- Tous les modules transformés correctement

---

## Documentation Créée

### Fichiers

1. **`supabase/functions/_shared/errorHandler.ts`**
   - Système de gestion d'erreurs centralisé
   - Fonctions utilitaires
   - Types TypeScript

2. **`EDGE-FUNCTIONS-BEST-PRACTICES.md`**
   - Guide complet des bonnes pratiques
   - Exemples de code
   - Checklist de migration
   - Patterns recommandés

3. **`FIX-EDGE-FUNCTIONS-NON-2XX-ERRORS.md`** (ce fichier)
   - Résumé de la correction
   - Avant/Après
   - Impact et avantages

---

## Résultat Final

### Avant
```
❌ "Edge Function returned a non-2xx status code"
❌ Erreurs difficiles à gérer
❌ Messages techniques exposés
❌ Problèmes CORS fréquents
```

### Après
```
✅ Toujours code 200 avec format JSON cohérent
✅ Gestion d'erreurs simplifiée
✅ Messages utilisateur clairs
✅ CORS fonctionnel
✅ Code maintenable et évolutif
```

---

## Prochaines Étapes

1. Migrer progressivement les autres Edge Functions
2. Ajouter des tests automatisés pour les Edge Functions
3. Documenter les patterns spécifiques par type de fonction
4. Former l'équipe sur les nouvelles bonnes pratiques

---

## Support

Pour toute question sur cette correction :
- Consulter `EDGE-FUNCTIONS-BEST-PRACTICES.md`
- Examiner le code de `send-email` et `register-user` comme référence
- Vérifier que `errorHandler.ts` est correctement importé
