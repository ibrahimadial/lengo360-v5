# Guide de diagnostic - Problème d'envoi d'emails

## Situation

Vous voyez le message "Un email a été envoyé à support@lengo360.com avec les informations de connexion" mais l'email n'est jamais reçu.

## Corrections appliquées

✅ **Amélioration de la détection d'erreurs** :
- L'edge function `create-app-user` détecte maintenant les échecs d'envoi d'email
- Si l'email échoue, la création du compte utilisateur est **annulée automatiquement** (rollback)
- Un message d'erreur clair indique la raison de l'échec

✅ **Test Elastic Email** :
- Une fonction de test a été créée : `test-elastic-email`
- Test réussi : L'API Elastic Email fonctionne correctement
- Transaction ID: 1e1ccf34-bfd8-417a-c034-80fb0c1a2347

## Que faire maintenant ?

### 1. Vérifiez la configuration email de votre entreprise

Allez dans **Réglages > Email** et vérifiez que :
- Un fournisseur d'email est sélectionné (Elastic Email ou Amazon SES)
- La configuration est **active** et **vérifiée**
- L'email expéditeur est correct (ex: noreply@lengo360.com)
- Le nom expéditeur correspond à votre entreprise

### 2. Testez votre configuration

Dans **Réglages > Email**, section "Tester la configuration" :
1. Entrez votre adresse email
2. Cliquez sur "Tester"
3. Vérifiez que vous recevez bien l'email de test

### 3. Réessayez de créer un utilisateur

Une fois la configuration vérifiée :
1. Retournez dans **RH > Gestion des employés**
2. Cliquez sur "Créer un compte utilisateur"
3. Si l'envoi échoue, vous verrez maintenant **l'erreur exacte** au lieu de "Email envoyé"

## Messages d'erreur courants

| Erreur | Cause | Solution |
|--------|-------|----------|
| Configuration email non trouvée | Aucune config dans `email_settings` | Créez une config dans Réglages > Email |
| Clé API Elastic Email manquante | La clé n'est pas dans la config | Activez "Utiliser Elastic Email gratuit" |
| Email expéditeur non vérifié | Domaine non vérifié chez Elastic Email | Utilisez `noreply@lengo360.com` (pré-vérifié) |
| Quota dépassé | Limite d'envoi atteinte | Attendez le renouvellement ou passez à un plan payant |

## Configuration recommandée (gratuite)

Pour utiliser Elastic Email gratuit via Lengo360 :

1. Allez dans **Réglages > Email**
2. Sélectionnez **Elastic Email**
3. Cochez **"Utiliser Elastic Email gratuit via Lengo360"**
4. Email expéditeur : `noreply@lengo360.com` (automatique)
5. Nom expéditeur : Le nom de votre entreprise
6. Cliquez sur **Enregistrer la configuration**
7. Testez avec votre email

## Logs techniques

Pour voir les logs détaillés de l'envoi d'email :
1. Ouvrez la console développeur (F12)
2. Créez un utilisateur
3. Les logs montreront exactement ce qui se passe

## Support

Si le problème persiste après avoir suivi ce guide, contactez support@lengo360.com avec :
- Le message d'erreur exact
- Une capture d'écran de Réglages > Email
- Les logs de la console développeur
