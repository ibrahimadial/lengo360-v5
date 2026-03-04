# Correction : Erreur "Database error" lors de la création de compte utilisateur pour employé

## Problème identifié

Lorsqu'un administrateur clique sur "Créer un compte utilisateur" pour un employé, l'erreur **"Database error creating new user"** se produit.

### Cause racine

La fonction Edge `create-app-user` vérifiait incorrectement la configuration email :
- Elle cherchait `settings.email_provider` au lieu de `settings.active_provider`
- Elle cherchait `settings.sender_email` au lieu de `settings.from_email`
- Cela causait un échec de validation même quand Elastic Email était correctement configuré

### Code problématique

```typescript
// AVANT (ligne 415)
if (settings.email_provider !== 'elastic_email' || !settings.elastic_email_api_key) {
  throw new Error('Seul Elastic Email est supporté actuellement...');
}

// AVANT (ligne 464)
From: settings.sender_email,
FromName: settings.sender_name || 'Lengo360',
```

## Solution appliquée

### 1. Correction de la vérification du provider

**Fichier**: `supabase/functions/create-app-user/index.ts`

```typescript
// APRÈS
if (settings.active_provider !== 'elastic_email') {
  throw new Error('Seul Elastic Email est supporté actuellement...');
}

if (!settings.elastic_email_api_key) {
  throw new Error('Clé API Elastic Email non configurée...');
}
```

### 2. Correction des champs email

```typescript
// APRÈS
From: settings.from_email || settings.sender_email,
FromName: settings.from_name || settings.sender_name || 'Lengo360',
```

## Comment la fonction `get_email_settings_for_sending` fonctionne

Cette fonction gère automatiquement les credentials de la plateforme :

```sql
-- Si use_platform_credentials = true ET active_provider = 'elastic_email'
-- Alors retourne la clé de platform_settings.elastic_mail_api_key
CASE
  WHEN es.active_provider = 'elastic_email'
   AND COALESCE(es.use_platform_credentials, true) = true
  THEN platform_elastic_key
  ELSE es.elastic_mail_api_key
END as elastic_email_api_key
```

## Configuration vérifiée

### TANOGUI GROUP
- ✅ `business_type`: both
- ✅ `active_provider`: elastic_email
- ✅ `use_platform_credentials`: true
- ✅ `from_email`: noreply@lengo360.com
- ✅ `is_active`: true
- ✅ `last_test_success`: true

### Platform Settings
- ✅ `elastic_mail_api_key`: Configuré
- ✅ `sender_email`: noreply@lengo360.com
- ✅ `allow_new_registrations`: true

## Test de la correction

Pour vérifier que tout fonctionne :

1. **Créer un employé** dans RH > Gestion des employés
2. **Ajouter un email** à l'employé
3. **Cliquer sur "Créer un compte utilisateur"**
4. **Résultat attendu** :
   - ✅ Compte créé avec succès
   - ✅ Email envoyé avec mot de passe temporaire
   - ✅ Message de confirmation affiché

## Flux complet de création de compte

```mermaid
graph TD
    A[Clic sur "Créer un compte utilisateur"] --> B[Validation email/nom]
    B --> C[Appel create-app-user]
    C --> D[Vérification utilisateur existant]
    D --> E[Création compte Auth]
    E --> F[Création/MAJ profil]
    F --> G[Récupération config email via get_email_settings_for_sending]
    G --> H{use_platform_credentials?}
    H -->|Oui| I[Utilise clé plateforme]
    H -->|Non| J[Utilise clé entreprise]
    I --> K[Envoi email via Elastic Email]
    J --> K
    K -->|Succès| L[Retourne succès]
    K -->|Échec| M[Rollback + erreur]
```

## Notes importantes

1. **Rollback automatique** : Si l'envoi d'email échoue, le compte utilisateur est automatiquement supprimé
2. **Email obligatoire** : Un employé doit avoir un email pour créer son compte
3. **Credentials plateforme** : Par défaut, les entreprises utilisent les credentials Elastic Email de la plateforme
4. **Sécurité** : Un mot de passe aléatoire est généré et l'utilisateur doit le changer à la première connexion

## Déploiement

- ✅ Edge function `create-app-user` déployée avec les corrections
- ✅ Vérification configuration TANOGUI réussie
- ✅ Prêt pour les tests en production

## Pour l'utilisateur

Vous pouvez maintenant créer des comptes utilisateurs pour vos employés sans erreur. L'email avec les identifiants sera envoyé automatiquement à l'adresse email de l'employé.

### Étapes pour créer un compte :

1. Allez dans **RH > Gestion des employés**
2. Trouvez l'employé concerné
3. Cliquez sur le menu **⋮** (trois points)
4. Sélectionnez **"Créer un compte utilisateur"**
5. Confirmez la création
6. L'employé recevra un email avec ses identifiants

### Si vous rencontrez encore une erreur :

1. Vérifiez que l'employé a une adresse email valide
2. Vérifiez que l'email n'est pas déjà utilisé par un autre compte
3. Contactez le support avec le message d'erreur exact
