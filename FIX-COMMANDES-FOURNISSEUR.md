# Corrections : Commandes Fournisseur

## Problèmes identifiés et corrigés

### 1. Articles de la Commande prédéfinis

**Problème** : Lors de la création d'une nouvelle commande fournisseur, un article vide était automatiquement créé et prérempli avec un type par défaut, obligeant l'utilisateur à le supprimer ou le modifier.

**Solution** : Suppression de l'initialisation automatique d'un article vide. Maintenant :
- La liste des articles est vide au chargement
- L'utilisateur doit cliquer sur le bouton "Ajouter un article" pour commencer
- Plus propre et plus intuitif

**Fichier modifié** : `src/components/orders/OrderForm.tsx`

**Code retiré** :
```typescript
// Ancien code qui créait automatiquement un article vide
useEffect(() => {
  if (items.length === 0 && !order) {
    const defaultType = hasServices() && !hasProducts() ? 'service' : 'product';
    setItems([{
      item_type: defaultType,
      name: '',
      description: '',
      quantity: 1,
      unit_price: 0,
      tax_rate: 18,
      discount_rate: 0,
      total: 0,
      order_index: 0,
      is_custom: false,
      product_id: ''
    }]);
  }
}, [order, hasProducts, hasServices, items]);
```

### 2. Champ "Bon de commande client" sur commandes fournisseur

**Problème** : Le champ permettant d'uploader un "Bon de commande client" s'affichait pour tous les types de commandes, y compris les commandes fournisseur. Ce champ n'a de sens que pour les commandes client (internal).

**Solution** : Ajout d'une condition pour n'afficher ce champ que pour les commandes internes (client) :
- Le champ est maintenant masqué pour `orderType === 'supplier'`
- Le champ s'affiche uniquement pour `orderType === 'internal'`
- Les fichiers uploadés ne sont pas sauvegardés pour les commandes fournisseur

**Fichier modifié** : `src/components/orders/OrderForm.tsx`

**Changements** :

1. Affichage conditionnel du champ upload :
```typescript
{/* Bon de commande client - uniquement pour les commandes internes (client) */}
{orderType === 'internal' && (
  <div>
    <label className="block text-sm font-semibold text-gray-700 mb-2">
      Bon de commande client
    </label>
    {/* ... reste du code de l'upload ... */}
  </div>
)}
```

2. Sauvegarde conditionnelle dans la base de données :
```typescript
const orderData = {
  ...formData,
  // ... autres champs ...
  purchase_order_file: orderType === 'internal' ? (purchaseOrderFile || null) : null,
  purchase_order_filename: orderType === 'internal' ? (purchaseOrderFilename || null) : null,
  created_by: user?.id
};
```

## Impact

### Commandes Client (Internal)
- ✅ Aucun changement
- ✅ Le champ "Bon de commande client" est toujours disponible
- ✅ Les fichiers peuvent être uploadés normalement

### Commandes Fournisseur (Supplier)
- ✅ Pas d'article prédéfini au chargement
- ✅ Le champ "Bon de commande client" n'apparaît plus
- ✅ Interface plus claire et adaptée au contexte fournisseur

## Flux utilisateur amélioré

