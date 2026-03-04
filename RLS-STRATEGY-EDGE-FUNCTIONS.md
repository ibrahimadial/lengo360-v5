# Stratégie RLS et Edge Functions

## 🎯 Objectif

Expliquer comment l'isolation SaaS fonctionne avec les Edge Functions sans bloquer les APIs nécessaires.

---

## 🏗️ Architecture en 3 Niveaux

### Niveau 1 : Tables Métier avec RLS Strict ✅

**Tables concernées** : `products`, `customers`, `quotes`, `orders`, `invoices`, `payments`, `employees`, etc.

**Protection** :
- RLS activé avec politiques strictes sur `company_id`
- Chaque utilisateur ne voit QUE les données de son entreprise
- Impossible d'accéder aux données d'une autre entreprise

**Exemple** :
```sql
-- Un utilisateur de l'entreprise A ne peut pas faire :
SELECT * FROM products WHERE company_id = 'entreprise-b-uuid';
-- Résultat : 0 lignes (bloqué par RLS)
```

**Accès API** : Les Edge Functions utilisent `SERVICE_ROLE_KEY` mais **doivent quand même** valider le `company_id` :
```typescript
// ✅ CORRECT - Validation explicite
const { data: invoice } = await supabase
  .from('invoices')
  .select('*')
  .eq('id', invoice_id)
  .eq('company_id', user.company_id)  // Validation !
  .maybeSingle();

// ❌ MAUVAIS - Pas de validation
const { data: invoice } = await supabase
  .from('invoices')
  .select('*')
  .eq('id', invoice_id)
  .maybeSingle();  // Pourrait retourner n'importe quelle facture !
```

---

### Niveau 2 : Tables de Configuration sans RLS ⚙️

**Tables concernées** : `company_settings`, `email_settings`, `payment_settings`

**Pourquoi RLS désactivé ?**
1. Accessibles uniquement via Edge Functions (SERVICE_ROLE_KEY)
2. Jamais appelées directement depuis le frontend client
3. Nécessaires pour les webhooks et callbacks externes

**Protection** :
- Clé SERVICE_ROLE_KEY jamais exposée au client
- Validation dans les Edge Functions
- Logs d'accès pour audit

**Exemple - Webhook de paiement** :
```typescript
// supabase/functions/lengo-pay-webhook/index.ts
const supabase = createClient(
  supabaseUrl,
  SUPABASE_SERVICE_ROLE_KEY  // Bypass RLS nécessaire
);

// Le webhook Lengo Pay envoie un payment_id
// On doit pouvoir accéder aux settings pour vérifier
const { data: settings } = await supabase
  .from('payment_settings')
  .select('*')
  .eq('company_id', payment.company_id)  // Validation manuelle !
  .maybeSingle();

if (!settings?.lengo_pay_enabled) {
  return error('Payment not configured');
}
```

**Sécurité** : La validation du `company_id` est faite **manuellement** dans la fonction.

---

### Niveau 3 : Tables Administrateur sans RLS 🔧

**Tables concernées** : `platform_invoices`, `subscription_payments`, `platform_activity_logs`

