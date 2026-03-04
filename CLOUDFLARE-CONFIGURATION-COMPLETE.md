# 🔐 Configuration Cloudflare Complète pour Lengo360

## 🎯 Objectif
Configurer Cloudflare pour protéger Lengo360 sans bloquer les utilisateurs légitimes africains (IP mobiles, VPN, NAT).

---

## ⚠️ IMPORTANT : Philosophie de sécurité

**Lengo360 est un SaaS africain**. Les utilisateurs peuvent venir de :
- 📱 IP mobiles partagées
- 🏢 VPN entreprise
- 🌍 Réseaux NAT
- 🔄 IP dynamiques

**Donc notre stratégie :**
- ✅ **Priorité à l'expérience utilisateur**
- ✅ **Protection ciblée uniquement sur endpoints sensibles**
- ✅ **Jamais de Block automatique, toujours Managed Challenge**
- ✅ **Monitoring intelligent au lieu de blocages aveugles**

---

## 🔐 1️⃣ Paramètres Globaux de Sécurité

### Security Level
```
Cloudflare Dashboard
→ Security
→ Settings
→ Security Level: Medium
```

**Pourquoi Medium et pas High ?**
- High bloque trop d'IP africaines légitimes
- Medium challenge les visiteurs suspects sans les bloquer
- Permet aux utilisateurs de prouver qu'ils sont humains

### Bot Fight Mode
```
Cloudflare Dashboard
→ Security
→ Bots
→ Bot Fight Mode: OFF
```

**CRITIQUE : Désactiver Bot Fight Mode**
- Bot Fight Mode bloque aveuglément
- Incompatible avec les applications React/SPA
- Bloque les API calls AJAX légitimes
- Utiliser plutôt les règles WAF personnalisées

### Browser Integrity Check
```
Cloudflare Dashboard
→ Security
→ Settings
→ Browser Integrity Check: ON
```

**C'est OK de le laisser activé** car il ne bloque que les navigateurs malveillants évidents.

---

## 🛡️ 2️⃣ Règle WAF – Protection Authentification

### Créer une règle WAF personnalisée

```
Cloudflare Dashboard
→ Security
→ WAF
→ Create firewall rule
```

**Nom de la règle :** `Lengo360 - Protection Auth Pages`

**Expression personnalisée :**
```
(http.request.uri.path contains "/login" or
 http.request.uri.path contains "/signup" or
 http.request.uri.path contains "/register" or
 http.request.uri.path contains "/password-reset" or
 http.request.uri.path contains "/forgot-password")
and cf.bot_management.score lt 20
```

**Action :** `Managed Challenge`

**JAMAIS Block** - Toujours Managed Challenge pour permettre aux vrais utilisateurs de passer.

### Pourquoi cf.bot_management.score < 20 ?
- Score de 0 à 100 (0 = bot confirmé, 100 = humain confirmé)
- `< 20` = seulement les bots évidents
- `< 30` serait trop strict pour l'Afrique
- Ne jamais mettre `< 50` car bloque trop d'utilisateurs légitimes

---

## 🚦 3️⃣ Rate Limiting Intelligent (Anti Brute-Force)

### Créer un Rate Limit pour les tentatives de connexion

```
Cloudflare Dashboard
→ Security
→ WAF
→ Rate limiting rules
→ Create rate limiting rule
```

**Nom :** `Lengo360 - Auth Rate Limit`

**Configuration :**

```
If incoming requests match:
  URL Path contains "/login" or "/signup" or "/portal-login"

Then:
  Rate limit: 10 requests per 60 seconds

When rate limit is exceeded:
  Action: Managed Challenge (PAS Block)
  Duration: 300 seconds (5 minutes)
```

**Pourquoi 10 requêtes / 60s ?**
- Permet les erreurs de frappe légitimes
- Bloque les brute-force automatisés
- 5 requêtes serait trop strict

**Pourquoi Managed Challenge et pas Block ?**
- Utilisateur légitime peut résoudre le challenge
- Pas de blocage définitif
- Meilleure expérience utilisateur

---

