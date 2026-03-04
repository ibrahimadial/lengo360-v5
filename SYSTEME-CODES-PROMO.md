# Système de Codes Promo pour Abonnements

## Vue d'ensemble

Système complet de gestion de codes promotionnels pour les abonnements et réabonnements, permettant d'inciter les entreprises à continuer d'utiliser Lengo 360.

## Fonctionnalités

### 1. Types de réductions
- **Pourcentage** : Réduction en % du montant (ex: 20% de réduction)
- **Montant fixe** : Réduction d'un montant fixe (ex: 10 000 GNF)

### 2. Paramètres de validité
- **Période de validité** : Date de début et de fin
- **Nombre d'utilisations** : Limite globale d'utilisation (optionnel)
- **Montant minimum** : Montant minimum d'achat requis
- **Plans applicables** : Restriction à certains plans ou tous les plans

### 3. Types d'utilisation
- **Nouveaux abonnements** : Pour les premières souscriptions
- **Réabonnements** : Pour la fidélisation des clients existants
- **Les deux** : Code valide pour tous les types

### 4. Sécurité et validation
- Un code ne peut être utilisé qu'une fois par entreprise
- Vérification de l'expiration automatique
- Vérification du nombre maximum d'utilisations
- Validation du montant minimum
- Validation du plan concerné

## Base de données

### Table `promo_codes`
```sql
- id (uuid)
- code (text, unique) - Code promo en majuscules
- description (text) - Description du code
- discount_type (text) - 'percentage' ou 'fixed_amount'
- discount_value (numeric) - Valeur de la réduction
- valid_from (timestamptz) - Date de début
- valid_until (timestamptz) - Date de fin
- max_uses (integer) - Nombre max d'utilisations (null = illimité)
- current_uses (integer) - Nombre d'utilisations actuelles
- min_purchase_amount (numeric) - Montant minimum requis
- applicable_plans (uuid[]) - Plans concernés (null = tous)
- is_active (boolean) - Statut actif/inactif
- is_for_renewal (boolean) - Pour les réabonnements
- is_for_new_subscription (boolean) - Pour les nouveaux abonnements
```

### Table `promo_code_usage`
```sql
- id (uuid)
- promo_code_id (uuid) - Référence au code promo
- company_id (uuid) - Entreprise qui a utilisé le code
- subscription_payment_id (uuid) - Paiement concerné
- original_amount (numeric) - Montant original
- discount_amount (numeric) - Réduction appliquée
- final_amount (numeric) - Montant final
- used_at (timestamptz) - Date d'utilisation
```

## Fonctions PostgreSQL

### `validate_promo_code()`
Valide un code promo sans l'appliquer
```sql
SELECT validate_promo_code(
  'WELCOME2026',        -- code
  company_id,           -- company_id
  plan_id,              -- plan_id
  100000,               -- amount
  false                 -- is_renewal
);
```

Retourne :
```json
{
  "valid": true,
  "promo_code_id": "...",
  "original_amount": 100000,
  "discount_amount": 20000,
  "final_amount": 80000,
  "discount_type": "percentage",
  "discount_value": 20,
  "description": "Bienvenue ! 20% de réduction"
}
```

### `apply_promo_code()`
Applique un code promo et enregistre l'utilisation
```sql
SELECT apply_promo_code(
  'WELCOME2026',        -- code
  company_id,           -- company_id
  plan_id,              -- plan_id
  100000,               -- amount
  payment_id,           -- subscription_payment_id (optionnel)
  false                 -- is_renewal
);
```

## Edge Functions

### `validate-promo-code`
**Endpoint** : `/functions/v1/validate-promo-code`
**Méthode** : POST
**Auth** : Requise

**Body** :
```json
{
  "code": "WELCOME2026",
  "company_id": "uuid",
  "plan_id": "uuid",
  "amount": 100000,
  "is_renewal": false
}
```

**Réponse** :
```json
{
  "valid": true,
  "original_amount": 100000,
  "discount_amount": 20000,
  "final_amount": 80000,
  "discount_type": "percentage",
  "discount_value": 20,
  "description": "Bienvenue ! 20% de réduction"
}
```

### `apply-promo-code`
**Endpoint** : `/functions/v1/apply-promo-code`
**Méthode** : POST
**Auth** : Requise

**Body** :
```json
{
  "code": "WELCOME2026",
  "company_id": "uuid",
  "plan_id": "uuid",
  "amount": 100000,
  "subscription_payment_id": "uuid",
  "is_renewal": false
}
```

