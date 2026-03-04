# ✅ VÉRIFIER LE PATTERN "HUMAIN" - Cloudflare

## 🎯 Objectif

S'assurer que Cloudflare reconnaît maintenant les visiteurs comme des **humains légitimes** et non des bots.

---

## 🔍 MÉTHODE 1 : Test Utilisateur Final (LE PLUS SIMPLE)

### Test Basique

1. **Ouvrir navigation privée** (Ctrl+Shift+N)
2. **Vider le cache** navigateur (Ctrl+Shift+Del)
3. **Accéder à** : https://lengo360.com
4. **Observer** :

**✅ HUMAIN RECONNU** :
```
┌─────────────────────────────────────┐
│  🎉 LENGO360                        │
│  [Page d'accueil normale]           │
│  [Contenu visible]                  │
│  [Navigation fonctionnelle]         │
└─────────────────────────────────────┘
```

**❌ BOT DÉTECTÉ** (problème persiste) :
```
┌─────────────────────────────────────┐
│  ⛔ Sorry, you have been blocked    │
│  You are unable to access...        │
│  Ray ID: xxxx-xxxx-xxxx             │
└─────────────────────────────────────┘
```

### Test Approfondi

**Observer le chargement progressif** (F12 → Network) :

```
✅ PATTERN HUMAIN DÉTECTÉ :

0ms     : index.html              ✓
100ms   : style.css, script.js    ✓
150ms   : images, fonts           ✓
───────────────────────────────────────
500ms   : detect-visitor-location ✓
1000ms  : static.axept.io         ✓
2000ms  : code.tidio.co           ✓
3000ms  : googletagmanager.com    ✓
3100ms  : connect.facebook.net    ✓

→ Requêtes ESPACÉES
→ Délais NATURELS
→ Pattern HUMAIN ✅
```

```
❌ PATTERN BOT (si pas corrigé) :

0ms     : TOUTES les requêtes en même temps
0ms     : Burst de 7+ requêtes externes
0ms     : Aucun délai humain

→ Requêtes SIMULTANÉES
→ Burst SUSPECT
→ Pattern BOT ❌
```

---

## 🔍 MÉTHODE 2 : Dashboard Cloudflare (PRÉCIS)

### A. Vérifier les Événements de Sécurité

1. **Connexion** : https://dash.cloudflare.com
2. **Sélectionner** : lengo360.com
3. **Aller à** : **Security → Events**
4. **Observer les dernières 24h** :

**✅ HUMAIN RECONNU** :
```
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
SECURITY EVENTS (Dernières 24h)
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Actions :
┌────────────────────────────────────┐
│ Allow         : 99%    ████████  │
│ Challenge     :  1%    █          │
│ Block         : <1%    ▏          │
│ JS Challenge  :  0%    ▏          │
└────────────────────────────────────┘

✅ Trafic majoritairement autorisé
✅ Très peu de challenges
✅ Presque pas de blocages
```

**❌ BOT DÉTECTÉ** (problème persiste) :
```
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
SECURITY EVENTS (Dernières 24h)
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Actions :
┌────────────────────────────────────┐
│ Allow         :  5%    █          │
│ Challenge     : 15%    ███        │
│ Block         : 80%    ████████  │
│ JS Challenge  :  0%    ▏          │
└────────────────────────────────────┘

❌ Trafic majoritairement bloqué
❌ Pattern suspect détecté
```

### B. Vérifier le Bot Score

1. **Security → Events**
2. **Cliquer sur un événement récent**
3. **Observer le "Threat Score"** :

**✅ HUMAIN** :
```
┌─────────────────────────────────────┐
│ Threat Score : 0-10                 │
│ Classification : Likely Human       │
│ Action Taken : Allow                │
│                                     │
│ Bot Score : 1-20 (Verified Human)   │
│ JS Fingerprint : Valid              │
│ Browser : Chrome 120 (Legit)        │
└─────────────────────────────────────┘
```

