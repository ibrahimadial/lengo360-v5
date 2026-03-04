#!/bin/bash

# Script pour migrer toutes les Edge Functions vers le nouveau système de gestion d'erreurs
# Ce script NE FAIT QUE LE DÉPLOIEMENT - la migration du code doit être faite manuellement

echo "========================================="
echo "  DÉPLOIEMENT DES EDGE FUNCTIONS"
echo "========================================="
echo ""

# Couleurs pour les messages
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Compteurs
DEPLOYED=0
FAILED=0

# Fonction pour déployer une Edge Function
deploy_function() {
    local func_name=$1
    local verify_jwt=${2:-true}

    echo -n "Déploiement de ${func_name}... "

    # Note: Cette commande doit être adaptée selon votre outil de déploiement
    # Ici on suppose l'utilisation de supabase CLI
    if supabase functions deploy "$func_name" --no-verify-jwt 2>/dev/null; then
        echo -e "${GREEN}✓${NC}"
        ((DEPLOYED++))
        return 0
    else
        echo -e "${RED}✗${NC}"
        ((FAILED++))
        return 1
    fi
}

echo "📋 Fonctions d'authentification..."
echo "-----------------------------------"
deploy_function "secure-app-login" true
deploy_function "reset-user-password" false
deploy_function "admin-reset-password" true
deploy_function "activate-user-account" true
deploy_function "verify-mfa-code" false
deploy_function "setup-totp-mfa" true
echo ""

echo "💰 Fonctions de paiement..."
echo "-----------------------------------"
deploy_function "lengo-pay-payment" false
deploy_function "lengo-pay-webhook" false
deploy_function "check-payment-status" true
deploy_function "subscription-payment" false
deploy_function "network-pack-payment" false
deploy_function "generate-payment-link" true
deploy_function "pay-invoice-public" false
deploy_function "simulate-payment-success" false
echo ""

echo "📧 Fonctions de communication..."
echo "-----------------------------------"
deploy_function "send-otp-email" false
deploy_function "send-lengo-sms" true
deploy_function "send-quick-sms" true
deploy_function "send-invoice-sms" true
deploy_function "send-invoice-reminder" true
deploy_function "send-test-email" true
deploy_function "send-whatsapp-message" true
deploy_function "send-platform-sms" false
deploy_function "send-platform-quick-sms" false
deploy_function "send-platform-campaign" false
deploy_function "send-subscription-expiry-reminders" false
echo ""

echo "🏢 Fonctions portail admin..."
echo "-----------------------------------"
deploy_function "portal-admin-login" false
deploy_function "portal-admin-secure-login" false
deploy_function "portal-admin-stats" true
deploy_function "portal-admin-stats-secure" true
deploy_function "portal-admin-companies" true
deploy_function "portal-admin-subscriptions" true
deploy_function "portal-admin-subscription-plans" true
deploy_function "portal-admin-tickets" true
deploy_function "portal-admin-blog" true
deploy_function "portal-admin-network-packs" true
deploy_function "portal-admin-modules" true
deploy_function "portal-admin-integration-requests" true
deploy_function "portal-send-test-email" true
echo ""

echo "🛠️ Fonctions utilitaires..."
echo "-----------------------------------"
deploy_function "convert-currency" true
deploy_function "detect-visitor-location" false
deploy_function "verify-turnstile" false
deploy_function "shorten-url" true
deploy_function "generate-sitemap" false
deploy_function "archive-old-posts" false
deploy_function "subscribe-newsletter" false
echo ""

echo "📄 Fonctions documents..."
echo "-----------------------------------"
deploy_function "generate-order-link" true
deploy_function "purchase-document" false
deploy_function "check-document-payment-status" false
deploy_function "document-payment-callback" false
echo ""

echo "☁️ Fonctions pCloud..."
echo "-----------------------------------"
deploy_function "upload-to-pcloud" true
deploy_function "download-from-pcloud" true
deploy_function "delete-from-pcloud" true
deploy_function "list-pcloud-files" true
echo ""

echo "🔐 Fonctions sécurité..."
echo "-----------------------------------"
deploy_function "scan-file-antivirus" true
echo ""

echo "🎫 Fonctions Wallet..."
echo "-----------------------------------"
deploy_function "generate-apple-wallet-pass" true
deploy_function "generate-google-wallet-pass" true
echo ""

echo "🤖 Fonctions IA..."
echo "-----------------------------------"
deploy_function "yiri-ai-chat" true
deploy_function "extract-receipt-data" true
echo ""

echo "👤 Fonctions utilisateurs..."
echo "-----------------------------------"
deploy_function "create-app-user" false
deploy_function "delete-app-user" true
echo ""

echo "🧪 Fonctions de test..."
echo "-----------------------------------"
deploy_function "test-lengo-pay" false
deploy_function "test-lengo-api" false
echo ""

echo ""
echo "========================================="
echo "  RÉSUMÉ DU DÉPLOIEMENT"
echo "========================================="
echo -e "✅ Déployées avec succès : ${GREEN}${DEPLOYED}${NC}"
echo -e "❌ Échecs                : ${RED}${FAILED}${NC}"
echo -e "📊 Total                 : $((DEPLOYED + FAILED))"
echo ""

if [ $FAILED -eq 0 ]; then
    echo -e "${GREEN}🎉 Tous les déploiements ont réussi !${NC}"
    exit 0
else
    echo -e "${YELLOW}⚠️  Certains déploiements ont échoué. Vérifiez les logs ci-dessus.${NC}"
    exit 1
fi
