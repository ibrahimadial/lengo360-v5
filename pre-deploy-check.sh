#!/bin/bash

# Script de vérification pré-déploiement Lengo360
# Ce script vérifie que tout est prêt pour le déploiement

echo "================================"
echo "LENGO360 - VERIFICATION PRE-DEPLOIEMENT"
echo "================================"
echo ""

# Couleurs
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

ERRORS=0
WARNINGS=0

# 1. Vérifier que nous sommes dans le bon dossier
echo "1. Vérification du projet..."
if [ ! -f "package.json" ]; then
    echo -e "${RED}✗ Erreur: package.json non trouvé${NC}"
    echo "  Vous devez exécuter ce script depuis la racine du projet"
    exit 1
fi

if grep -q "lengo360" package.json; then
    echo -e "${GREEN}✓ Projet Lengo360 détecté${NC}"
else
    echo -e "${YELLOW}⚠ Attention: Le package.json ne semble pas être celui de Lengo360${NC}"
    WARNINGS=$((WARNINGS + 1))
fi

# 2. Vérifier Node et npm
echo ""
echo "2. Vérification Node.js et npm..."
if command -v node &> /dev/null; then
    NODE_VERSION=$(node -v)
    echo -e "${GREEN}✓ Node.js installé: $NODE_VERSION${NC}"
else
    echo -e "${RED}✗ Node.js n'est pas installé${NC}"
    ERRORS=$((ERRORS + 1))
fi

if command -v npm &> /dev/null; then
    NPM_VERSION=$(npm -v)
    echo -e "${GREEN}✓ npm installé: $NPM_VERSION${NC}"
else
    echo -e "${RED}✗ npm n'est pas installé${NC}"
    ERRORS=$((ERRORS + 1))
fi

# 3. Vérifier node_modules
echo ""
echo "3. Vérification des dépendances..."
if [ -d "node_modules" ]; then
    echo -e "${GREEN}✓ node_modules présent${NC}"
else
    echo -e "${RED}✗ node_modules manquant - Lancez: npm install${NC}"
    ERRORS=$((ERRORS + 1))
fi

# 4. Vérifier fichier .env
echo ""
echo "4. Vérification du fichier .env..."
if [ -f ".env" ]; then
    echo -e "${GREEN}✓ Fichier .env présent${NC}"

    # Vérifier les variables obligatoires
    if grep -q "VITE_SUPABASE_URL=" .env && ! grep -q "VITE_SUPABASE_URL=https://votre-projet.supabase.co" .env; then
        echo -e "${GREEN}  ✓ VITE_SUPABASE_URL configurée${NC}"
    else
        echo -e "${RED}  ✗ VITE_SUPABASE_URL non configurée ou valeur par défaut${NC}"
        ERRORS=$((ERRORS + 1))
    fi

    if grep -q "VITE_SUPABASE_ANON_KEY=" .env && ! grep -q "VITE_SUPABASE_ANON_KEY=votre_clé" .env; then
        echo -e "${GREEN}  ✓ VITE_SUPABASE_ANON_KEY configurée${NC}"
    else
        echo -e "${RED}  ✗ VITE_SUPABASE_ANON_KEY non configurée ou valeur par défaut${NC}"
        ERRORS=$((ERRORS + 1))
    fi

    if grep -q "VITE_PUBLIC_URL=" .env && ! grep -q "VITE_PUBLIC_URL=https://votre-domaine.com" .env; then
        echo -e "${GREEN}  ✓ VITE_PUBLIC_URL configurée${NC}"
    else
        echo -e "${YELLOW}  ⚠ VITE_PUBLIC_URL non configurée ou valeur par défaut${NC}"
        WARNINGS=$((WARNINGS + 1))
    fi
else
    echo -e "${RED}✗ Fichier .env manquant${NC}"
    echo "  Copiez .env.example vers .env et configurez-le"
    ERRORS=$((ERRORS + 1))
fi

# 5. Vérifier fichier .htaccess
echo ""
echo "5. Vérification du fichier .htaccess..."
if [ -f ".htaccess" ]; then
    echo -e "${GREEN}✓ Fichier .htaccess présent${NC}"

    # Vérifier contenu critique
    if grep -q "RewriteEngine On" .htaccess; then
        echo -e "${GREEN}  ✓ RewriteEngine activé${NC}"
    else
        echo -e "${RED}  ✗ RewriteEngine non activé dans .htaccess${NC}"
        ERRORS=$((ERRORS + 1))
    fi

    if grep -q "Content-Security-Policy" .htaccess; then
        echo -e "${GREEN}  ✓ CSP headers configurés${NC}"
    else
        echo -e "${YELLOW}  ⚠ CSP headers manquants${NC}"
        WARNINGS=$((WARNINGS + 1))
    fi