**❌ BOT** :
```
┌─────────────────────────────────────┐
│ Threat Score : 80-100               │
│ Classification : Likely Bot         │
│ Action Taken : Block                │
│                                     │
│ Bot Score : 80-100 (Automated)      │
│ JS Fingerprint : Suspicious         │
│ Browser : Unknown (Suspect)         │
└─────────────────────────────────────┘
```

### C. Analyser le Trafic

1. **Analytics → Traffic**
2. **Dernières 24 heures**
3. **Observer les graphiques** :

**✅ TRAFIC NORMAL (Humains)** :
```
Requests
  ┃
1K┃     ╭─╮
  ┃   ╭─╯ ╰─╮    Courbe naturelle
  ┃  ╭╯     ╰╮   avec variations
  ┃ ╭╯       ╰╮  humaines normales
  ┃╭╯         ╰╮
  └────────────────→ Time
   8h  12h  16h  20h

✅ Pattern humain avec pics aux heures de pointe
```

**❌ TRAFIC BLOQUÉ (Bots)** :
```
Requests
  ┃
1K┃  BLOCKED ██████████  Trafic plat
  ┃                      ou zéro
  ┃
  ┃
  ┃
  └────────────────────→ Time
   8h  12h  16h  20h

❌ Aucun trafic passé = Tout bloqué
```

---

## 🔍 MÉTHODE 3 : Headers HTTP (TECHNIQUE)

### Utiliser curl pour Inspecter

```bash
# Test 1 : Requête simple
curl -I https://lengo360.com

# ✅ Si humain reconnu :
HTTP/2 200
server: cloudflare
cf-ray: 84a1b2c3d4e5f678-PAR
cf-cache-status: HIT

# ❌ Si bot détecté :
HTTP/2 403
server: cloudflare
cf-ray: 84a1b2c3d4e5f678-PAR
cf-mitigated: challenge
```

### Test avec User-Agent Légitime

```bash
# Test 2 : Simuler navigateur
curl -I https://lengo360.com \
  -H "User-Agent: Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/120.0.0.0"

# ✅ Si pattern humain accepté :
HTTP/2 200
server: cloudflare
cf-ray: 84a1b2c3d4e5f678-PAR
```

### Vérifier Cookie Cloudflare

```bash
# Test 3 : Vérifier cookie de session
curl -v https://lengo360.com 2>&1 | grep -i "set-cookie"

# ✅ Si humain reconnu :
< set-cookie: __cf_bm=xxx; path=/; expires=...; secure; HttpOnly

# ❌ Si bot détecté :
(Aucun cookie ou cookie de challenge)
```

---

## 🔍 MÉTHODE 4 : Console Navigateur (DÉVELOPPEUR)

### Vérifier le Timing des Requêtes

1. **F12** → **Network**
2. **Recharger** la page
3. **Observer la colonne "Time"** :

**✅ PATTERN HUMAIN** :
```
Name                        Status  Time    Timeline
─────────────────────────────────────────────────────
index.html                  200     50ms    ■
style.css                   200     80ms    ■
script.js                   200     120ms   ■■
───────────────────────────────────────────────────── Pause naturelle
detect-visitor-location     200     550ms       ■
───────────────────────────────────────────────────── Pause
sdk.js (Axeptio)           200     1.1s            ■
───────────────────────────────────────────────────── Pause
tidio.js                    200     2.2s                ■
───────────────────────────────────────────────────── Pause
gtag/js (Analytics)        200     3.1s                    ■

✅ Requêtes ESPACÉES avec délais NATURELS
```

**❌ PATTERN BOT** :
```
Name                        Status  Time    Timeline
─────────────────────────────────────────────────────
index.html                  403     10ms    ■ BLOCKED
style.css                   403     10ms    ■ BLOCKED
detect-visitor-location     403     10ms    ■ BLOCKED
sdk.js                      403     10ms    ■ BLOCKED
tidio.js                    403     10ms    ■ BLOCKED
gtag/js                     403     10ms    ■ BLOCKED

❌ Tout SIMULTANÉ et BLOQUÉ
```

### Vérifier les Headers de Réponse

