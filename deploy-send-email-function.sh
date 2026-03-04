#!/bin/bash

# Script de déploiement de l'edge function send-email
# Usage: ./deploy-send-email-function.sh

echo "╔══════════════════════════════════════════════════════════╗"
echo "║  Déploiement de l'Edge Function send-email              ║"
echo "╚══════════════════════════════════════════════════════════╝"
echo ""

# Vérifier que Supabase CLI est installé
if ! command -v supabase &> /dev/null; then
    echo "❌ Supabase CLI n'est pas installé."
    echo ""
    echo "📦 Installation de Supabase CLI..."
    echo ""
    echo "Pour installer Supabase CLI, exécutez :"
    echo ""
    echo "  npm install -g supabase"
    echo ""
    echo "Ou avec Homebrew (macOS/Linux) :"
    echo ""
    echo "  brew install supabase/tap/supabase"
    echo ""
    exit 1
fi

echo "✓ Supabase CLI détecté"
echo ""

# Vérifier qu'on est dans le bon répertoire
if [ ! -d "supabase/functions/send-email" ]; then
    echo "❌ Le dossier supabase/functions/send-email n'existe pas."
    echo "   Assurez-vous d'être à la racine du projet."
    exit 1
fi

echo "✓ Dossier de la fonction trouvé"
echo ""

# Vérifier la connexion à Supabase
echo "🔍 Vérification de la connexion Supabase..."
echo ""

if ! supabase projects list &> /dev/null; then
    echo "❌ Vous n'êtes pas connecté à Supabase."
    echo ""
    echo "🔐 Connexion à Supabase..."
    echo ""
    echo "Vous allez être redirigé vers le navigateur pour vous connecter."
    echo ""
    supabase login

    if [ $? -ne 0 ]; then
        echo "❌ Échec de la connexion"
        exit 1
    fi
fi

echo "✓ Connecté à Supabase"
echo ""

# Lister les projets
echo "📋 Vos projets Supabase :"
echo ""
supabase projects list
echo ""

# Demander le project ref
read -p "📝 Entrez le Project Ref (colonne de gauche) : " PROJECT_REF

if [ -z "$PROJECT_REF" ]; then
    echo "❌ Project Ref manquant"
    exit 1
fi

# Lier le projet
echo ""
echo "🔗 Liaison avec le projet $PROJECT_REF..."
echo ""

supabase link --project-ref "$PROJECT_REF"

if [ $? -ne 0 ]; then
    echo "❌ Échec de la liaison"
    exit 1
fi

echo "✓ Projet lié"
echo ""

# Déployer la fonction
echo "🚀 Déploiement de l'edge function send-email..."
echo ""

supabase functions deploy send-email --no-verify-jwt

if [ $? -ne 0 ]; then
    echo "❌ Échec du déploiement"
    exit 1
fi

echo ""
echo "╔══════════════════════════════════════════════════════════╗"
echo "║  ✅ Edge function send-email déployée avec succès !     ║"
echo "╚══════════════════════════════════════════════════════════╝"
echo ""
echo "🎉 L'envoi d'emails devrait maintenant fonctionner !"
echo ""
echo "📝 Pour tester :"
echo "   1. Ouvrez votre application"
echo "   2. Allez sur un bon de commande"
echo "   3. Cliquez sur 'Envoyer par email'"
echo ""
echo "💡 En cas de problème :"
echo "   - Vérifiez vos paramètres email dans Paramètres > Email"
echo "   - Ouvrez la console du navigateur (F12) pour voir les logs"
echo ""