else
    echo -e "${RED}✗ Fichier .htaccess manquant${NC}"
    ERRORS=$((ERRORS + 1))
fi

# 6. Test du build
echo ""
echo "6. Test du build de production..."
echo "   (Cette étape peut prendre quelques minutes)"

# Supprimer ancien dossier dist
if [ -d "dist" ]; then
    rm -rf dist
fi

# Lancer le build
if npm run build &> /tmp/lengo-build.log; then
    echo -e "${GREEN}✓ Build réussi${NC}"

    # Vérifier que dist existe et contient des fichiers
    if [ -d "dist" ] && [ "$(ls -A dist)" ]; then
        echo -e "${GREEN}  ✓ Dossier dist créé avec fichiers${NC}"

        # Vérifier index.html
        if [ -f "dist/index.html" ]; then
            echo -e "${GREEN}  ✓ index.html présent${NC}"
        else
            echo -e "${RED}  ✗ index.html manquant dans dist${NC}"
            ERRORS=$((ERRORS + 1))
        fi

        # Vérifier dossier assets
        if [ -d "dist/assets" ]; then
            ASSET_COUNT=$(ls dist/assets | wc -l)
            echo -e "${GREEN}  ✓ Dossier assets présent ($ASSET_COUNT fichiers)${NC}"
        else
            echo -e "${RED}  ✗ Dossier assets manquant${NC}"
            ERRORS=$((ERRORS + 1))
        fi
    else
        echo -e "${RED}  ✗ Dossier dist vide ou manquant${NC}"
        ERRORS=$((ERRORS + 1))
    fi
else
    echo -e "${RED}✗ Le build a échoué${NC}"
    echo "  Consultez les logs: /tmp/lengo-build.log"
    ERRORS=$((ERRORS + 1))
fi

# 7. Vérifier la taille du build
echo ""
echo "7. Analyse de la taille du build..."
if [ -d "dist" ]; then
    DIST_SIZE=$(du -sh dist | cut -f1)
    echo -e "${GREEN}✓ Taille totale du build: $DIST_SIZE${NC}"

    # Vérifier si trop gros (> 100MB)
    DIST_SIZE_MB=$(du -sm dist | cut -f1)
    if [ "$DIST_SIZE_MB" -gt 100 ]; then
        echo -e "${YELLOW}  ⚠ Le build est assez volumineux (> 100MB)${NC}"
        echo "    Cela peut ralentir l'upload FTP"
        WARNINGS=$((WARNINGS + 1))
    fi
fi

# 8. Vérifier fichiers sensibles à ne pas déployer
echo ""
echo "8. Vérification fichiers sensibles..."
SENSITIVE_FILES=(".env" "node_modules" ".git" "src" "supabase")
for file in "${SENSITIVE_FILES[@]}"; do
    if [ -e "$file" ]; then
        echo -e "${GREEN}  ✓ $file trouvé (NE PAS uploader)${NC}"
    fi
done

# Résumé final
echo ""
echo "================================"
echo "RESUME"
echo "================================"

if [ $ERRORS -eq 0 ] && [ $WARNINGS -eq 0 ]; then
    echo -e "${GREEN}✓ TOUT EST PRET POUR LE DEPLOIEMENT !${NC}"
    echo ""
    echo "Prochaines étapes:"
    echo "1. Uploader le contenu de dist/ vers votre serveur"
    echo "2. Uploader .htaccess à la racine"
    echo "3. Configurer SSL/HTTPS"
    echo "4. Tester le site déployé"
    echo ""
    echo "Consultez CHECKLIST-DEPLOIEMENT.md pour les détails"
    exit 0
elif [ $ERRORS -eq 0 ]; then
    echo -e "${YELLOW}⚠ Prêt avec $WARNINGS avertissement(s)${NC}"
    echo ""
    echo "Vous pouvez déployer mais vérifiez les avertissements ci-dessus"
    exit 0
else
    echo -e "${RED}✗ $ERRORS erreur(s) et $WARNINGS avertissement(s) détecté(s)${NC}"
    echo ""
    echo "Corrigez les erreurs avant de déployer"
    exit 1
fi
