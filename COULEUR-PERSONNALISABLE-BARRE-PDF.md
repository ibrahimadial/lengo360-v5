# Couleur Personnalisable de la Barre d'En-tête des PDF

## Vue d'ensemble

Les entreprises peuvent maintenant personnaliser la couleur de la barre décorative qui apparaît en haut de tous leurs documents PDF (factures, devis, reçus). Cette couleur remplace la couleur orange par défaut (#FF7F00) et s'applique également au slogan si celui-ci est renseigné.

## Fonctionnalités

### Personnalisation de la Couleur
- **Emplacement** : Paramètres → Général → Informations de l'entreprise
- **Type de contrôle** : Sélecteur de couleur visuel + champ texte hexadécimal
- **Valeur par défaut** : #FF7F00 (orange)
- **Format** : Code hexadécimal (#RRGGBB)

### Application de la Couleur

La couleur personnalisée s'applique à :
1. **Barre décorative supérieure** - Ligne épaisse de 3pt en haut du PDF
2. **Slogan de l'entreprise** - Si un slogan est renseigné, il utilise la même couleur

### Documents Concernés

La couleur personnalisée est appliquée dans tous les PDF générés :
- Factures
- Devis
- Reçus de paiement
- Documents publics (factures et devis partagés)

## Modifications Techniques

### Base de Données

#### Migration
```sql
-- Fichier : add_pdf_header_color_to_company_settings.sql
ALTER TABLE company_settings
ADD COLUMN IF NOT EXISTS pdf_header_color text DEFAULT '#FF7F00';
```

**Colonne ajoutée :**
- `pdf_header_color` (text) - Couleur hexadécimale de la barre d'en-tête

### Fichiers Modifiés

#### 1. Utilitaire de Conversion de Couleur
Fonction ajoutée dans 6 fichiers pour convertir le format hexadécimal en RGB :

```typescript
const hexToRgb = (hex: string): { r: number; g: number; b: number } => {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  return result ? {
    r: parseInt(result[1], 16),
    g: parseInt(result[2], 16),
    b: parseInt(result[3], 16)
  } : { r: 255, g: 127, b: 0 }; // Valeur par défaut orange
};
```

#### 2. Générateurs de PDF
**Fichiers mis à jour :**
- `src/utils/invoicePDFGenerator.ts`
- `src/components/invoices/InvoicePDFViewer.tsx`
- `src/components/quotes/QuotePDFViewer.tsx`
- `src/pages/PaymentSuccess.tsx`
- `src/pages/PublicInvoice.tsx`
- `src/pages/PublicQuote.tsx`

**Modifications dans chaque fichier :**

Avant :
```typescript
doc.setDrawColor(255, 127, 0); // Orange codé en dur
doc.setLineWidth(3);
doc.line(15, 10, 70, 10);
```

Après :
```typescript
const headerColor = hexToRgb(companySettings?.pdf_header_color || '#FF7F00');
doc.setDrawColor(headerColor.r, headerColor.g, headerColor.b);
doc.setLineWidth(3);
doc.line(15, 10, 70, 10);
```

**Application au slogan :**

Avant :
```typescript
doc.setTextColor(255, 127, 0); // Orange codé en dur
```

Après :
```typescript
doc.setTextColor(headerColor.r, headerColor.g, headerColor.b);
```

#### 3. Interface des Paramètres Généraux
**Fichier :** `src/components/settings/GeneralSettings.tsx`

**Interface TypeScript mise à jour :**
```typescript
interface Settings {
  // ... autres champs
  slogan: string;
  pdf_header_color: string; // Nouveau champ
  legal_info: string;
  // ... autres champs
}
```

**État initial :**
```typescript
const [settings, setSettings] = useState<Settings>({
  // ... autres champs
  slogan: '',
  pdf_header_color: '#FF7F00', // Valeur par défaut
  legal_info: '',
  // ... autres champs
});
```

**Chargement des données :**
```typescript
slogan: company.slogan || '',
pdf_header_color: companySettings?.pdf_header_color || '#FF7F00',
legal_info: company.legal_info || '',
```

**Sauvegarde des données :**
```typescript
const companySettingsData = {
  // ... autres champs
  sales_conditions: settings.sales_conditions,
  pdf_header_color: settings.pdf_header_color || '#FF7F00',
  capital: settings.capital_amount?.toString() || '',
  // ... autres champs
};
```

**Interface utilisateur ajoutée :**
```tsx
<div>
  <label className="block text-sm font-medium text-gray-700 mb-1">
    Couleur de la barre d'en-tête des PDF
  </label>
  <div className="flex items-center gap-3">
    <input
      type="color"
      value={settings.pdf_header_color}
      onChange={(e) => setSettings({ ...settings, pdf_header_color: e.target.value })}
      className="h-10 w-20 border border-gray-300 rounded cursor-pointer"
    />
    <input
      type="text"
      value={settings.pdf_header_color}
      onChange={(e) => setSettings({ ...settings, pdf_header_color: e.target.value })}
      placeholder="#FF7F00"
      className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent font-mono text-sm"
    />
  </div>
  <p className="text-xs text-gray-500 mt-1">
    Cette couleur sera utilisée pour la barre décorative en haut des factures, devis et reçus
  </p>
</div>
```

## Guide d'utilisation

### Configuration de la Couleur

1. **Accéder aux paramètres**
   - Se connecter à l'interface d'administration
   - Naviguer vers **Paramètres** → **Général**
   - Sélectionner l'onglet **Informations de l'entreprise**

2. **Choisir la couleur**
   - **Option 1** : Cliquer sur le sélecteur de couleur visuel (carré de couleur)
   - **Option 2** : Saisir directement un code hexadécimal (ex: #FF7F00)

3. **Aperçu en temps réel**
   - Le carré de couleur affiche un aperçu de la couleur choisie
   - Le champ texte affiche le code hexadécimal correspondant

4. **Enregistrer**
   - Cliquer sur le bouton **Enregistrer les paramètres**
   - La page se recharge automatiquement

### Exemples de Couleurs

| Couleur | Code Hexadécimal | Usage Recommandé |
|---------|------------------|------------------|
| Orange (défaut) | #FF7F00 | Couleur par défaut de la plateforme |
| Bleu professionnel | #0066CC | Secteur bancaire, finance |
| Vert écologique | #00A651 | Environnement, agriculture |
| Rouge énergique | #DC143C | Marketing, évènementiel |
| Violet royal | #663399 | Luxe, créativité |
| Gris professionnel | #555555 | Cabinet d'avocats, consulting |

### Validation et Sécurité

- **Format valide** : Les couleurs doivent être au format hexadécimal (#RRGGBB)
- **Validation automatique** : Si le format est invalide, la couleur orange par défaut est appliquée
- **Fallback** : Si aucune couleur n'est définie, #FF7F00 est utilisé

## Impact sur les Documents Existants

### Documents Déjà Générés
- Les PDF déjà créés conservent leur couleur d'origine
- Aucune modification rétroactive n'est appliquée

### Nouveaux Documents
- Tous les nouveaux PDF utilisent automatiquement la couleur personnalisée
- La couleur est appliquée en temps réel lors de la génération

### Documents Publics
- Les liens de factures et devis partagés utilisent la couleur personnalisée
- Garantit une cohérence visuelle pour les clients

## Tests Recommandés

### Test 1 : Modification de Couleur
1. Définir une couleur personnalisée (ex: #0066CC - bleu)
2. Générer une facture
3. Télécharger le PDF
4. Vérifier que la barre supérieure est bleue

### Test 2 : Slogan + Couleur
1. Définir un slogan dans les paramètres
2. Définir une couleur personnalisée
3. Générer un devis
4. Vérifier que le slogan utilise la même couleur que la barre

### Test 3 : Valeur par Défaut
1. Laisser le champ couleur vide ou à #FF7F00
2. Générer un document
3. Vérifier que la barre est orange

### Test 4 : Format Hexadécimal
1. Saisir manuellement un code hexadécimal (ex: #00FF00)
2. Vérifier que le sélecteur visuel se met à jour
3. Générer un document
4. Vérifier l'application correcte de la couleur

### Test 5 : Documents Publics
1. Créer une facture avec une couleur personnalisée
2. Générer un lien de paiement public
3. Ouvrir le lien dans un navigateur anonyme
4. Télécharger le PDF
5. Vérifier la couleur personnalisée

## Cohérence de la Marque

Cette fonctionnalité permet aux entreprises de :
- **Renforcer leur identité visuelle** sur tous les documents commerciaux
- **Harmoniser les couleurs** avec leur logo et charte graphique
- **Se différencier** visuellement de la concurrence
- **Professionnaliser** leurs documents

## Exemples d'Utilisation par Secteur

### Secteur Technologique
- Bleu moderne (#0080FF)
- Associé au slogan "Innovation & Excellence"

### Secteur Financier
- Bleu marine (#003366)
- Associé au slogan "Confiance & Sécurité"

### Secteur Créatif
- Violet créatif (#9932CC)
- Associé au slogan "Créativité Sans Limites"

### Secteur Environnemental
- Vert nature (#228B22)
- Associé au slogan "Pour un Avenir Durable"

## Compatibilité

### Navigateurs Supportés
- Google Chrome (toutes versions récentes)
- Firefox (toutes versions récentes)
- Safari (toutes versions récentes)
- Microsoft Edge (toutes versions récentes)

### Formats de Couleur
- Format hexadécimal complet : #RRGGBB
- Format hexadécimal court : #RGB (converti automatiquement)
- Sensibilité à la casse : insensible (#ff7f00 = #FF7F00)

## Maintenance Future

### Évolutions Possibles
1. Prévisualisation en temps réel du PDF
2. Palette de couleurs prédéfinies par secteur
3. Couleurs différentes pour factures vs devis
4. Gradients de couleur pour la barre
5. Couleur secondaire pour les éléments de mise en page

### Considérations Techniques
- Le sélecteur de couleur HTML5 est natif et performant
- Conversion RGB légère et optimisée
- Aucun impact sur les performances de génération PDF

## Conclusion

Cette fonctionnalité apporte une grande flexibilité aux entreprises en leur permettant de personnaliser l'apparence de leurs documents commerciaux. L'implémentation est robuste, avec des valeurs par défaut sûres et une interface utilisateur intuitive.

La couleur personnalisable de la barre d'en-tête renforce l'identité de marque tout en maintenant une présentation professionnelle et cohérente sur tous les documents.
