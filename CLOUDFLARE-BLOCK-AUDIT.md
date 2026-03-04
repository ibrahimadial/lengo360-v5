# 🔒 Audit Cloudflare - Blocage de Lengo360.com

## 🚨 Problème Identifié

**Symptôme** : Blocage Cloudflare lors de l'accès à lengo360.com en production
**Message d'erreur** : "Sorry, you have been blocked - You are unable to access lengo360.com"

## 🎯 Causes Identifiées

### 1. **Détection IP agressive au chargement de la page** ⚠️ CRITIQUE

**Fichier** : `src/hooks/useVisitorCurrency.ts`

Le hook `useVisitorCurrency` est appelé automatiquement sur **TOUTES les pages publiques** et fait :

```typescript
// Ligne 106-123 : Appels vers des APIs externes de géolocalisation
const response = await fetch(`https://ipapi.co/json/?key=${settings.ipapi_api_key}`);
// Si échec, fallback vers :
const response = await fetch('https://ipapi.co/json/');
// Si échec encore, fallback vers :
const response = await fetch('https://api.country.is/');
```

**Pourquoi Cloudflare bloque** :
- ✅ **Pattern de bot détecté** : Les bots font souvent des requêtes de géolocalisation IP
- ✅ **Requêtes externes suspectes** : Appels vers `ipapi.co` et `api.country.is` depuis le navigateur
- ✅ **Headers manquants/suspects** : Les fetch() depuis le navigateur n'ont pas tous les headers standards
- ✅ **Trop de requêtes externes** : 2-3 appels possibles par visite si les premiers échouent

### 2. **Surcharge de requêtes Supabase au démarrage** ⚠️ MOYEN

**Fichier** : `src/components/landing/Header.tsx` (lignes 36-38)

À chaque chargement de page, le Header fait **3 requêtes simultanées** :
```typescript
loadDefaultPlan();           // Requête 1 : subscription_plans
loadPlatformSettings();      // Requête 2 : platform_settings
loadActiveCurrencies();      // Requête 3 : active_countries
```

Plus la requête du hook `useVisitorCurrency` :
```typescript
// Requête 4 : platform_settings (pour ipapi_api_key)
// Requête 5 : active_countries (pour currency)
```

**Total : 5 requêtes Supabase + 2-3 requêtes externes = 7-8 requêtes par visite**

### 3. **Session Management intensif** ⚠️ FAIBLE

**Fichier** : `src/components/security/SessionManager.tsx`

Pour les utilisateurs connectés :
- Check d'activité : **toutes les 30 secondes** (ligne 7)
- Update de session : **toutes les 60 secondes** (ligne 8)

Cela crée un pattern de requêtes régulières qui peut ressembler à du polling automatisé.

### 4. **Pattern d'attaque potentiel** ⚠️ CRITIQUE

Cloudflare détecte probablement :
- **Fingerprinting du navigateur** : Collecte d'informations système (UserAgent, Screen, etc.)
- **Appels IP lookup** : Typique des bots et scrapers
- **Burst de requêtes** : Trop de requêtes simultanées au chargement
- **Absence de comportement humain** : Toutes les requêtes partent immédiatement

## 📊 Analyse du Flux

```
Visiteur arrive sur lengo360.com
    ↓
1. Header.tsx charge (3 requêtes Supabase)
2. useVisitorCurrency démarre
    ↓
3. Check localStorage (OK si cache valide)
4. Sinon → Requête platform_settings
5. Requête ipapi.co (SUSPECT pour Cloudflare)
6. Si échec → ipapi.co sans key (SUSPECT)
7. Si échec → api.country.is (SUSPECT)
8. Requête active_countries
    ↓
🚫 CLOUDFLARE BLOQUE : Pattern de bot détecté
```

## 🛠️ Solutions Recommandées

### Solution 1 : Déplacer la détection IP côté serveur (RECOMMANDÉ) ⭐

**Créer une Edge Function** pour gérer la détection de pays :

```typescript
// supabase/functions/detect-visitor-location/index.ts
export default async (req: Request) => {
  // Cloudflare passe l'IP dans les headers
  const cfCountry = req.headers.get('CF-IPCountry');

  if (cfCountry) {
    return new Response(JSON.stringify({ country: cfCountry }));
  }

  // Fallback avec ipapi depuis le serveur
  const ip = req.headers.get('x-forwarded-for') || req.headers.get('x-real-ip');
  // ... utiliser ipapi.co côté serveur
}
```

**Avantages** :
- ✅ Cloudflare lui-même fournit le pays via header `CF-IPCountry`
- ✅ Pas de requêtes externes suspectes depuis le navigateur
- ✅ Meilleure sécurité (API keys côté serveur)
- ✅ Plus rapide (1 seule requête au lieu de 3-5)

### Solution 2 : Optimiser le cache local ⭐

**Modifier** `src/hooks/useVisitorCurrency.ts` :

```typescript
// Augmenter le cache de 1 jour à 7 jours
const ONE_WEEK = 7 * 24 * 60 * 60 * 1000;