**Console → Network → Cliquer sur index.html → Headers** :

**✅ HUMAIN** :
```
Response Headers:
  cf-cache-status: DYNAMIC
  cf-ray: 84a1b2c3d4e5f678-PAR
  server: cloudflare
  status: 200 OK

✅ Status 200 + Headers Cloudflare normaux
```

**❌ BOT** :
```
Response Headers:
  cf-mitigated: challenge
  cf-ray: 84a1b2c3d4e5f678-PAR
  server: cloudflare
  status: 403 Forbidden

❌ Status 403 + Mitigated = Bloqué
```

---

## 🔍 MÉTHODE 5 : Tester avec VPN (RÉALISTE)

### Simuler Différents Utilisateurs

**Test multi-pays** :

1. **Installer VPN** (NordVPN, ExpressVPN, etc.)
2. **Se connecter à différents pays** :
   - 🇫🇷 France
   - 🇬🇳 Guinée
   - 🇲🇦 Maroc
   - 🇸🇳 Sénégal
   - 🇺🇸 USA

3. **Pour chaque pays** :
   - Navigation privée
   - Accéder à lengo360.com
   - Vérifier : ✅ Accès OK

**✅ HUMAIN RECONNU** :
```
🇫🇷 France   → ✅ Accès OK
🇬🇳 Guinée   → ✅ Accès OK
🇲🇦 Maroc    → ✅ Accès OK
🇸🇳 Sénégal  → ✅ Accès OK
🇺🇸 USA      → ✅ Accès OK

Tous pays = Accès fluide
✅ Pattern humain reconnu globalement
```

**❌ BOT DÉTECTÉ** :
```
🇫🇷 France   → ❌ Bloqué
🇬🇳 Guinée   → ❌ Bloqué
🇲🇦 Maroc    → ❌ Bloqué
🇸🇳 Sénégal  → ❌ Bloqué
🇺🇸 USA      → ❌ Bloqué

Tous pays = Bloqué
❌ Pattern bot détecté globalement
```

---

## 📊 TABLEAU DE VÉRIFICATION COMPLÈTE

| Méthode | Indicateur Humain | Indicateur Bot | Difficulté |
|---------|-------------------|----------------|------------|
| **1. Test Utilisateur** | Page s'affiche | "Sorry, blocked" | ⭐ Facile |
| **2. Dashboard CF** | Allow > 95% | Block > 50% | ⭐⭐ Moyen |
| **3. Headers HTTP** | Status 200 | Status 403 | ⭐⭐⭐ Avancé |
| **4. Console Network** | Timing espacé | Tout simultané | ⭐⭐ Moyen |
| **5. Test VPN** | Tous pays OK | Tous bloqués | ⭐⭐ Moyen |

---

## ✅ CHECKLIST DE VALIDATION

### Vérification Minimale (5 minutes)

- [ ] Navigation privée → lengo360.com → ✅ Page s'affiche
- [ ] Dashboard CF → Events → ✅ Allow > 95%
- [ ] F12 Network → ✅ Requêtes espacées

**Si 3/3 ✅** → Pattern humain reconnu !

### Vérification Complète (15 minutes)

- [ ] Test navigation privée (Chrome)
- [ ] Test navigation privée (Firefox)
- [ ] Test mobile (Android/iOS)
- [ ] Dashboard CF : Allow > 95%
- [ ] Dashboard CF : Threat Score < 20
- [ ] Console Network : Timing espacé
- [ ] Test VPN (2-3 pays)
- [ ] Widgets Axeptio + Tidio chargés
- [ ] Analytics fonctionnent (GA Dashboard)

**Si 8/9 ✅** → Validation complète !

---

## 🎯 CRITÈRES DE SUCCÈS

### Pattern "HUMAIN" Confirmé Si :

✅ **Taux d'accès > 95%** (Dashboard CF)
✅ **Threat Score < 20** (Events CF)
✅ **Bot Score < 30** (Events CF)
✅ **Timing espacé** (Network tab)
✅ **Tous pays accessibles** (Test VPN)
✅ **Widgets chargent** (1-3s après page)
✅ **Aucune erreur 403** (Console)
✅ **Headers normaux** (cf-cache-status: DYNAMIC)

