# Guide : Système de Rappels d'Expiration d'Abonnements

## 📋 Vue d'ensemble

Le système de rappels d'expiration envoie automatiquement des notifications par **email et SMS** aux entreprises guinéennes dont l'abonnement arrive à expiration. Les rappels sont envoyés à deux moments clés :

- **25 jours** avant l'expiration
- **1 jour** avant l'expiration (dernier rappel)

## 🎯 Objectifs

1. **Améliorer la rétention client** en rappelant aux entreprises de renouveler leur abonnement
2. **Réduire le churn** en prévenant suffisamment à l'avance
3. **Faciliter le renouvellement** avec des liens directs et des informations claires
4. **Communication personnalisée** avec le nom de l'entreprise dans tous les messages

## 🏗️ Architecture

### Base de données

**Table : `subscription_expiry_reminders`**

```sql
- id (uuid)
- company_id (uuid)
- subscription_id (uuid)
- reminder_type ('25_days' | '1_day')
- sent_at (timestamptz)
- email_sent (boolean)
- sms_sent (boolean)
- expiry_date (date)
- company_name (text)
- company_email (text)
- company_phone (text)
```

Cette table permet de :
- Éviter l'envoi de doublons (contrainte unique sur subscription_id + reminder_type + expiry_date)
- Suivre le statut d'envoi de chaque canal (email/SMS)
- Conserver un historique complet des rappels envoyés

### Edge Function

**Fonction : `send-subscription-expiry-reminders`**

Logique d'exécution :
1. Calcule les dates : aujourd'hui + 25 jours, aujourd'hui + 1 jour
2. Récupère les abonnements actifs qui expirent à ces dates
3. Filtre uniquement les **entreprises guinéennes** (`country = 'Guinée'`)
4. Vérifie qu'un rappel n'a pas déjà été envoyé
5. Génère et envoie l'email élégant
6. Génère et envoie le SMS (max 145 caractères)
7. Enregistre le résultat dans la base de données

## 📧 Template Email

### Caractéristiques

- **Design moderne et responsive** (mobile-friendly)
- **Badge d'urgence** avec couleur adaptée (jaune pour 25j, rouge pour 1j)
- **Gradient bleu élégant** dans le header
- **Section détails** de l'abonnement avec cadre coloré
- **Bouton CTA** "Renouveler mon abonnement" bien visible
- **Liste des avantages** avec checkmarks verts
- **Footer professionnel** avec coordonnées de contact

### Contenu dynamique

- Nom de l'entreprise (personnalisé)
- Nom du plan d'abonnement
- Date d'expiration formatée
- Nombre de jours restants
- Prix mensuel formaté en GNF
- Message d'urgence adapté au nombre de jours

## 📱 Template SMS

### Contraintes

- **Maximum 145 caractères** (respecté strictement)
- **Personnalisé** avec le nom de l'entreprise
- **Message clair** avec appel à l'action
- **URL courte** du site

### Exemples

**25 jours avant :**
```
Bonjour [Nom Entreprise]! Votre abonnement Lengo360 expire dans 25 jours. Pensez à le renouveler sur lengo360.com
```

**1 jour avant :**
```
Bonjour [Nom Entreprise]! Votre abonnement Lengo360 expire DEMAIN. Renouvelez maintenant sur lengo360.com pour éviter l'interruption.
```

## 🖥️ Interface d'Administration

### Emplacement

**Portal Admin > Finance > Rappels d'Expiration**

### Fonctionnalités

1. **Statistiques en temps réel**
   - Total des rappels envoyés
   - Nombre d'emails envoyés
   - Nombre de SMS envoyés
   - Envois des 7 derniers jours

2. **Déclenchement manuel**
   - Bouton "Envoyer les rappels maintenant"
   - Utile pour tests ou envois ponctuels
   - Affiche un résumé des envois réalisés

3. **Historique complet**
   - Liste de tous les rappels envoyés
   - Filtres par type (25 jours / 1 jour)
   - Statut d'envoi pour chaque canal
   - Informations de l'entreprise

4. **Indicateurs visuels**
   - Badge jaune pour rappels à 25 jours
   - Badge rouge pour rappels à 1 jour
   - Checkmarks verts pour envois réussis
   - Icônes adaptées à chaque métrique

## 🔧 Configuration requise

### Email

Le système utilise les paramètres email de la plateforme (`platform_settings`) :

```sql
- smtp_host
- smtp_port
- smtp_username
- smtp_password
- smtp_encryption
- from_email
- from_name
```

