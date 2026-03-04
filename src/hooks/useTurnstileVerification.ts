import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';

export function useTurnstileVerification() {
  const [needsVerification, setNeedsVerification] = useState<boolean | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    checkTurnstileStatus();
  }, []);

  const isProtectedPage = (protectedPages: string[]): boolean => {
    const currentPath = window.location.pathname;

    // Vérifier si la page actuelle fait partie des pages protégées
    return protectedPages.some(page => {
      // Correspondance exacte ou début de chemin
      return currentPath === page || currentPath.startsWith(page + '/');
    });
  };

  const checkTurnstileStatus = async () => {
    try {
      const verified = sessionStorage.getItem('turnstile_verified');
      const timestamp = sessionStorage.getItem('turnstile_timestamp');

      if (verified === 'true' && timestamp) {
        const verifiedTime = parseInt(timestamp, 10);
        const hoursSinceVerification = (Date.now() - verifiedTime) / (1000 * 60 * 60);

        if (hoursSinceVerification < 24) {
          setNeedsVerification(false);
          setIsLoading(false);
          return;
        }

        sessionStorage.removeItem('turnstile_verified');
        sessionStorage.removeItem('turnstile_timestamp');
      }

      const { data, error } = await supabase
        .from('platform_settings')
        .select('turnstile_enabled, turnstile_strict_mode, turnstile_protected_pages')
        .maybeSingle();

      if (error) {
        // En cas d'erreur de connexion, ne pas bloquer
                setNeedsVerification(false);
      } else {
        // Vérifier si Turnstile est activé ET si on est sur une page protégée
        const turnstileEnabled = data?.turnstile_enabled || false;
        const protectedPages = data?.turnstile_protected_pages || ['/login', '/signup', '/register', '/forgot-password', '/reset-password', '/portal-login'];
        const onProtectedPage = isProtectedPage(protectedPages);

        // Si Turnstile activé mais mode tolérant et déjà bypass, ne pas re-vérifier
        const isBypassed = sessionStorage.getItem('turnstile_bypassed') === 'true';
        if (turnstileEnabled && isBypassed && !data?.turnstile_strict_mode) {
          setNeedsVerification(false);
        } else {
          // Activer Turnstile uniquement si activé ET sur une page protégée
          setNeedsVerification(turnstileEnabled && onProtectedPage);
        }
      }
    } catch (err) {
      setNeedsVerification(false);
    } finally {
      setIsLoading(false);
    }
  };

  const handleVerified = () => {
    setNeedsVerification(false);
  };

  return { needsVerification, isLoading, handleVerified };
}
