# Fix Permissions Comptabilité - Mapping des Sous-Items

## Problème Identifié

Lorsqu'un utilisateur (ex: Mariam Bah - RH) se voyait attribuer la permission "Comptable" (module `accounting`), le menu "Comptabilité" ne s'affichait pas dans l'application.

## Cause du Problème

Le système de permissions fonctionnait correctement en base de données :
- ✅ Les permissions étaient bien enregistrées dans `role_permissions`
- ✅ Le module `accounting` était correctement assigné au rôle
- ✅ Le hook `usePermissions` fonctionnait correctement

**MAIS** : Les sous-items du menu "Comptabilité" n'étaient PAS mappés vers le module `accounting` dans la fonction `getModuleNameForMenuItem()`.

### Mapping Manquant

Le menu "Comptabilité" contient les sous-items suivants :
- Tableau de bord Compta
- Plan comptable
- Écritures comptables
- Grand livre
- Balance
- Budget
- Banque Locale
- Caisse Interne
- Virement Interne
- Paiement par virement
- Bordereaux de remise
- Dépenses / jour
- Charges fiscales
- États financiers
- Analytique avancée
- Aide à la décision
- Automatisation intelligente
- TVA
- Paiement divers

Aucun de ces items n'était mappé vers le module `accounting`, donc le système ne pouvait pas vérifier les permissions correctement.

## Solution Appliquée

Ajout du mapping complet dans `src/pages/DashboardApp.tsx` :

```typescript
const moduleMap: { [key: string]: string } = {
  // ... autres mappings ...
  'comptabilite': 'accounting',
  'Tableau de bord Compta': 'accounting',
  'Plan comptable': 'accounting',
  'Écritures comptables': 'accounting',
  'Grand livre': 'accounting',
  'Balance': 'accounting',
  'Budget': 'accounting',
  'Banque Locale': 'accounting',
  'Caisse Interne': 'accounting',
  'Virement Interne': 'accounting',
  'Paiement par virement': 'accounting',
  'Bordereaux de remise': 'accounting',
  'Dépenses / jour': 'accounting',
  'Charges fiscales': 'accounting',
  'États financiers': 'accounting',
  'Analytique avancée': 'accounting',
  'Aide à la décision': 'accounting',
  'Automatisation intelligente': 'accounting',
  'TVA': 'accounting',
  'Paiement divers': 'accounting',
  // ...
};
```

## Corrections Supplémentaires

Pendant la correction, d'autres mappings manquants ont été ajoutés :

### Règlements
```typescript
'Règlements client': 'payments',
'Statistiques Règlements': 'payments',
```

### Factures Fournisseurs
```typescript
'Liste des factures': 'suppliers',
```

### Statistiques
```typescript
'statistique': 'dashboard',
```

## Comment le Système Fonctionne

1. **Lecture du menu** : L'application lit les items du menu (ex: "Comptabilité")
2. **Vérification des sous-items** : Pour chaque sous-item (ex: "Plan comptable")
3. **Mapping vers module** : La fonction `getModuleNameForMenuItem()` convertit le nom vers le module (ex: "Plan comptable" → "accounting")
4. **Vérification des permissions** : Le hook `usePermissions` vérifie si l'utilisateur a accès au module
5. **Affichage** : Si au moins un sous-item est accessible, le menu parent s'affiche

## Résultat

✅ Le menu "Comptabilité" s'affiche maintenant correctement pour tous les utilisateurs ayant la permission sur le module `accounting`
✅ Les sous-items sont correctement filtrés selon les permissions
✅ Le système de permissions fonctionne de manière cohérente

## Test de Vérification

Pour vérifier que les permissions fonctionnent :

```sql
-- Vérifier les permissions d'un rôle
SELECT
  r.name as role_name,
  m.name as module_name,
  rp.can_view,
  rp.can_create,
  rp.can_edit,
  rp.can_delete
FROM role_permissions rp
JOIN roles r ON rp.role_id = r.id
JOIN modules m ON rp.module_id = m.id
WHERE r.name = 'Responsable RH'
AND m.name = 'accounting';
```

## Date de Correction

23 février 2026