### Pattern "BOT" Persistant Si :

❌ **Taux de blocage > 10%**
❌ **Threat Score > 50**
❌ **Bot Score > 70**
❌ **Tout charge simultanément**
❌ **Certains pays bloqués**
❌ **Status 403 Forbidden**
❌ **Header : cf-mitigated: challenge**

---

## 🔧 SI PATTERN BOT PERSISTE

### Actions Immédiates

1. **Vérifier que le nouveau build est déployé** :
   ```bash
   # Vérifier date des fichiers sur serveur
   ssh user@server
   ls -la /var/www/html/assets/*.js

   # Date doit être récente (aujourd'hui)
   ```

2. **Vérifier cache Cloudflare purgé** :
   ```
   Dashboard → Caching → Configuration
   → Purge Everything → Confirm
   → Attendre 3-5 minutes
   ```

3. **Vérifier Security Level** :
   ```
   Dashboard → Security → Settings
   → Security Level : Medium (pas High)
   → I'm Under Attack Mode : OFF
   ```

4. **Whitelist temporaire** :
   ```
   Dashboard → Security → WAF
   → IP Access Rules
   → Add rule : [Votre IP] → Allow
   → Tester
   ```

### Debug Avancé

**Activer logs détaillés Cloudflare** :

1. Dashboard → Analytics → Logs (requiert Enterprise plan)
2. Ou utiliser Cloudflare Workers pour logger :

```javascript
// Worker de debug (optionnel)
addEventListener('fetch', event => {
  const request = event.request;
  console.log('Headers:', request.headers);
  console.log('CF Properties:', request.cf);
  event.respondWith(fetch(request));
});
```

---

## 📈 MONITORING CONTINU

### Métriques à Surveiller (Quotidien)

```
Dashboard Cloudflare → Analytics → Traffic

Jour 1 : Taux accès > 95% ✅
Jour 2 : Taux accès > 95% ✅
Jour 3 : Taux accès > 95% ✅
...

Si taux baisse < 90% → Investiguer
```

### Alertes à Configurer

**Notifications Cloudflare** :

1. Dashboard → Notifications
2. **Créer alerte** :
   - Type : Security Events
   - Condition : Blocks > 10%
   - Notification : Email

---

## 🎓 COMPRENDRE LE PATTERN

### Pattern HUMAIN Typique

```
👤 Utilisateur réel :

1. Arrive sur site (0s)
2. Page charge (0.1s)
3. Lit le contenu (~1s)
4. Scrolle légèrement (~2s)
5. Clique sur lien (~5s)
6. Navigue vers autre page (~7s)

→ Délais naturels
→ Interactions progressives
→ Pattern légitime ✅
```

### Pattern BOT Typique

```
🤖 Bot ou scraper :

1. Arrive sur site (0s)
2. Charge TOUT immédiatement (0s)
3. Fait 100 requêtes (0-1s)
4. Aucune interaction (~0s)
5. Quitte (1s)

→ Burst de requêtes
→ Aucun délai humain
→ Pattern suspect ❌
```

**Notre fix simule le pattern humain** : Chargement progressif avec délais naturels.

---

## ✅ VALIDATION FINALE

**Question** : Comment savoir si c'est bon ?

**Réponse** : Si vous pouvez faire ceci **sans problème** :

```
1. Navigation privée
2. Accéder à lengo360.com
3. Page s'affiche normalement
4. Widgets chargent après 1-3s
5. Navigation fluide multi-pages
6. Test mobile OK
7. Test avec VPN (autre pays) OK
```

**Si 7/7 ✅** → **Pattern HUMAIN reconnu ! 🎉**

---

**Résumé** : Le moyen le plus simple est le **Test Utilisateur** (Méthode 1). Si la page s'affiche sans blocage, c'est que Cloudflare reconnaît le pattern humain.

**Date** : 4 février 2026
