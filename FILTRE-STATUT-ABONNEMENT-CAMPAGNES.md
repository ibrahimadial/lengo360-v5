# Filtre par Statut d'Abonnement - Campagnes de Communication

## Date: 18 Février 2026

## Objectif
Ajouter un filtre par statut d'abonnement (actif/expiré) dans la section "Destinataires" de l'onglet "Nouvelle campagne" du module Communication du portail administrateur.

## Modifications Apportées

### 1. Interface TypeScript (`CommunicationManager.tsx`)

#### a) Interface `Company`
Ajout du champ `subscription_status`:
```typescript
interface Company {
  // ... autres champs
  subscription_status?: 'active' | 'expired' | 'pending' | null;
  // ...
}
```

#### b) Interface `SegmentationFilters`
Ajout du filtre `subscriptionStatus`:
```typescript
interface SegmentationFilters {
  // ... autres filtres
  subscriptionStatus: string[];
  // ...
}
```

#### c) State `filters`
Initialisation avec le nouveau filtre:
```typescript
const [filters, setFilters] = useState<SegmentationFilters>({
  // ... autres filtres
  subscriptionStatus: [],
  // ...
});
```

### 2. Logique de Filtrage

#### a) Fonction `applyFilters`
Ajout de la logique de filtrage par statut d'abonnement:
```typescript
if (filters?.subscriptionStatus?.length > 0) {
  filtered = filtered.filter(c =>
    filters.subscriptionStatus.includes(c.subscription_status || '')
  );
}
```

#### b) Fonction `loadCompanies`
Utilisation directe du champ `subscription_status` retourné par l'Edge Function:
```typescript
subscription_status: company.subscription_status === 'none' ? null : company.subscription_status
```

### 3. Interface Utilisateur

#### Section Destinataires - Nouveau Filtre
Ajout d'un champ de sélection à côté du filtre "Filtrer par pays":

```tsx
<div className="grid grid-cols-2 gap-3">
  <div>
    <label className="block text-sm font-medium text-gray-700 mb-2">
      <Filter size={14} className="inline mr-1" />
      Filtrer par pays
    </label>
    <select>...</select>
  </div>

  <div>
    <label className="block text-sm font-medium text-gray-700 mb-2">
      <Filter size={14} className="inline mr-1" />
      Statut d'abonnement
    </label>
    <select
      value={filters.subscriptionStatus[0] || ''}
      onChange={(e) => setFilters(prev => ({
        ...prev,
        subscriptionStatus: e.target.value ? [e.target.value] : []
      }))}
      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent text-sm"
    >
      <option value="">Tous les statuts</option>
      <option value="active">Actif</option>
      <option value="expired">Expiré</option>
      <option value="pending">En attente</option>
    </select>
  </div>
</div>
```

## Edge Function Backend

L'Edge Function `portal-admin-companies` retourne déjà le statut d'abonnement dans le champ `subscription_status` avec les valeurs possibles:
- `'active'` - Abonnement actif
- `'expired'` - Abonnement expiré
- `'pending'` - Abonnement en attente
- `'none'` - Aucun abonnement (converti en `null` dans le frontend)

## Fonctionnement

1. **Chargement des données**: Les entreprises sont chargées avec leur statut d'abonnement via l'Edge Function
2. **Application du filtre**: Quand l'utilisateur sélectionne un statut, seules les entreprises correspondantes sont affichées
3. **Combinaison de filtres**: Le filtre par statut peut être combiné avec les autres filtres (pays, secteur, etc.)
4. **Sélection**: L'utilisateur peut ensuite sélectionner les entreprises filtrées pour l'envoi de la campagne

## Statuts Disponibles

| Valeur | Label | Description |
|--------|-------|-------------|
| `active` | Actif | Entreprises avec abonnement actif |
| `expired` | Expiré | Entreprises avec abonnement expiré |
| `pending` | En attente | Entreprises avec abonnement en attente de paiement |
| (vide) | Tous les statuts | Affiche toutes les entreprises sans filtre |

## Tests Recommandés

1. ✅ Vérifier que le filtre affiche correctement les entreprises actives
2. ✅ Vérifier que le filtre affiche correctement les entreprises expirées
3. ✅ Tester la combinaison avec le filtre par pays
4. ✅ Vérifier que "Tous les statuts" affiche toutes les entreprises
5. ✅ Tester la sélection d'entreprises après filtrage

## Build Status

✅ **Build réussi** - Aucune erreur de compilation
- Temps de build: 1m 35s
- Tous les chunks générés correctement
- Aucune erreur TypeScript

## Fichiers Modifiés

- `src/components/platform/CommunicationManager.tsx`

## Bénéfices

1. **Ciblage précis**: Les administrateurs peuvent cibler spécifiquement les entreprises avec abonnement actif ou expiré
2. **Campagnes de réactivation**: Permet d'envoyer des campagnes spécifiques aux entreprises expirées
3. **Flexibilité**: Combinaison possible avec d'autres filtres pour un ciblage ultra-précis
4. **UX cohérente**: Interface alignée avec les autres filtres existants
