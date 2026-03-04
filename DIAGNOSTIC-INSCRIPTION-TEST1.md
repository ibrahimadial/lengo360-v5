# Diagnostic - Inscription test1@lengo360.com

## ✅ État de la base de données

### Email disponible
- ✅ L'email **test1@lengo360.com** n'existe PAS dans la base
- ✅ Aucune tentative d'inscription en cours
- ✅ Le compte peut être créé

### Configuration système
- ✅ 4 pays actifs : Guinée (défaut), Côte d'Ivoire, Maroc, Sénégal
- ✅ 3 plans d'abonnement : Connect (99k GNF), Business (179k GNF), Premium (499k GNF)
- ✅ Type d'activité "Produit et Service" = `both` dans le code

## 🔍 Points à vérifier

### 1. Console du navigateur (F12)
Ouvrez la console du navigateur (F12) et vérifiez s'il y a des erreurs JavaScript.

**Erreurs courantes :**
- Erreur CORS
- Erreur de réseau
- Erreur de validation de formulaire

### 2. Formulaire d'inscription

**Étapes du formulaire :**
- **Étape 1 :** Nom entreprise, secteur, pays
- **Étape 2 :** Civilité, prénom, nom, email, téléphone
- **Étape 3 :** Mot de passe (12+ caractères avec majuscule, minuscule, chiffre, caractère spécial)

**Type d'activité :**
Dans le code, "Produit et Service" correspond à la valeur `both`

### 3. Sélection du plan d'abonnement

⚠️ **IMPORTANT** : Vous **DEVEZ** sélectionner un plan d'abonnement avant de pouvoir vous inscrire.

Le code vérifie explicitement :
```javascript
if (!selectedPlanId) {
  setError('Vous devez sélectionner un plan d\'abonnement pour vous inscrire');
  return;
}
```

**Plans disponibles :**
- Connect : 99 000 GNF/mois
- Business : 179 000 GNF/mois
- Premium : 499 000 GNF/mois

### 4. Validation du mot de passe

Le mot de passe doit respecter ces critères :
- ✅ Au moins **12 caractères**
- ✅ Au moins **1 majuscule** (A-Z)
- ✅ Au moins **1 minuscule** (a-z)
- ✅ Au moins **1 chiffre** (0-9)
- ✅ Au moins **1 caractère spécial** (!@#$%^&*(),.?":{}|<>)

**Exemple de mot de passe valide :**
```
Test@123456789
```

## 🎯 Actions à effectuer

### Test complet pas à pas

1. **Ouvrir la console (F12)** avant de commencer

2. **Remplir l'étape 1 :**
   - Nom entreprise : Ma Société Test
   - Secteur : Commerce et Distribution
   - Pays : Guinée
   - Adresse : (optionnel)

3. **Remplir l'étape 2 :**
   - Civilité : M.
   - Prénom : Test
   - Nom : Lengo
   - Email : test1@lengo360.com
   - Téléphone : 621234567
   - Type d'activité : **Produit et Service**

4. **Remplir l'étape 3 :**
   - Mot de passe : Test@123456789
   - Confirmation : Test@123456789

5. **SÉLECTIONNER UN PLAN** (étape souvent oubliée)
   - Cliquez sur l'un des 3 plans disponibles
   - Le plan doit être surligné/sélectionné

6. **Cliquer sur "Créer mon compte"**

## 📝 Erreurs possibles et solutions

### "Vous devez sélectionner un plan d'abonnement"
➡️ **Solution :** Cliquez sur l'un des 3 plans avant de soumettre

### "Le mot de passe doit contenir au moins 12 caractères"
➡️ **Solution :** Utilisez un mot de passe plus long avec complexité

### "Cet email est déjà utilisé"
➡️ **Solution :** L'email existe vraiment, utilisez un autre email ou connectez-vous

### Erreur réseau / timeout
➡️ **Solution :** Vérifiez votre connexion Internet et les variables d'environnement

## 🔧 Test manuel SQL

Si vous voulez tester directement dans la base :

```sql
-- Vérifier si l'email est disponible
SELECT check_and_cleanup_before_registration('test1@lengo360.com');

-- Résultat attendu :
-- {"success": true, "action": "available", "message": "Email disponible"}
```

## 📞 Besoin d'aide ?

Si le problème persiste :
1. Copiez le message d'erreur exact
2. Copiez les erreurs de la console (F12)
3. Indiquez à quelle étape exacte vous bloquez
