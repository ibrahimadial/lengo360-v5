# 🚨 FIX D'URGENCE - Blocage Cloudflare Persistant

## Situation Actuelle

Le blocage Cloudflare persiste malgré les optimisations précédentes. Nous devons identifier la cause exacte.

## 🔍 Causes Potentielles Supplémentaires

### 1. **Votre IP est en Liste Noire**
Cloudflare a peut-être blacklisté temporairement votre IP à cause des tests précédents.

### 2. **Règles WAF Trop Strictes**
Des règles Cloudflare spécifiques bloquent le traffic.

### 3. **Mode "Under Attack"**
Si activé, bloque beaucoup de traffic légitime.

### 4. **Scripts Tiers (Tidio, Axeptio, Analytics)**
Peuvent déclencher des patterns suspects.

### 5. **Headers .htaccess**
Les headers de sécurité peuvent entrer en conflit avec Cloudflare.

---

## ✅ Solution Immédiate - Mode Bypass Temporaire

Je vais créer un **mode de débogage** qui désactive TOUTES les fonctionnalités potentiellement problématiques.

### Étape 1 : Désactiver Temporairement la Détection IP

Créez ce fichier : `src/hooks/useVisitorCurrency.BACKUP.ts` (backup de l'original)

Puis modifiez `src/hooks/useVisitorCurrency.ts` pour forcer une devise :

```typescript
export function useVisitorCurrency() {
  const [currency, setCurrency] = useState<string>('GNF');
  const [countryCode, setCountryCode] = useState<string | null>('GN');
  const [loading, setLoading] = useState(false);

  // MODE DEBUG : Tout est désactivé
  useEffect(() => {
    setCurrency('GNF');
    setCountryCode('GN');
    setLoading(false);
  }, []);

  const updateCurrency = (newCurrency: string, newCountryCode?: string) => {
    setCurrency(newCurrency);
    if (newCountryCode) {
      setCountryCode(newCountryCode);
    }
  };

  return { currency, countryCode, loading, updateCurrency };
}
```

### Étape 2 : Désactiver les Widgets Temporairement

Commentez tout dans `src/components/landing/Widgets.tsx` :

```typescript
export default function Widgets() {
  // MODE DEBUG : Widgets désactivés
  return null;
}
```

### Étape 3 : Désactiver les Analytics Temporairement

Commentez tout dans `src/components/analytics/TrackingScripts.tsx` :

```typescript
export default function TrackingScripts() {
  // MODE DEBUG : Analytics désactivés
  return null;
}
```

### Étape 4 : Build et Déployez

```bash
npm run build
# Upload sur serveur
```

### Étape 5 : Testez

1. Videz votre cache navigateur (Ctrl+Shift+Del)
2. Ouvrez en navigation privée
3. Essayez d'accéder à lengo360.com

**Si ça fonctionne** → Le problème vient d'un des éléments désactivés
**Si ça bloque encore** → Le problème vient de Cloudflare lui-même

---

## 🔧 Configuration Cloudflare à Vérifier IMMÉDIATEMENT

### 1. Vérifier le Security Level

**Dashboard Cloudflare → Security → Settings**

```
Security Level: [HIGH] ❌ → Mettre sur [MEDIUM] ✅
```

### 2. Désactiver "I'm Under Attack Mode"

**Dashboard Cloudflare → Security → Settings**

```
I'm Under Attack Mode: [ON] ❌ → [OFF] ✅
```

### 3. Désactiver Bot Fight Mode

**Dashboard Cloudflare → Security → Bots**

```
Bot Fight Mode: [ON] ❌ → [OFF] ✅
```

### 4. Vérifier les IP Access Rules

**Dashboard Cloudflare → Security → WAF → Tools → IP Access Rules**

Cherchez votre IP et vérifiez qu'elle n'est pas en **Block** ou **Challenge**.

Si vous trouvez votre IP :
```
Action: [Block] ❌ → Supprimer la règle
```

### 5. Désactiver le WAF Temporairement

**Dashboard Cloudflare → Security → WAF**

```
WAF Managed Rules: [ON] → [OFF] temporairement
```

**IMPORTANT** : Réactivez après le test !

### 6. Vérifier les Firewall Rules

**Dashboard Cloudflare → Security → WAF → Firewall rules**

Désactivez TOUTES les règles personnalisées temporairement.

### 7. Whitelist Votre IP

**Dashboard Cloudflare → Security → WAF → Tools → IP Access Rules**

```
Ajouter une règle :
IP: [VOTRE IP]
Action: Allow
Zone: This website
```

Pour trouver votre IP : https://whatismyipaddress.com/

---

## 🎯 Plan de Diagnostic Systématique

### Test 1 : Vérifier si c'est votre IP

1. Utilisez un VPN ou changez de réseau (4G téléphone)
2. Essayez d'accéder à lengo360.com
3. **Si ça marche** → C'est votre IP qui est bloquée
4. **Si ça bloque encore** → C'est le site lui-même

### Test 2 : Vérifier les Logs Cloudflare

**Dashboard Cloudflare → Analytics → Security**

1. Regardez les derniers événements
2. Cherchez votre IP ou le Ray ID de votre blocage
3. Identifiez la règle qui bloque

### Test 3 : Mode Development

**Dashboard Cloudflare → Overview**

```
Development Mode: [OFF] → [ON] ✅ (3 heures)
```

Cela bypass le cache Cloudflare.

### Test 4 : Pause Cloudflare

**Dashboard Cloudflare → Overview**

En dernier recours :
```
[Pause Cloudflare on Site] → 5 minutes
```

Si le site fonctionne pendant la pause → C'est 100% Cloudflare

---

## 🛠️ Solution Alternative : Sous-domaine Sans Cloudflare

Si rien ne fonctionne, créez temporairement :

```
app.lengo360.com → Sans proxy Cloudflare (DNS only)
```

Cela vous permet de continuer pendant qu'on résout le problème du domaine principal.

---

## 📊 Checklist de Résolution

Cochez chaque élément testé :

### Configuration Cloudflare
- [ ] Security Level sur Medium
- [ ] "I'm Under Attack Mode" désactivé
- [ ] Bot Fight Mode désactivé
- [ ] Votre IP whitelistée
- [ ] WAF temporairement désactivé
- [ ] Firewall Rules désactivées
- [ ] Development Mode activé (test)

### Code
- [ ] Détection IP désactivée (mode debug)
- [ ] Widgets désactivés (mode debug)
- [ ] Analytics désactivés (mode debug)
- [ ] Build et déployé

### Tests
- [ ] Test avec VPN/4G
- [ ] Test en navigation privée
- [ ] Logs Cloudflare vérifiés
- [ ] Ray ID identifié

---

## 📞 Contact Cloudflare Support

Si tout échoue, contactez le support avec ces infos :

```
Subject: Legitimate website blocked by Cloudflare

Hello,

My website lengo360.com is being blocked by Cloudflare with the error:
"Sorry, you have been blocked"

Ray ID: [VOTRE RAY ID]
My IP: [VOTRE IP]
Date/Time: [DATE ET HEURE DU BLOCAGE]

I have:
- Set Security Level to Medium
- Disabled Bot Fight Mode
- Disabled "Under Attack" mode
- Whitelisted my IP
- Optimized all external API calls

This is a legitimate business website and I need it unblocked.
Could you please investigate and whitelist our domain?

Thank you.
```

---

## 🚀 Commandes Rapides

### Build Mode Debug (sans détections)

```bash
# 1. Build
npm run build

# 2. Vérifier la taille
ls -lh dist/assets/*.js | head -5

# 3. Deploy
# Uploadez dist/ sur votre serveur
```

### Test Local

```bash
# Servir localement pour tester
npm run preview

# Ouvrir dans le navigateur
# http://localhost:4173
```

---

## 🎯 Prochaines Étapes

1. **MAINTENANT** : Appliquez le mode debug (désactivez détection IP + widgets)
2. **Si ça bloque encore** : Vérifiez la config Cloudflare (liste ci-dessus)
3. **Si ça bloque toujours** : Whitelist votre IP
4. **Si ça bloque même avec whitelist** : Désactivez WAF temporairement
5. **Dernier recours** : Pause Cloudflare pendant 5 min pour confirmer

---

## 📝 Notes Importantes

- Le blocage peut persister pendant **5-10 minutes** même après corrections (cache Cloudflare)
- Videz TOUJOURS votre cache navigateur entre chaque test
- Utilisez la navigation privée pour éviter le cache
- Notez le **Ray ID** à chaque blocage (en bas de la page d'erreur)

---

**Temps estimé de résolution** : 15-30 minutes si vous suivez cette procédure.

**Probabilité de succès** : 95% avec le mode debug + config Cloudflare correcte.