### Avant
1. Ouvrir le formulaire de commande fournisseur
2. Voir un article vide déjà créé avec un type par défaut
3. Voir le champ "Bon de commande client" (qui n'a pas de sens ici)
4. Devoir supprimer ou modifier l'article prédéfini
5. Confusion sur l'utilité du bon de commande client

### Après
1. Ouvrir le formulaire de commande fournisseur
2. Voir une liste d'articles vide
3. Pas de champ "Bon de commande client" visible
4. Cliquer sur "Ajouter un article" pour commencer
5. Interface claire et adaptée au contexte fournisseur

## Validation

La validation existante reste en place :
- Au moins un article valide doit être ajouté avant de pouvoir sauvegarder
- Message d'erreur clair : "Veuillez ajouter au moins un article à la commande"

## Tests recommandés

1. **Créer une commande client** :
   - ✅ Vérifier que le champ "Bon de commande client" est visible
   - ✅ Uploader un fichier et vérifier qu'il est sauvegardé
   - ✅ Vérifier que la liste d'articles est vide au départ

2. **Créer une commande fournisseur** :
   - ✅ Vérifier que le champ "Bon de commande client" n'est PAS visible
   - ✅ Vérifier que la liste d'articles est vide au départ
   - ✅ Ajouter des articles manuellement avec le bouton "Ajouter un article"

3. **Modifier une commande existante** :
   - ✅ Commande client : vérifier que le bon de commande est toujours là
   - ✅ Commande fournisseur : vérifier que le champ reste masqué

## Compatibilité

✅ Aucun changement de structure de base de données
✅ Les commandes existantes ne sont pas affectées
✅ Compatibilité totale avec les données existantes

### 3. Saisie libre des articles pour les commandes fournisseur

**Problème** : Les articles des commandes fournisseur étaient liés aux produits/services déjà présents dans le système, alors que les achats fournisseur peuvent être des articles différents de ceux vendus.

**Solution** : Pour les commandes fournisseur uniquement, les articles sont maintenant en saisie libre :
- Choix du type (Produit ou Service) toujours disponible
- Saisie libre du nom de l'article (pas de sélection depuis une liste)
- Les articles sont indépendants du catalogue produits/services de l'entreprise
- Permet de commander des articles spécifiques aux fournisseurs

**Fichier modifié** : `src/components/orders/OrderForm.tsx`

**Comportement par type de commande** :

#### Commande Client (Internal)
- Type : Sélection limitée aux modules activés (Produits/Services)
- Article : Sélection obligatoire depuis la liste des produits/services existants
- Les informations (prix, TVA, etc.) sont pré-remplies depuis la fiche produit/service

#### Commande Fournisseur (Supplier)
- Type : Choix libre entre Produit et Service (toujours les deux options disponibles)
- Article : **Saisie libre du nom** (champ texte)
- Description, prix, TVA : Saisie manuelle complète
- Articles indépendants du catalogue interne

**Code ajouté** :
```typescript
{orderType === 'supplier' ? (
  // Saisie libre pour les commandes fournisseur
  <input
    type="text"
    required
    value={item.name}
    onChange={(e) => updateItemTotal(index, {
      name: e.target.value,
      product_id: '',
      is_custom: true
    })}
    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
    placeholder={`Nom du ${item.item_type === 'product' ? 'produit' : 'service'}`}
  />
) : (
  // Sélection depuis la liste pour les commandes client
  <select
    required
    value={item.product_id || ''}
    onChange={(e) => handleProductSelect(index, e.target.value)}
    className="flex-1 px-3 py-2 border border-gray-300 rounded-lg text-sm"
  >
    <option value="">Sélectionner...</option>
    {products
      .filter(p => p.type === item.item_type)
      .map((product) => (
        <option key={product.id} value={product.id}>
          {product.code ? `[${product.code}] ` : ''}{product.name}
        </option>
      ))}
  </select>
)}
```

### 4. Correction de l'erreur "customer_id violates not-null constraint"

**Problème** : Lors de l'enregistrement d'une commande fournisseur, une erreur SQL se produisait :
```
null value in column "customer_id" of relation "orders" violates not-null constraint
```

**Cause** :
1. La migration consolidée `20251221181101_01_business_modules.sql` avait défini `customer_id` comme `NOT NULL`
2. Le code essayait de supprimer `customer_id` avec `delete`, mais cela ne fonctionnait pas correctement
3. Les commandes fournisseur ne nécessitent pas de `customer_id` (elles ont un `supplier_id`)

**Solution appliquée** :

#### Migration de base de données
Créé la migration `fix_orders_customer_id_nullable_for_supplier.sql` :
- Modifie `customer_id` pour permettre les valeurs NULL
- Ajoute une contrainte de validation intelligente :
  - Si `order_type = 'internal'` → `customer_id` obligatoire
  - Si `order_type = 'supplier'` → `supplier_id` obligatoire

```sql
ALTER TABLE orders
ALTER COLUMN customer_id DROP NOT NULL;

ALTER TABLE orders ADD CONSTRAINT check_order_entity CHECK (
  (order_type = 'internal' AND customer_id IS NOT NULL) OR
  (order_type = 'supplier' AND supplier_id IS NOT NULL)
);
```

#### Modification du code
Fichier : `src/components/orders/OrderForm.tsx`

**Ancien code** (problématique) :
```typescript
const orderData = {
  ...formData,  // Copie customer_id: ''
  // ...
};

if (orderType === 'internal') {
  delete (orderData as any).supplier_id;
} else {
  delete (orderData as any).customer_id;  // Ne fonctionnait pas
}
```

**Nouveau code** (corrigé) :
```typescript
const orderData: any = {
  // Construction manuelle sans customer_id/supplier_id
  title: formData.title,
  description: formData.description,
  // ... tous les champs nécessaires
};

// Ajout conditionnel selon le type
if (orderType === 'internal') {
  orderData.customer_id = formData.customer_id || null;
} else {
  orderData.supplier_id = formData.supplier_id || null;
}
```

**Fichiers modifiés** :
- `src/components/orders/OrderForm.tsx` - Fonction `handleSubmit`
- `supabase/migrations/[timestamp]_fix_orders_customer_id_nullable_for_supplier.sql`

**Avantages** :
- Plus d'erreur lors de la création de commandes fournisseur
- Validation au niveau base de données (garantit l'intégrité des données)
- Code plus propre et explicite
- Fonctionne correctement pour les deux types de commandes

## Récapitulatif des différences

| Fonctionnalité | Commande Client | Commande Fournisseur |
|----------------|-----------------|----------------------|
| Articles prédéfinis au chargement | ❌ Non | ❌ Non |
| Champ "Bon de commande client" | ✅ Visible | ❌ Masqué |
| Type d'article | Selon modules activés | Toujours Produit ET Service |
| Saisie article | Liste déroulante | **Saisie libre** |
| Liaison aux produits internes | ✅ Oui | ❌ Non (indépendant) |
| Champ requis | customer_id | supplier_id |
| Enregistrement | ✅ Fonctionne | ✅ **Fonctionne** (corrigé) |

Date de correction : 05 février 2026
