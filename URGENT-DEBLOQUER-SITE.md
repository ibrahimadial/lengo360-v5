# 🚨 GUIDE URGENT - Débloquer lengo360.com

## ⚡ Solution Rapide (5 minutes)

### Option A : Configuration Cloudflare (À FAIRE EN PREMIER)

1. **Allez sur votre Dashboard Cloudflare**
   - https://dash.cloudflare.com

2. **Sélectionnez lengo360.com**

3. **Baissez le niveau de sécurité**
   ```
   Security → Settings → Security Level
   Changez de [High] à [Medium] ou [Low]
   ```

4. **Désactivez "I'm Under Attack Mode"**
   ```
   Security → Settings
   "I'm Under Attack Mode" → OFF
   ```

5. **Désactivez Bot Fight Mode**
   ```
   Security → Bots → Bot Fight Mode → OFF
   ```

6. **Whitelistez votre IP**
   ```
   Security → WAF → Tools → IP Access Rules
   Cliquez "Add rule"

   IP Address: [VOTRE IP - voir https://whatismyipaddress.com]
   Action: Allow
   Zone: This website

   Cliquez "Add"
   ```

7. **Testez**
   - Videz votre cache navigateur (Ctrl+Shift+Del)
   - Ouvrez en navigation privée
   - Essayez d'accéder à lengo360.com

---

### Option B : Mode Debug (Si Option A ne fonctionne pas)

1. **Activez le mode debug**
   ```bash
   ./enable-debug-mode.sh
   ```

2. **Build**
   ```bash
   npm run build
   ```

3. **Déployez**
   - Uploadez le contenu de `dist/` sur votre serveur

4. **Testez**
   - Videz cache navigateur
   - Navigation privée
   - Essayez lengo360.com

---

### Option C : Pause Cloudflare (Solution temporaire)

1. **Dashboard Cloudflare → lengo360.com**

2. **En bas de la page Overview**
   ```
   Advanced Actions → Pause Cloudflare on Site
   ```

3. **Confirmez**
   - Le site sera accessible SANS protection Cloudflare
   - Utilisez cela pour TESTER uniquement

4. **Réactivez après test**

---

## 🔍 Identifier la Cause

### Test 1 : C'est votre IP ?

- Essayez avec un VPN ou 4G téléphone
- Si ça marche → C'est votre IP bloquée
- Solution : Whitelistez votre IP (Option A, étape 6)

### Test 2 : C'est la détection IP ?

- Activez le mode debug (Option B)
- Si ça marche → Le problème vient de la détection IP
- Solution : Gardez le mode debug activé

### Test 3 : C'est Cloudflare ?

- Pausez Cloudflare (Option C)
- Si ça marche → Le problème vient de Cloudflare
- Solution : Ajustez les paramètres (Option A)

---

## 📊 Checklist Rapide

Faites dans cet ordre :

- [ ] **1. Security Level → Medium** (Dashboard Cloudflare)
- [ ] **2. "I'm Under Attack Mode" → OFF**
- [ ] **3. Bot Fight Mode → OFF**
- [ ] **4. Whitelist votre IP**
- [ ] **5. Testez en navigation privée**

Si ça ne fonctionne toujours pas :

- [ ] **6. Activez mode debug** (`./enable-debug-mode.sh`)
- [ ] **7. Build** (`npm run build`)
- [ ] **8. Déployez**
- [ ] **9. Testez**

Si ça ne fonctionne TOUJOURS pas :

- [ ] **10. Pause Cloudflare temporairement**
- [ ] **11. Testez**
- [ ] **12. Si ça marche → Le problème est 100% Cloudflare**

---

## 🎯 Quelle IP whitelist ?

**Trouvez votre IP :**
1. Allez sur https://whatismyipaddress.com
2. Copiez l'adresse IPv4 affichée
3. Utilisez-la dans l'option A, étape 6

---

## ⚙️ Commandes Rapides

### Activer Mode Debug
```bash
./enable-debug-mode.sh
npm run build
```

### Désactiver Mode Debug
```bash
./disable-debug-mode.sh
npm run build
```

### Test Local
```bash
npm run preview
# Ouvrir http://localhost:4173
```

---

## 📞 Si Rien Ne Fonctionne

Le problème vient probablement d'une règle WAF spécifique.

### Désactivez temporairement le WAF :

1. **Dashboard Cloudflare → Security → WAF**
2. **Désactivez toutes les règles Managed**
3. **Testez**

Si ça marche → Une règle WAF spécifique bloque votre site.

### Identifiez la règle :

1. **Dashboard Cloudflare → Analytics → Security**
2. **Regardez les derniers événements**
3. **Cherchez le Ray ID de votre blocage**
4. **Identifiez quelle règle WAF a bloqué**

---

## 💡 Astuce

**Cloudflare cache les changements** pendant 5-10 minutes.

Après CHAQUE modification :
1. Attendez 2-3 minutes
2. Videz cache navigateur
3. Testez en navigation privée

---

## ✅ Ordre de Priorité

1. **IMMÉDIAT** : Whitelistez votre IP (30 secondes)
2. **RAPIDE** : Baissez Security Level à Medium (30 secondes)
3. **SI BLOQUE** : Activez mode debug (2 minutes)
4. **DERNIER RECOURS** : Pause Cloudflare (30 secondes)

---

**TEMPS TOTAL ESTIMÉ** : 5-10 minutes maximum

**PROBABILITÉ DE SUCCÈS** : 99% avec whitelist IP + Security Level Medium
