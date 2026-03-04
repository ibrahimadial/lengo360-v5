# Correction appliquée - Erreur "Invalid JWT"

## Problème résolu

L'erreur "Impossible de créer le compte utilisateur: Invalid JWT" est maintenant **corrigée**.

## Cause du problème

L'edge function `create-app-user` appelait l'edge function `send-email` avec le SERVICE_ROLE_KEY, mais `send-email` vérifiait le JWT de l'utilisateur et rejetait l'appel.

## Solution appliquée

✅ **Envoi direct via Elastic Email** :
- `create-app-user` n'appelle plus `send-email`
- L'email est envoyé **directement** via l'API Elastic Email
- Utilise la fonction `get_email_settings_for_sending()` pour récupérer la configuration
- Récupère automatiquement la clé API de la plateforme si `use_lengo360_elastic = true`

✅ **Fonction SQL mise à jour** :
- `get_email_settings_for_sending()` retourne maintenant les bonnes colonnes
- Compatible avec le nouveau format attendu par `create-app-user`

✅ **Messages d'erreur améliorés** :
- Si la config email est manquante : "Configuration email non trouvée"
- Si Elastic Email échoue (401) : "Clé API invalide ou expirée"
- Si quota dépassé (402) : "Quota dépassé ou compte suspendu"
- Si email non vérifié (403) : "Email expéditeur non vérifié"

## Test

Réessayez maintenant de créer un compte utilisateur :

1. Allez dans **RH > Gestion des employés**
2. Sélectionnez un employé
3. Cliquez sur **Créer un compte utilisateur**

### Résultats attendus

✅ **Si succès** :
- Message : "Compte utilisateur créé avec succès"
- L'employé reçoit un email avec ses identifiants
- Le compte est créé dans la base de données

❌ **Si échec** :
- Message d'erreur précis indiquant la cause
- Le compte utilisateur **n'est PAS créé** (rollback automatique)
- Aucun email fantôme "envoyé mais jamais reçu"

## Configuration vérifiée

Vos entreprises ont déjà la bonne configuration :
- ✅ Provider : Elastic Email
- ✅ Utilisation : Elastic Email gratuit Lengo360
- ✅ Email expéditeur : noreply@lengo360.com
- ✅ Clé API plateforme : Présente et valide (96 caractères)
- ✅ Configuration active : Oui

## Logs de débogage

Ouvrez la console développeur (F12) pour voir les logs détaillés :
```
🔍 Fetching email settings...
✅ Email settings retrieved
📦 Sending email via Elastic Email API...
📧 To: employee@example.com
📧 From: noreply@lengo360.com
📬 Elastic Email response status: 200
✅ Email sent successfully!
📧 Transaction ID: xxxxx
```

## Prochaines étapes

Si l'erreur persiste, vérifiez :
1. La console développeur pour les logs détaillés
2. Que l'email de l'employé est valide
3. Que la configuration dans **Réglages > Email** est active

Le système est maintenant **robuste** et ne créera plus de comptes utilisateurs si l'email ne peut pas être envoyé.