**Pourquoi RLS désactivé ?**
1. Accessibles uniquement par le portail administrateur
2. Gestion globale multi-entreprises (vue d'ensemble)
3. Audit et monitoring de la plateforme

**Protection** :
- Authentification dédiée pour les admins portail
- Pas d'accès direct depuis l'application cliente
- Logs complets de toutes les actions admin

**Exemple - Portail Admin** :
```typescript
// supabase/functions/portal-admin-stats/index.ts
// Authentification admin vérifiée d'abord
const isAdmin = await verifyPortalAdmin(token);
if (!isAdmin) {
  return error(401, 'Unauthorized');
}

// Ensuite accès global pour stats
const { data: allSubscriptions } = await supabase
  .from('company_subscriptions')
  .select('*')
  .order('created_at', { ascending: false });

// Admin voit TOUTES les souscriptions (normal)
```

---

## 🔐 Matrice de Sécurité

| Type de Table | RLS | Accès Client | Accès API | Accès Admin | Validation |
|--------------|-----|--------------|-----------|-------------|------------|
| **Métier** (products, invoices) | ✅ ON | ✅ Via RLS | ✅ SERVICE_ROLE | ❌ Non | Automatique (RLS) |
| **Config** (settings) | ❌ OFF | ❌ Non | ✅ SERVICE_ROLE | ✅ Oui | Manuelle (code) |
| **Admin** (platform_*) | ❌ OFF | ❌ Non | ✅ SERVICE_ROLE | ✅ Oui | Auth admin |

---

## 📋 Checklist pour Ajouter une Nouvelle Table

### Tables Métier (Données Entreprise)

```sql
-- 1. Créer la table avec company_id
CREATE TABLE ma_nouvelle_table (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid REFERENCES companies(id) NOT NULL,
  -- autres colonnes
  created_at timestamptz DEFAULT now()
);

-- 2. Créer l'index pour performance
CREATE INDEX idx_ma_nouvelle_table_company_id
ON ma_nouvelle_table(company_id);

-- 3. Activer RLS
ALTER TABLE ma_nouvelle_table ENABLE ROW LEVEL SECURITY;

-- 4. Créer les politiques
CREATE POLICY "Users can view company data"
ON ma_nouvelle_table FOR SELECT
TO authenticated
USING (company_id IN (
  SELECT company_id FROM profiles WHERE id = auth.uid()
));

CREATE POLICY "Users can insert company data"
ON ma_nouvelle_table FOR INSERT
TO authenticated
WITH CHECK (company_id IN (
  SELECT company_id FROM profiles WHERE id = auth.uid()
));

CREATE POLICY "Users can update company data"
ON ma_nouvelle_table FOR UPDATE
TO authenticated
USING (company_id IN (
  SELECT company_id FROM profiles WHERE id = auth.uid()
))
WITH CHECK (company_id IN (
  SELECT company_id FROM profiles WHERE id = auth.uid()
));

CREATE POLICY "Users can delete company data"
ON ma_nouvelle_table FOR DELETE
TO authenticated
USING (company_id IN (
  SELECT company_id FROM profiles WHERE id = auth.uid()
));
```

### Tables de Configuration (Settings)

```sql
-- 1. Créer la table
CREATE TABLE ma_config_table (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid REFERENCES companies(id) UNIQUE NOT NULL,
  -- paramètres de config
  created_at timestamptz DEFAULT now()
);

-- 2. Index
CREATE INDEX idx_ma_config_table_company_id
ON ma_config_table(company_id);

-- 3. RLS désactivé volontairement
ALTER TABLE ma_config_table DISABLE ROW LEVEL SECURITY;

-- 4. Note de sécurité
COMMENT ON TABLE ma_config_table IS
'⚠️ RLS désactivé - Accès uniquement via SERVICE_ROLE_KEY dans Edge Functions. Validation manuelle du company_id requise.';
```

---

## 🧪 Tests de Sécurité

### Test 1 : Isolation RLS (Tables Métier)

```sql
-- Se connecter comme utilisateur de l'entreprise A
SET LOCAL request.jwt.claims.sub = 'user-a-uuid';

-- Tester accès aux données de l'entreprise B
SELECT * FROM products
WHERE company_id = 'entreprise-b-uuid';

-- ✅ ATTENDU : 0 lignes (bloqué par RLS)
```

### Test 2 : Edge Function avec SERVICE_ROLE

```typescript
// Test dans une Edge Function
const supabase = createClient(url, SERVICE_ROLE_KEY);

// Sans validation - DANGER !
const { data } = await supabase
  .from('invoices')
  .select('*')
  .limit(10);

console.log(data.length);
// ⚠️ Retourne des factures de TOUTES les entreprises !

// Avec validation - SÉCURISÉ
const { data: validatedData } = await supabase
  .from('invoices')
  .select('*')
  .eq('company_id', currentCompanyId)  // ✅ Validation !
  .limit(10);
```

### Test 3 : Frontend Direct

```typescript
// Dans React/Frontend
const { data } = await supabase
  .from('payment_settings')  // Table sans RLS
  .select('*');

// ❌ ERREUR : Impossible d'accéder directement
// Car on utilise ANON_KEY, pas SERVICE_ROLE_KEY
// Résultat : Erreur "permission denied" ou 0 lignes
```

---

## 🚨 Erreurs Communes à Éviter

### Erreur 1 : Oublier de valider company_id dans Edge Functions

```typescript
// ❌ MAUVAIS
const { data: invoice } = await supabase
  .from('invoices')
  .select('*')
  .eq('id', invoice_id)
  .maybeSingle();

// L'utilisateur pourrait envoyer un invoice_id d'une autre entreprise !
```

**Solution** :
```typescript
// ✅ BON
const { data: profile } = await supabase
  .from('profiles')
  .select('company_id')
  .eq('id', user.id)
  .maybeSingle();

const { data: invoice } = await supabase
  .from('invoices')
  .select('*')
  .eq('id', invoice_id)
  .eq('company_id', profile.company_id)  // Validation !
  .maybeSingle();
```

### Erreur 2 : Exposer SERVICE_ROLE_KEY au frontend

```typescript
// ❌ DANGER - JAMAIS FAIRE ÇA !
const supabase = createClient(
  SUPABASE_URL,
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...'  // SERVICE_ROLE_KEY
);
```

**Solution** :
```typescript
// ✅ BON - Toujours utiliser ANON_KEY côté client
const supabase = createClient(
  import.meta.env.VITE_SUPABASE_URL,
  import.meta.env.VITE_SUPABASE_ANON_KEY  // ANON_KEY
);
```

### Erreur 3 : Activer RLS sur des tables d'audit

```sql
-- ❌ MAUVAIS pour les logs d'audit global
ALTER TABLE platform_activity_logs ENABLE ROW LEVEL SECURITY;

-- Les admins ne pourraient plus voir les logs de toutes les entreprises !
```

**Solution** : Garder RLS désactivé + authentification admin stricte.

---

## 📊 Résumé Visuel

```
┌─────────────────────────────────────────────────────────────┐
│                    APPLICATION FRONTEND                      │
│                   (ANON_KEY uniquement)                      │
└──────────────┬──────────────────────────────────────────────┘
               │
               │ Requêtes avec auth.uid()
               │
               ▼
┌─────────────────────────────────────────────────────────────┐
│                   TABLES AVEC RLS ✅                         │
│                                                               │
│  products, customers, quotes, orders, invoices, payments     │
│                                                               │
│  Protection : Politiques RLS sur company_id                  │
│  Résultat : Isolation automatique par entreprise            │
└─────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────┐
│                    EDGE FUNCTIONS                            │
│                 (SERVICE_ROLE_KEY)                           │
└──────────┬──────────────────────────┬───────────────────────┘
           │                          │
           │ Validation manuelle      │ Accès global
           ▼                          ▼
┌──────────────────────┐    ┌──────────────────────┐
│ TABLES CONFIG ⚙️      │    │ TABLES ADMIN 🔧      │
│                      │    │                      │
│ company_settings     │    │ platform_invoices    │
│ email_settings       │    │ subscription_pmts    │
│ payment_settings     │    │ activity_logs        │
│                      │    │                      │
│ RLS : OFF            │    │ RLS : OFF            │
│ Validation : CODE    │    │ Auth : ADMIN         │
└──────────────────────┘    └──────────────────────┘
```

---

## ✅ Conclusion

L'architecture de Lengo360 combine :

1. **RLS strict** pour les données métier → Isolation automatique
2. **RLS désactivé** pour les configs → Flexibilité des APIs
3. **Validation manuelle** dans les Edge Functions → Sécurité supplémentaire
4. **Authentification admin** pour les données globales → Contrôle d'accès

**Résultat** : Sécurité maximale + APIs fonctionnelles ✅
