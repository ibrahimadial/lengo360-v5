@echo off
REM Script de déploiement de l'edge function send-email (Windows)

echo ================================================================
echo   Deploiement de l'Edge Function send-email
echo ================================================================
echo.

REM Verifier que Supabase CLI est installe
where supabase >nul 2>nul
if %errorlevel% neq 0 (
    echo X Supabase CLI n'est pas installe.
    echo.
    echo Pour installer Supabase CLI, executez :
    echo.
    echo   npm install -g supabase
    echo.
    exit /b 1
)

echo OK Supabase CLI detecte
echo.

REM Verifier qu'on est dans le bon repertoire
if not exist "supabase\functions\send-email" (
    echo X Le dossier supabase\functions\send-email n'existe pas.
    echo   Assurez-vous d'etre a la racine du projet.
    exit /b 1
)

echo OK Dossier de la fonction trouve
echo.

REM Verification de la connexion
echo Verification de la connexion Supabase...
echo.

supabase projects list >nul 2>nul
if %errorlevel% neq 0 (
    echo X Vous n'etes pas connecte a Supabase.
    echo.
    echo Connexion a Supabase...
    echo.
    supabase login

    if %errorlevel% neq 0 (
        echo X Echec de la connexion
        exit /b 1
    )
)

echo OK Connecte a Supabase
echo.

REM Lister les projets
echo Vos projets Supabase :
echo.
supabase projects list
echo.

REM Demander le project ref
set /p PROJECT_REF="Entrez le Project Ref (colonne de gauche) : "

if "%PROJECT_REF%"=="" (
    echo X Project Ref manquant
    exit /b 1
)

REM Lier le projet
echo.
echo Liaison avec le projet %PROJECT_REF%...
echo.

supabase link --project-ref %PROJECT_REF%

if %errorlevel% neq 0 (
    echo X Echec de la liaison
    exit /b 1
)

echo OK Projet lie
echo.

REM Deployer la fonction
echo Deploiement de l'edge function send-email...
echo.

supabase functions deploy send-email --no-verify-jwt

if %errorlevel% neq 0 (
    echo X Echec du deploiement
    exit /b 1
)

echo.
echo ================================================================
echo   OK Edge function send-email deployee avec succes !
echo ================================================================
echo.
echo L'envoi d'emails devrait maintenant fonctionner !
echo.
echo Pour tester :
echo   1. Ouvrez votre application
echo   2. Allez sur un bon de commande
echo   3. Cliquez sur 'Envoyer par email'
echo.
echo En cas de probleme :
echo   - Verifiez vos parametres email dans Parametres ^> Email
echo   - Ouvrez la console du navigateur (F12) pour voir les logs
echo.
pause
