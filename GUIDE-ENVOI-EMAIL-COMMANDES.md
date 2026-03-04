# Guide : Configuration de l'envoi d'emails pour les bons de commande

## Problème rencontré

Lorsque vous cliquez sur "Envoyer par email" dans les bons de commande, vous obtenez l'erreur :
- **"Failed to fetch"** ou
- **"Configuration email non trouvée"**

## Solution

### Étape 1 : Vérifier la configuration Email

1. **Connectez-vous à votre application**
2. **Allez dans** : Menu > **Paramètres** > **Email**
3. **Vérifiez que vous avez configuré au moins un fournisseur d'email** :
   - **SMTP personnalisé** (recommandé pour débuter)
   - **Amazon SES** (pour production)
   - **Elastic Email** (alternative)

### Étape 2 : Configuration SMTP (exemple simple)

Si vous n'avez pas encore configuré d'email, voici comment le faire avec Gmail (exemple) :

#### Pour Gmail :
1. **Serveur SMTP** : `smtp.gmail.com`
2. **Port** : `587`
3. **Chiffrement** : TLS
4. **Nom d'utilisateur** : votre adresse Gmail
5. **Mot de passe** : un mot de passe d'application (pas votre mot de passe Gmail habituel)

#### Comment obtenir un mot de passe d'application Gmail :
1. Allez sur https://myaccount.google.com/security
2. Activez la validation en 2 étapes si ce n'est pas déjà fait
3. Cherchez "Mots de passe des applications"
4. Créez un nouveau mot de passe d'application pour "Mail"
5. Utilisez ce mot de passe dans la configuration SMTP

#### Autres fournisseurs populaires :

**Outlook/Hotmail :**
- Serveur : `smtp.office365.com`
- Port : `587`
- TLS

**SendGrid :**
- Serveur : `smtp.sendgrid.net`
- Port : `587`
- Utilisateur : `apikey`
- Mot de passe : votre clé API SendGrid

### Étape 3 : Vérifier que l'Edge Function est déployée

L'application utilise une Edge Function Supabase appelée `send-email` pour envoyer les emails.

#### Vérifier le déploiement :
```bash
# Dans le terminal, depuis la racine du projet
npx supabase functions list
```

#### Déployer l'Edge Function si nécessaire :
```bash
# Déployer la fonction send-email
npx supabase functions deploy send-email
```

**Note** : Vous devez avoir installé Supabase CLI et être connecté à votre projet.

### Étape 4 : Tester l'envoi d'email

1. **Ouvrez un bon de commande**
2. **Ouvrez la console du navigateur** (F12)
3. **Cliquez sur "Envoyer par email"**
4. **Vérifiez les logs dans la console** :
   - ✓ = étape réussie
   - ❌ = erreur

Vous devriez voir :
```
🚀 Début envoi email...
✓ Company ID trouvé: xxx
🔍 Vérification de la configuration email...
✓ Configuration email OK: smtp
📋 Type de commande: customer
✓ Entité trouvée: Nom du client
✓ Email: client@example.com
📧 Préparation de l'email pour: client@example.com
📤 Envoi vers l'edge function...
📨 Réponse status: 200
✅ Email envoyé avec succès!
```

### Étape 5 : Résolution des erreurs courantes

#### "Configuration email non trouvée"
→ Vous devez configurer vos paramètres email dans Paramètres > Email

#### "Email expéditeur manquant"
→ Renseignez votre email d'expéditeur dans la configuration

#### "Serveur SMTP manquant"
→ Vérifiez que vous avez bien renseigné l'adresse du serveur SMTP

#### "Failed to fetch" ou timeout
→ L'Edge Function n'est peut-être pas déployée. Déployez-la avec :
```bash
npx supabase functions deploy send-email
```

#### "Unauthorized" ou erreur d'authentification
→ Vérifiez vos identifiants SMTP (nom d'utilisateur et mot de passe)

#### "Connection refused" ou "ECONNREFUSED"
→ Le serveur SMTP n'est pas accessible. Vérifiez :
- L'adresse du serveur
- Le port
- Que votre firewall n'est pas bloquant

### Étape 6 : Mode Debug

Pour voir tous les détails de l'envoi, ouvrez la console du navigateur (F12) avant de cliquer sur "Envoyer par email".

Tous les logs détaillés s'afficheront, vous permettant de voir exactement où se situe le problème.

## Support

Si le problème persiste après avoir suivi ces étapes :

1. **Vérifiez les logs de la console** (F12)
2. **Vérifiez que votre client/fournisseur a bien une adresse email**
3. **Testez votre configuration SMTP** dans Paramètres > Email avec le bouton "Tester la connexion"

## Sécurité

Ne partagez JAMAIS :
- Vos mots de passe SMTP
- Vos clés API
- Vos credentials Amazon SES ou Elastic Email

Ces informations sont stockées de manière sécurisée dans votre base de données Supabase.