### SMS

Le système utilise les paramètres SMS globaux (`sms_settings`) :

```sql
- api_key (Lengo SMS)
- sender_id
- is_active
```

## 🚀 Déploiement

### 1. Migration de la base de données

```bash
# Déjà appliquée via Supabase
Migration: create_subscription_expiry_reminders
```

### 2. Edge Function

```bash
# Déjà déployée
Function: send-subscription-expiry-reminders
URL: /functions/v1/send-subscription-expiry-reminders
```

### 3. Automatisation (Recommandé)

Pour une exécution automatique quotidienne, configurez un CRON job ou utilisez un service comme :

- **Supabase pg_cron** (si disponible)
- **GitHub Actions** avec un workflow quotidien
- **Zapier / Make** avec un déclencheur programmé
- **Vercel Cron** ou **AWS EventBridge**

Exemple avec cURL (à programmer quotidiennement) :

```bash
curl -X POST https://[VOTRE-PROJET].supabase.co/functions/v1/send-subscription-expiry-reminders \
  -H "Authorization: Bearer [SERVICE_ROLE_KEY]" \
  -H "Content-Type: application/json"
```

## 🧪 Tests

### Test manuel via l'interface

1. Se connecter au Portal Admin
2. Aller dans Finance > Rappels d'Expiration
3. Cliquer sur "Envoyer les rappels maintenant"
4. Vérifier les statistiques et l'historique

### Test avec abonnement factice

1. Créer une entreprise guinéenne de test
2. Lui attribuer un abonnement expirant dans 25 jours
3. Déclencher l'envoi manuel
4. Vérifier la réception de l'email et du SMS

### Vérification des logs

```javascript
// Logs dans la console de l'Edge Function
🔔 [Subscription Reminders] Début du traitement...
📅 Dates de référence
📊 X abonnement(s) trouvé(s)
📧 Traitement: [Nom Entreprise]
✅ Email envoyé avec succès
✅ SMS envoyé avec succès
```

## 📊 Monitoring

### Métriques à surveiller

1. **Taux d'envoi email** : % d'emails délivrés avec succès
2. **Taux d'envoi SMS** : % de SMS délivrés avec succès
3. **Taux de renouvellement** : % d'abonnements renouvelés après rappel
4. **Temps de réponse** : Délai entre rappel et renouvellement

### Requêtes utiles

**Rappels envoyés aujourd'hui :**
```sql
SELECT * FROM subscription_expiry_reminders
WHERE DATE(sent_at) = CURRENT_DATE;
```

**Taux de succès email :**
```sql
SELECT
  COUNT(*) FILTER (WHERE email_sent) * 100.0 / COUNT(*) as success_rate
FROM subscription_expiry_reminders
WHERE sent_at >= NOW() - INTERVAL '7 days';
```

**Entreprises devant renouveler bientôt :**
```sql
SELECT
  c.name,
  cs.end_date,
  DATE(cs.end_date) - CURRENT_DATE as days_left
FROM company_subscriptions cs
JOIN companies c ON c.id = cs.company_id
WHERE cs.status = 'active'
  AND c.country = 'Guinée'
  AND cs.end_date BETWEEN CURRENT_DATE AND CURRENT_DATE + 30
ORDER BY cs.end_date;
```

## 🔒 Sécurité

- ✅ Authentification service role requise
- ✅ RLS activé sur la table des rappels
- ✅ Pas de données sensibles dans les logs
- ✅ Validation des emails et numéros de téléphone
- ✅ Protection contre les doublons
- ✅ Limitation aux entreprises guinéennes uniquement

## 🎨 Personnalisation

### Modifier le design de l'email

Éditer la fonction `generateEmailTemplate()` dans :
```
supabase/functions/send-subscription-expiry-reminders/index.ts
```

### Modifier le texte SMS

Éditer la fonction `generateSMSTemplate()` dans le même fichier.

### Ajouter d'autres délais de rappel

1. Ajouter les valeurs dans l'enum `reminder_type` de la table
2. Modifier la logique de calcul des dates dans l'Edge Function
3. Ajouter les filtres correspondants dans l'interface admin

## 📞 Support

En cas de problème :

1. Vérifier les logs de l'Edge Function
2. Vérifier la configuration email/SMS
3. Vérifier que les entreprises sont bien marquées comme "Guinée"
4. Consulter l'historique dans l'interface admin

---

**Date de création :** 14 février 2026
**Dernière mise à jour :** 14 février 2026
**Version :** 1.0.0
