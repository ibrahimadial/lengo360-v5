# Guide de Débogage - Page PaymentPending Bloquée

## Date: 14 février 2026

## Problème
La page `/payment-pending` reste bloquée même après que l'utilisateur a confirmé le paiement sur son téléphone via Orange Money ou MTN.

## Corrections Appliquées

### 1. Ajout de logs détaillés
J'ai ajouté des logs console dans `PaymentPending.tsx` pour tracer :
- Le statut du paiement depuis la base de données
- Le statut de l'abonnement
- Les erreurs éventuelles

### 2. Vérification API supplémentaire
J'ai ajouté un appel à l'API `check-payment-status` qui :
- Vérifie le statut directement auprès de Lengo Pay
- Peut déclencher manuellement la mise à jour si le webhook n'a pas été appelé

## Instructions de Débogage

### Étape 1 : Ouvrir la Console du Navigateur

1. Sur la page `/payment-pending`, appuyez sur **F12** pour ouvrir la console développeur
2. Allez dans l'onglet **Console**
3. Observez les messages qui s'affichent toutes les 3 secondes

Vous devriez voir des messages comme :
```
Payment status from DB: pending
Subscription status from DB: pending
```

### Étape 2 : Vérifier les Données en Base

Connectez-vous à Supabase et exécutez ces requêtes :

#### A. Vérifier le paiement
```sql
SELECT * FROM subscription_payments
WHERE transaction_id = '[VOTRE_TRANSACTION_ID]';
```

**Attendu après paiement confirmé :**
- `status` = 'completed'
- `payment_date` renseigné

#### B. Vérifier l'abonnement
```sql
SELECT * FROM company_subscriptions
WHERE id = (
  SELECT subscription_id FROM subscription_payments
  WHERE transaction_id = '[VOTRE_TRANSACTION_ID]'
);
```

**Attendu après paiement confirmé :**
- `status` = 'active'
- `updated_at` mis à jour récemment

### Étape 3 : Vérifier le Webhook

#### A. Vérifier si le webhook a été appelé
Consultez les logs de la fonction Edge `lengo-pay-webhook` :

1. Allez dans Supabase Dashboard → Edge Functions → `lengo-pay-webhook` → Logs
2. Cherchez un appel récent avec votre `pay_id`

**Si le webhook a été appelé :**
- Vous devriez voir un log avec `Subscription payment updated successfully`
- Vérifiez s'il y a des erreurs

**Si le webhook n'a PAS été appelé :**
- Le problème vient de la configuration du webhook chez Lengo Pay
- Lengo Pay n'a peut-être pas l'URL correcte du webhook

#### B. Tester manuellement le webhook

Vous pouvez déclencher manuellement le webhook avec cette commande :

```bash
curl -X POST https://[VOTRE_PROJET].supabase.co/functions/v1/lengo-pay-webhook \
  -H "Content-Type: application/json" \
  -d '{
    "pay_id": "[VOTRE_TRANSACTION_ID]",
    "status": "SUCCESS",
    "amount": "399000",
    "message": "Payment successful",
    "account": "+224622123456"
  }'
```

Après avoir exécuté cette commande :
1. Vérifiez à nouveau la base de données (Étape 2)
2. La page devrait se déverrouiller et rediriger automatiquement

### Étape 4 : Vérifier la Configuration Lengo Pay

#### URL du Webhook
Assurez-vous que Lengo Pay a la bonne URL de webhook :
```
https://[VOTRE_PROJET].supabase.co/functions/v1/lengo-pay-webhook
```

#### Format du Callback
Lengo Pay doit envoyer les données dans ce format :
```json
{
  "pay_id": "aGZvbldJa0FvRDcVvtRDhcbDIxc0x5eGJjVkYwYkRVM0c=",
  "status": "SUCCESS",
  "amount": "399000",
  "message": "Payment successful",
  "account": "+224622123456"
}
```