## 🚫 4️⃣ Autoriser le Trafic Applicatif Interne

### Créer une règle de contournement (CRITIQUE)

```
Cloudflare Dashboard
→ Security
→ WAF
→ Create firewall rule
```

**Nom :** `Lengo360 - Skip Checks for App Traffic`

**Expression :**
```
(http.request.uri.path contains "/dashboard" or
 http.request.uri.path contains "/workspace" or
 http.request.uri.path contains "/api/" or
 http.request.uri.path starts_with "/supabase/functions/")
```

**Action :** `Skip`

**Skip les règles suivantes :**
- ✅ WAF Managed Rules
- ✅ Bot Fight Mode
- ✅ Browser Integrity Check
- ❌ Rate Limiting (ne pas skip)

**CRITIQUE : Pourquoi cette règle ?**
- Les applications React/SPA font des centaines de requêtes API
- Cloudflare peut les confondre avec des bots
- Cette règle évite de bloquer l'application elle-même
- Seules les pages de login/signup sont protégées

---

## 🌍 5️⃣ Ne Jamais Bloquer sur Réputation IP Seule

### ❌ NE JAMAIS CRÉER CETTE RÈGLE :

```
Si cf.threat_score > 10 ou cf.bot_management.score < 30
→ Block
```

**Pourquoi c'est dangereux ?**
- Bloque les IP africaines légitimes
- Bloque les entreprises utilisant des VPN
- Bloque les réseaux d'opérateurs mobiles
- Crée une mauvaise expérience utilisateur

### ✅ TOUJOURS FAIRE :

**Combiner plusieurs facteurs :**
```
(Endpoint sensible /login)
ET (Bot score < 20)
ET (Volume anormal > 10 req/min)
→ Managed Challenge (jamais Block)
```

---

## 📊 6️⃣ Monitoring et Alertes

### Activer les logs de sécurité

```
Cloudflare Dashboard
→ Security
→ Events
→ Activity Log
```

**Configurer les alertes :**

1. **Alerte sur pic de challenges**
```
Security → Events
→ Create notification

Condition: Plus de 50 challenges en 10 minutes
Action: Email vers admin@lengo360.com
```

2. **Alerte sur blocages potentiels**
```
Condition: Plus de 10 challenges pour la même IP en 5 minutes
Action: Email vers admin@lengo360.com
```

### Surveiller ces métriques

- 📊 **Nombre de challenges par heure**
  - Normal : < 100/heure
  - Suspect : > 500/heure (attaque potentielle)

- 🌍 **Pays d'origine des challenges**
  - Vérifier que ce ne sont pas principalement GN, SN, CI (nos utilisateurs)

- ⏱️ **Taux de résolution des challenges**
  - Normal : > 80% résolus
  - Problème : < 50% résolus (configuration trop stricte)

---

## 🧪 7️⃣ Tests de Configuration

### Test 1 : Accès normal au dashboard
```bash
# L'utilisateur connecté doit pouvoir utiliser l'app sans challenges répétés
1. Se connecter sur app.lengo360.com
2. Naviguer dans Dashboard, Workspace, etc.
3. Résultat attendu : Aucun challenge Turnstile après le login
```

### Test 2 : Protection de /login
```bash
# Test de rate limiting
1. Tenter 10 connexions avec mauvais mot de passe
2. Résultat attendu : Challenge Cloudflare apparaît
3. Résoudre le challenge → Accès restauré
```

### Test 3 : Navigation depuis IP mobile
```bash
# Test avec VPN/mobile
1. Se connecter via réseau mobile (MTN, Orange, etc.)
2. Résultat attendu : Connexion fonctionne, maximum 1 challenge
```

---

## ⚙️ 8️⃣ Configuration Cloudflare Turnstile dans l'Application

### Dans Platform Settings (Portail Admin)

```
Cloudflare Turnstile activé : ✅ Oui

Mode strict : ❌ Non (Mode tolérant recommandé)

Timeout : 10 secondes

Pages protégées :
  ✅ /login
  ✅ /signup
  ✅ /register
  ✅ /forgot-password
  ✅ /reset-password
```