// Ne faire la détection IP qu'une fois par semaine
if (savedCurrency && savedTimestamp) {
  const timestamp = parseInt(savedTimestamp);
  if (now - timestamp < ONE_WEEK) {
    setCurrency(savedCurrency);
    setLoading(false);
    return; // ✅ Évite toutes les requêtes externes
  }
}
```

### Solution 3 : Retarder les requêtes non-critiques ⭐

**Modifier** `src/components/landing/Header.tsx` :

```typescript
useEffect(() => {
  const handleScroll = () => {
    setScrolled(window.scrollY > 20);
  };
  window.addEventListener('scroll', handleScroll);

  // ✅ Charger immédiatement uniquement ce qui est visible
  loadPlatformSettings();

  // ⏱️ Retarder les autres requêtes de 500ms
  setTimeout(() => {
    loadDefaultPlan();
    loadActiveCurrencies();
  }, 500);

  return () => window.removeEventListener('scroll', handleScroll);
}, []);
```

### Solution 4 : Ajouter un User-Agent explicite ⭐

Pour les requêtes externes, ajouter des headers plus "humains" :

```typescript
const response = await fetch('https://ipapi.co/json/', {
  signal: AbortSignal.timeout(5000),
  headers: {
    'User-Agent': 'Lengo360-Platform/1.0 (Browser Client)',
    'Accept': 'application/json',
    'Accept-Language': navigator.language
  }
});
```

### Solution 5 : Simplifier la détection de pays

**Utiliser uniquement le navigateur** sans appels externes :

```typescript
const detectCountrySimple = (): string => {
  // 1. Essayer la langue du navigateur
  const language = navigator.language; // ex: "fr-MA", "ar-MA"

  // 2. Extraire le pays code
  if (language.includes('-')) {
    const country = language.split('-')[1];
    return country.toUpperCase();
  }

  // 3. Fallback : Guinée par défaut
  return 'GN';
};
```

## 🎯 Plan d'Action Immédiat

### Phase 1 : Quick Fix (5 minutes)
1. ✅ Augmenter le cache de `useVisitorCurrency` à 7 jours
2. ✅ Retarder les requêtes non-critiques dans Header
3. ✅ Fallback sur détection navigateur sans API externe

### Phase 2 : Solution Permanente (30 minutes)
1. 🔧 Créer Edge Function `detect-visitor-location`
2. 🔧 Utiliser le header `CF-IPCountry` de Cloudflare
3. 🔧 Supprimer les appels directs à ipapi.co et api.country.is
4. 🔧 Tester en production

### Phase 3 : Optimisation (1 heure)
1. 📊 Réduire les requêtes Supabase au démarrage
2. 📊 Mettre en place un système de batch des requêtes
3. 📊 Ajouter des analytics pour monitorer les patterns

## 🔍 Test de Validation

Après implémentation, vérifier :
- [ ] Pas de requêtes vers ipapi.co ou api.country.is depuis le navigateur
- [ ] Maximum 3 requêtes Supabase au chargement initial
- [ ] Cache fonctionnel pendant 7 jours
- [ ] Pas de blocage Cloudflare après 10 rechargements consécutifs

## 📝 Notes Importantes

- **Cloudflare voit les patterns** : Les requêtes de géolocalisation IP sont typiques des bots
- **Le header CF-IPCountry est gratuit** : Cloudflare fournit déjà le pays du visiteur
- **Rate limiting Cloudflare** : Environ 10 requêtes/seconde max par IP
- **Cache agressif** : Essentiel pour éviter les patterns de bot

## 🚀 Recommandation Finale

**PRIORITÉ HAUTE** : Implémenter la Solution 1 (Edge Function avec CF-IPCountry)

Cette approche :
- ✅ Élimine complètement les appels externes suspects
- ✅ Utilise les données déjà fournies par Cloudflare
- ✅ Plus rapide et plus fiable
- ✅ Gratuit (pas besoin d'API ipapi.co payante)
- ✅ Conforme aux best practices Cloudflare
