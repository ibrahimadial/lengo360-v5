#!/bin/bash

# Script de déploiement rapide pour la version Cloudflare-safe

echo "🚀 DÉPLOIEMENT LENGO360 - VERSION CLOUDFLARE-SAFE"
echo "=================================================="
echo ""

# Couleurs
GREEN='\033[0;32m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m' # No Color

# Vérifier que nous sommes dans le bon dossier
if [ ! -f "package.json" ]; then
    echo -e "${RED}❌ Erreur : package.json introuvable${NC}"
    echo "   Assurez-vous d'être dans le dossier racine du projet"
    exit 1
fi

# Vérifier que dist/ existe
if [ ! -d "dist" ]; then
    echo -e "${YELLOW}⚠️  Le dossier dist/ n'existe pas${NC}"
    echo "   Lancement du build..."
    npm run build
    if [ $? -ne 0 ]; then
        echo -e "${RED}❌ Erreur lors du build${NC}"
        exit 1
    fi
fi

echo ""
echo -e "${GREEN}✅ Fichiers de production prêts dans dist/${NC}"
echo ""

# Afficher la taille du build
echo -e "${BLUE}📦 Taille du build :${NC}"
du -sh dist/
echo ""

# Afficher les fichiers principaux
echo -e "${BLUE}📄 Fichiers principaux :${NC}"
ls -lh dist/assets/*.js | head -5
echo ""

# Informations sur le déploiement
echo -e "${YELLOW}📋 INSTRUCTIONS DE DÉPLOIEMENT :${NC}"
echo ""
echo "1. Connectez-vous à votre serveur (FTP, SFTP ou SSH)"
echo ""
echo "2. Uploadez TOUT le contenu de dist/ vers votre dossier web :"
echo "   Source locale : ./dist/*"
echo "   Destination serveur : /var/www/html/ (ou votre web root)"
echo ""
echo "3. Remplacez les anciens fichiers si demandé"
echo ""
echo "4. IMPORTANT : Videz le cache Cloudflare :"
echo "   - Dashboard Cloudflare → lengo360.com"
echo "   - Caching → Configuration"
echo "   - Purge Everything"
echo ""
echo "5. Attendez 2-3 minutes puis testez :"
echo "   - Navigation privée"
echo "   - Videz cache navigateur (Ctrl+Shift+Del)"
echo "   - Accédez à https://lengo360.com"
echo ""

# Options de déploiement
echo -e "${YELLOW}💡 OPTIONS RAPIDES :${NC}"
echo ""
echo "Pour créer une archive zip à uploader :"
echo "   zip -r lengo360-production.zip dist/"
echo ""
echo "Pour déployer via rsync (si SSH configuré) :"
echo "   rsync -avz --delete dist/ user@server:/var/www/html/"
echo ""
echo "Pour déployer via SCP (si SSH configuré) :"
echo "   scp -r dist/* user@server:/var/www/html/"
echo ""

# Résumé des changements
echo -e "${GREEN}✨ CHANGEMENTS APPLIQUÉS :${NC}"
echo ""
echo "✅ Widgets (Tidio, Axeptio) : Chargement différé (1-2s)"
echo "✅ Détection devise : Délai 500ms, cache 7 jours"
echo "✅ Analytics : Chargement après 3s"
echo "✅ Pattern Cloudflare-safe : Requêtes espacées"
echo ""

echo -e "${GREEN}🎯 RÉSULTAT ATTENDU :${NC}"
echo "Plus aucun utilisateur ne devrait être bloqué par Cloudflare"
echo ""

# Proposer de créer une archive
read -p "Voulez-vous créer une archive zip pour upload FTP ? (o/n) " -n 1 -r
echo ""
if [[ $REPLY =~ ^[OoYy]$ ]]; then
    echo "Création de l'archive..."
    zip -r lengo360-production-$(date +%Y%m%d-%H%M%S).zip dist/
    echo -e "${GREEN}✅ Archive créée${NC}"
    echo "Vous pouvez maintenant l'uploader via FTP"
fi

echo ""
echo -e "${GREEN}✅ Prêt pour le déploiement !${NC}"
echo ""
echo "📖 Consultez FIX-CLOUDFLARE-GLOBAL-USERS.md pour plus de détails"
echo ""