**Mode tolérant expliqué :**
- Affiche Turnstile mais ne bloque jamais totalement
- Si Turnstile ne charge pas, déblocage après 10s
- Si erreur, l'utilisateur peut continuer après 10s
- **Garantit qu'aucun utilisateur légitime n'est bloqué**

---

## 📋 9️⃣ Checklist de Configuration

### ✅ Configuration de base
- [ ] Security Level = Medium
- [ ] Bot Fight Mode = OFF
- [ ] Browser Integrity Check = ON

### ✅ Règles WAF
- [ ] Règle "Protection Auth Pages" créée (Managed Challenge)
- [ ] Règle "Skip App Traffic" créée (Skip pour /dashboard, /api/)

### ✅ Rate Limiting
- [ ] Rate limit sur /login (10 req/60s)
- [ ] Action = Managed Challenge (pas Block)

### ✅ Monitoring
- [ ] Logs de sécurité activés
- [ ] Alertes configurées (>50 challenges/10min)

### ✅ Tests
- [ ] Navigation normale fonctionne sans challenges répétés
- [ ] Login protégé contre brute-force
- [ ] Accès mobile/VPN fonctionne

---

## 🆘 10️⃣ Dépannage

### Problème : Utilisateurs légitimes bloqués

**Symptômes :**
- Complaints d'utilisateurs africains
- Challenges Turnstile répétés
- Impossible de se connecter

**Solutions :**
1. Vérifier les logs Cloudflare → Security → Events
2. Identifier les IP bloquées
3. Ajouter temporairement à la whitelist :
   ```
   Firewall Rules → Create rule
   If IP = X.X.X.X → Allow
   ```
4. Ajuster les seuils de bot score (passer de 20 à 15)

### Problème : Trop de challenges sur l'application

**Symptômes :**
- Challenges répétés dans /dashboard
- API calls bloqués

**Solutions :**
1. Vérifier que la règle "Skip App Traffic" est active
2. Vérifier qu'elle inclut bien `/api/` et `/dashboard`
3. Ajouter d'autres chemins si nécessaire

### Problème : Attaque en cours

**Symptômes :**
- Pic soudain de challenges
- Logs montrent >1000 tentatives/heure

**Actions immédiates :**
1. **NE PAS passer en mode Block automatique**
2. Créer une règle temporaire ciblée :
   ```
   If (cf.bot_score < 10)
   AND (http.request.uri.path = "/login")
   AND (rate > 20 req/minute)
   → JS Challenge (plus strict que Managed Challenge)
   ```
3. Surveiller les logs
4. Supprimer la règle après l'attaque

---

## 📚 Ressources

- [Cloudflare WAF Documentation](https://developers.cloudflare.com/waf/)
- [Cloudflare Bot Management](https://developers.cloudflare.com/bots/)
- [Cloudflare Rate Limiting](https://developers.cloudflare.com/waf/rate-limiting-rules/)
- [Cloudflare Turnstile](https://developers.cloudflare.com/turnstile/)

---

## 🎓 Comprendre la différence entre les actions

| Action | Quand utiliser | Expérience utilisateur |
|--------|---------------|------------------------|
| **Allow** | IPs de confiance | Aucun challenge |
| **Managed Challenge** | Protection standard | Challenge invisible ou simple clic |
| **JS Challenge** | Attaque en cours | Challenge JavaScript (5s) |
| **Block** | ⚠️ JAMAIS pour production | Blocage total (à éviter) |
| **Skip** | Trafic applicatif interne | Pas de vérification |

---

## 🚀 Conclusion

Cette configuration protège Lengo360 contre :
- ✅ Brute-force sur /login
- ✅ Scrapers automatisés
- ✅ Bots malveillants
- ✅ Attaques DDoS basiques

Tout en permettant :
- ✅ Utilisateurs africains (IP mobiles)
- ✅ VPN d'entreprise
- ✅ Navigation fluide dans l'application
- ✅ API calls React/SPA

**La règle d'or : En cas de doute, utiliser Managed Challenge, jamais Block !**
