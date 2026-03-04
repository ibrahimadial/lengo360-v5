# Corrections du Système de Paiement d'Abonnement

## Date: 14 février 2026

## Problèmes Identifiés

### 1. Erreur CORS lors du paiement
**Problème:** Erreur CORS bloquant les paiements depuis app.lengo360.com
**Cause:** Redéclaration de la variable `authHeader` dans la fonction `subscription-payment`
**Solution:** Renommé la variable en `lengoAuthHeader` pour éviter le conflit

### 2. Page bloquée "En attente de confirmation..."
**Problème:** Après avoir initié un paiement Mobile Money, l'utilisateur restait bloqué sur une page d'attente sans redirection
**Cause:**
- Redirection immédiate vers PaymentSuccess avant la confirmation du paiement
- Pas de vérification périodique du statut du paiement
- Le webhook n'était pas appelé ou l'utilisateur ne voyait pas la mise à jour

**Solution:**
- Création d'une nouvelle page `PaymentPending.tsx` qui :
  - Affiche les instructions de paiement Mobile Money
  - Vérifie le statut du paiement toutes les 3 secondes
  - Redirige automatiquement vers PaymentSuccess une fois le paiement confirmé
  - Gère les cas d'échec et de timeout (5 minutes)
- Modification de `Payment.tsx` pour rediriger vers :
  - `PaymentPending` pour les paiements Mobile Money
  - L'URL de paiement Lengo Pay pour les paiements par carte
  - `PaymentSuccess` uniquement si le paiement est déjà confirmé

### 3. Statut "Aucun" dans le portail admin
**Problème:** Le statut de l'abonnement affichait "Aucun" au lieu du statut réel
**Cause:** La fonction `getStatusBadge` ne gérait pas correctement les valeurs null/undefined
**Solution:** Amélioration de la fonction pour :
  - Gérer les valeurs null/undefined
  - Ajouter le statut "failed" (échoué)
  - Afficher "Non défini" pour les statuts invalides
  - Afficher le statut brut s'il n'est pas dans la liste

## Fichiers Modifiés

### 1. `/supabase/functions/subscription-payment/index.ts`
- Ligne 252: Renommé `authHeader` en `lengoAuthHeader`
- Ligne 276: Utilisation de `lengoAuthHeader` dans la requête

### 2. `/src/pages/PaymentPending.tsx` (NOUVEAU)
- Page d'attente avec vérification périodique du statut
- Affichage des instructions de paiement Mobile Money
- Gestion des statuts: pending, success, failed, timeout
- Redirection automatique après confirmation

### 3. `/src/pages/Payment.tsx`
- Ligne 147-157: Logique de redirection conditionnelle selon le type de paiement
  - Mobile Money → PaymentPending
  - Carte → URL de paiement Lengo Pay
  - Autre → PaymentSuccess

### 4. `/src/App.tsx`
- Import de `PaymentPending`
- Ajout de la route `/payment-pending`

### 5. `/src/components/platform/SubscriptionsManager.tsx`
- Amélioration de `getStatusBadge` pour gérer tous les cas
- Ajout du statut "failed"
- Gestion des valeurs null/undefined

## Fonctionnement du Système

### Flux de Paiement Mobile Money

1. **Initiation du paiement**
   - L'utilisateur clique sur "Mobile Money" dans `/payment`
   - Saisie du numéro de téléphone
   - Appel de l'API Lengo Pay via la fonction Edge `subscription-payment`
   - Création d'un abonnement avec statut "pending"
   - Création d'un paiement avec statut "pending"

2. **Page d'attente**
   - Redirection vers `/payment-pending?transaction=[pay_id]&plan=[plan_id]&cycle=[cycle]&amount=[amount]`
   - Affichage des instructions de paiement
   - Vérification du statut toutes les 3 secondes
   - Timer de 5 minutes maximum

3. **Confirmation du paiement**
   - L'utilisateur entre son code PIN sur son téléphone
   - Lengo Pay appelle le webhook `lengo-pay-webhook`
   - Le webhook met à jour :
     - Le statut du paiement : "pending" → "completed"
     - Le statut de l'abonnement : "pending" → "active"

4. **Redirection finale**
   - Dès que le statut est "active", redirection automatique vers `/payment-success`
   - Affichage du reçu de paiement

### Flux de Paiement par Carte

1. **Initiation du paiement**
   - L'utilisateur clique sur "Carte bancaire"
   - Appel de l'API Lengo Pay
   - Redirection vers l'URL de paiement Lengo Pay

2. **Page de paiement Lengo Pay**
   - L'utilisateur entre ses informations de carte
   - Confirmation du paiement

3. **Callback**
   - Lengo Pay appelle le webhook
   - Mise à jour automatique du statut
   - Redirection vers PaymentSuccess

## Vérifications à Effectuer

### Pour un nouvel abonnement

1. ✅ Vérifier que l'erreur CORS est résolue
2. ✅ Tester le paiement Mobile Money :
   - La page d'attente s'affiche correctement
   - Les instructions sont claires
   - La vérification du statut fonctionne
   - La redirection automatique se fait après confirmation
3. ✅ Vérifier le statut dans le portail admin :
   - L'abonnement apparaît avec le statut correct
   - Les informations sont complètes (plan, prix, dates)

### Tests à réaliser

1. **Test paiement Mobile Money réussi**
   - Confirmer le paiement → doit rediriger vers PaymentSuccess

2. **Test paiement Mobile Money échoué**
   - Annuler ou rejeter le paiement → doit afficher "Paiement Échoué"

3. **Test timeout**
   - Ne pas confirmer pendant 5 minutes → doit afficher "Délai Expiré"

4. **Test paiement par carte**
   - Doit rediriger vers la page Lengo Pay
   - Après paiement, doit rediriger vers PaymentSuccess

## Notes Importantes

- Le webhook `lengo-pay-webhook` gère automatiquement la mise à jour des statuts
- La page `PaymentPending` ne stocke aucune donnée, elle vérifie uniquement l'état
- Le timeout de 5 minutes évite que les utilisateurs restent bloqués indéfiniment
- Le statut "pending" est normal pour un abonnement en attente de paiement

## Support et Débogage

Si un problème persiste :

1. **Vérifier les logs du webhook**
   - Consulter les logs de la fonction `lengo-pay-webhook`
   - Vérifier si le webhook a été appelé par Lengo Pay

2. **Vérifier la base de données**
   ```sql
   -- Vérifier l'abonnement
   SELECT * FROM company_subscriptions WHERE company_id = '[company_id]';

   -- Vérifier le paiement
   SELECT * FROM subscription_payments WHERE transaction_id = '[pay_id]';
   ```

3. **Tester manuellement**
   - Accéder à `/payment-pending?transaction=[pay_id]&plan=[plan_id]&cycle=monthly&amount=399000`
   - Observer les requêtes dans la console du navigateur

## Prochaines Étapes

- Monitorer les paiements réels
- Collecter les retours utilisateurs
- Optimiser le temps de vérification si nécessaire
- Ajouter des notifications email/SMS pour les paiements confirmés