## Interface Portail Admin

### Accès
**Portail Admin** > **Finance** > **Codes Promo**

### Fonctionnalités
1. **Création de codes promo**
   - Définition du code (majuscules)
   - Type et valeur de réduction
   - Période de validité
   - Limites d'utilisation
   - Restrictions (plans, montant minimum)
   - Type d'abonnement (nouveau/renouvellement)

2. **Gestion des codes**
   - Activation/Désactivation
   - Modification
   - Suppression
   - Copie du code

3. **Statistiques**
   - Total des codes
   - Codes actifs
   - Codes expirés
   - Total des utilisations

4. **Historique d'utilisation**
   - Liste des entreprises ayant utilisé le code
   - Montants originaux et réduits
   - Dates d'utilisation

### Filtres disponibles
- Recherche par code ou description
- Filtrage par statut (tous, actifs, inactifs, expirés)

## Codes promo d'exemple

### WELCOME2026
- **Type** : Pourcentage (20%)
- **Usage** : Nouveaux abonnements uniquement
- **Validité** : 6 mois
- **Description** : Bienvenue ! 20% de réduction sur votre premier abonnement

### FIDELITE50
- **Type** : Pourcentage (50%)
- **Usage** : Réabonnements uniquement
- **Validité** : 1 an
- **Limites** : 100 utilisations maximum
- **Description** : Fidélité récompensée - 50% sur votre réabonnement

### PROMO10K
- **Type** : Montant fixe (10 000 GNF)
- **Usage** : Nouveaux abonnements et réabonnements
- **Validité** : 3 mois
- **Limites** : 50 utilisations maximum
- **Description** : Réduction de 10 000 GNF sur tout abonnement

## Utilisation côté frontend

### Exemple d'intégration dans le processus de paiement

```typescript
// Valider le code promo
const validatePromoCode = async (code: string, planId: string, amount: number, isRenewal: boolean) => {
  const { data: { user } } = await supabase.auth.getUser();

  const response = await fetch(`${supabaseUrl}/functions/v1/validate-promo-code`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${session?.access_token}`
    },
    body: JSON.stringify({
      code,
      company_id: user?.user_metadata?.company_id,
      plan_id: planId,
      amount,
      is_renewal: isRenewal
    })
  });

  return await response.json();
};

// Appliquer le code promo lors du paiement
const applyPromoCode = async (code: string, planId: string, amount: number, paymentId: string) => {
  const { data: { user } } = await supabase.auth.getUser();

  const response = await fetch(`${supabaseUrl}/functions/v1/apply-promo-code`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${session?.access_token}`
    },
    body: JSON.stringify({
      code,
      company_id: user?.user_metadata?.company_id,
      plan_id: planId,
      amount,
      subscription_payment_id: paymentId,
      is_renewal: false
    })
  });

  return await response.json();
};
```

## Messages d'erreur

- **Code invalide ou expiré** : Le code n'existe pas ou la période de validité est dépassée
- **Code non valide pour les réabonnements** : Code réservé aux nouveaux abonnements
- **Code non valide pour les nouveaux abonnements** : Code réservé aux réabonnements
- **Montant minimum requis** : Le montant de l'abonnement est inférieur au minimum
- **Code non valide pour ce plan** : Le plan n'est pas dans la liste des plans applicables
- **Limite d'utilisation atteinte** : Le nombre maximum d'utilisations est atteint
- **Code déjà utilisé** : L'entreprise a déjà utilisé ce code

## Avantages du système

1. **Flexibilité**
   - Codes pour différentes stratégies marketing
   - Personnalisation des réductions
   - Ciblage par type d'abonnement

2. **Fidélisation**
   - Incitation au réabonnement
   - Récompense de la fidélité
   - Offres spéciales personnalisées

3. **Contrôle**
   - Limitation des utilisations
   - Période de validité
   - Montant minimum
   - Restriction par plan

4. **Traçabilité**
   - Historique complet d'utilisation
   - Statistiques détaillées
   - Analyse de performance

5. **Sécurité**
   - Une utilisation par entreprise
   - Validation stricte
   - Protection contre les abus

## Migration déployée

**Fichier** : `create_promo_codes_system.sql`
- Tables créées et indexées
- Fonctions de validation et d'application
- Codes promo d'exemple insérés
- Triggers pour la mise à jour automatique