### Étape 5 : Solutions de Contournement

Si le webhook ne fonctionne pas, vous pouvez débloquer l'utilisateur manuellement :

#### Solution A : Mise à jour manuelle en base

```sql
-- Mettre à jour le paiement
UPDATE subscription_payments
SET status = 'completed',
    payment_date = NOW()
WHERE transaction_id = '[VOTRE_TRANSACTION_ID]';

-- Mettre à jour l'abonnement
UPDATE company_subscriptions
SET status = 'active',
    updated_at = NOW()
WHERE id = (
  SELECT subscription_id FROM subscription_payments
  WHERE transaction_id = '[VOTRE_TRANSACTION_ID]'
);
```

Après ces requêtes, la page se déverrouillera automatiquement dans les 3 secondes suivantes.

#### Solution B : Créer un bouton de vérification manuelle

Ajoutez un bouton sur la page pour que l'utilisateur puisse vérifier manuellement :

```typescript
<button
  onClick={() => checkPaymentStatus(paymentDetails.transactionId)}
  className="mt-4 px-4 py-2 bg-blue-500 text-white rounded-lg"
>
  Vérifier le paiement
</button>
```

## Diagnostic des Cas Fréquents

### Cas 1 : Le paiement reste en "pending"
**Cause probable :** Le webhook n'a pas été appelé
**Solution :** Vérifier la configuration du webhook chez Lengo Pay

### Cas 2 : Le paiement est "completed" mais l'abonnement reste "pending"
**Cause probable :** Erreur dans le webhook lors de la mise à jour de l'abonnement
**Solution :** Consulter les logs du webhook pour voir l'erreur

### Cas 3 : Timeout après 5 minutes
**Cause probable :** L'utilisateur n'a pas confirmé le paiement ou le webhook n'a jamais été appelé
**Solution :** Vérifier avec l'utilisateur s'il a reçu la notification et s'il a confirmé

### Cas 4 : La console affiche "No subscription payment found"
**Cause probable :** Le `transaction_id` ne correspond à aucun enregistrement
**Solution :** Vérifier que le paiement a bien été créé lors de l'initiation

## Améliorations Futures

### 1. Ajouter un polling plus intelligent
Au lieu de vérifier toutes les 3 secondes pendant 5 minutes, on pourrait :
- Vérifier toutes les 2 secondes pendant la première minute
- Puis toutes les 5 secondes pendant les 4 minutes suivantes
- Réduire la charge sur la base de données

### 2. Ajouter des notifications en temps réel
Utiliser Supabase Realtime pour être notifié instantanément quand le statut change :

```typescript
const subscription = supabase
  .channel('subscription_payments')
  .on('postgres_changes', {
    event: 'UPDATE',
    schema: 'public',
    table: 'subscription_payments',
    filter: `transaction_id=eq.${transactionId}`
  }, (payload) => {
    if (payload.new.status === 'completed') {
      // Rediriger immédiatement
    }
  })
  .subscribe();
```

### 3. Ajouter une vérification de santé du webhook
Créer une fonction qui teste périodiquement si le webhook est accessible :

```sql
CREATE TABLE webhook_health_checks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  check_time TIMESTAMPTZ DEFAULT NOW(),
  status TEXT,
  response_time_ms INTEGER,
  error_message TEXT
);
```

## Contact Support

Si le problème persiste après avoir suivi toutes ces étapes :

1. **Collectez les informations suivantes :**
   - Transaction ID
   - Numéro de téléphone utilisé
   - Heure exacte du paiement
   - Logs de la console du navigateur
   - Logs du webhook Lengo Pay

2. **Contactez Lengo Pay :**
   - Demandez confirmation que le webhook a été déclenché
   - Demandez les logs de leur côté pour cette transaction

3. **Si urgent :** Utilisez la Solution A (mise à jour manuelle) pour débloquer l'utilisateur immédiatement
