# Fix - Problème d'inscription avec comptes orphelins

## Problème identifié

Lors de l'inscription, l'erreur "Cet email est déjà utilisé" apparaissait alors que l'inscription n'avait pas abouti. Cela était dû à des **comptes orphelins** :
- Comptes créés dans `auth.users` et `profiles`
- Mais sans entreprise (`company_id = NULL`)
- Suite à des inscriptions échouées

## Solution mise en place

### 1. Système de détection et nettoyage automatique

**Fonctions créées** :

#### `is_incomplete_registration(p_email)`
Détecte si un compte est incomplet (sans entreprise associée)

#### `cleanup_incomplete_registration(p_email)`
Nettoie complètement un compte orphelin :
- Supprime de `email_verifications`
- Supprime de `active_sessions`
- Supprime de `user_mfa_settings`
- Supprime de `profiles`
- Supprime de `auth.users`

#### `check_and_cleanup_before_registration(p_email)`
Fonction principale qui vérifie et nettoie automatiquement avant chaque inscription :
- Détecte les comptes incomplets
- Les nettoie automatiquement
- Retourne le statut (disponible, nettoyé, ou déjà utilisé)

### 2. Intégration dans le processus d'inscription

**Frontend (Register.tsx)** :
- Appel de `check_and_cleanup_before_registration` lors de la vérification email
- Appel avant la soumission finale du formulaire
- Messages clairs pour l'utilisateur

**Backend (register-user Edge Function)** :
- Vérification et nettoyage automatique avant création du compte
- Protection double pour éviter les doublons

### 3. Nettoyage initial

Tous les comptes orphelins existants ont été automatiquement nettoyés lors du déploiement de la migration (sauf les comptes admin @lengo360.com).

## Résultat

- ✅ Les inscriptions échouées ne bloquent plus les tentatives suivantes
- ✅ Les comptes orphelins sont automatiquement nettoyés
- ✅ Les utilisateurs peuvent se réinscrire immédiatement après un échec
- ✅ Pas d'accumulation de données inutiles dans la base
- ✅ Messages d'erreur plus clairs pour l'utilisateur

## Test

Pour tester qu'un email est disponible :
```sql
SELECT check_and_cleanup_before_registration('email@example.com');
```

Résultats possibles :
```json
{
  "success": true,
  "action": "available",
  "message": "Email disponible pour inscription"
}

{
  "success": true,
  "action": "cleaned",
  "message": "Compte incomplet nettoyé, inscription possible"
}

{
  "success": false,
  "action": "exists",
  "message": "Cet email est déjà utilisé par un compte actif"
}
```

## Workflow complet

1. **Utilisateur tente de s'inscrire**
2. **Vérification email** → Nettoie automatiquement si compte incomplet existe
3. **Création du compte** → Double vérification au niveau de la Edge Function
4. **Si échec** → Le compte orphelin créé sera nettoyé à la prochaine tentative
5. **Si succès** → Compte complet avec entreprise associée

## Migrations associées

- `fix_incomplete_registrations_cleanup.sql` - Système de détection et nettoyage automatique
- `create_auto_cleanup_email_verifications.sql` - Nettoyage des verifications email
- `add_auto_cleanup_trigger_email_verifications.sql` - Trigger automatique

## Edge Functions modifiées

- `register-user` - Ajout de la vérification et nettoyage automatique
