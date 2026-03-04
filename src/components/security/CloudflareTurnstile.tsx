import React, { useEffect, useRef, useState } from 'react';
import { Shield, Loader2 } from 'lucide-react';
import { supabase } from '../../lib/supabase';

interface CloudflareTurnstileProps {
  onVerified: () => void;
}

declare global {
  interface Window {
    turnstile?: {
      render: (container: string | HTMLElement, options: {
        sitekey: string;
        callback: (token: string) => void;
        'error-callback'?: () => void;
        theme?: 'light' | 'dark' | 'auto';
        size?: 'normal' | 'compact';
      }) => string;
      remove: (widgetId: string) => void;
    };
    onloadTurnstileCallback?: () => void;
  }
}

export default function CloudflareTurnstile({ onVerified }: CloudflareTurnstileProps) {
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [siteKey, setSiteKey] = useState<string | null>(null);
  const [isVerifying, setIsVerifying] = useState(false);
  const [strictMode, setStrictMode] = useState(true);
  const [timeoutSeconds, setTimeoutSeconds] = useState(10);
  const [secondsElapsed, setSecondsElapsed] = useState(0);
  const turnstileRef = useRef<HTMLDivElement>(null);
  const widgetIdRef = useRef<string | null>(null);
  const retryCountRef = useRef<number>(0);
  const isInitializedRef = useRef<boolean>(false);
  const timeoutIdRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    loadTurnstileSettings();
  }, []);

  // Timer pour le mode tolérant
  useEffect(() => {
    if (isLoading || isVerifying) return;

    // Compteur de secondes
    const countInterval = setInterval(() => {
      setSecondsElapsed(prev => prev + 1);
    }, 1000);

    // Déblocage automatique après le timeout configuré en mode tolérant
    if (!strictMode && timeoutSeconds > 0) {
      timeoutIdRef.current = setTimeout(() => {
                sessionStorage.setItem('turnstile_verified', 'true');
        sessionStorage.setItem('turnstile_timestamp', Date.now().toString());
        sessionStorage.setItem('turnstile_bypassed', 'true');
        onVerified();
      }, timeoutSeconds * 1000);
    }

    return () => {
      clearInterval(countInterval);
      if (timeoutIdRef.current) clearTimeout(timeoutIdRef.current);
    };
  }, [isLoading, isVerifying, strictMode, timeoutSeconds]);

  const loadTurnstileSettings = async () => {
    try {
      const hostname = window.location.hostname;
      const isDevEnvironment =
        hostname === 'localhost' ||
        hostname === '127.0.0.1' ||
        hostname.includes('webcontainer-api.io') ||
        hostname.includes('stackblitz.io') ||
        hostname.includes('codesandbox.io');

      if (isDevEnvironment) {
        sessionStorage.setItem('turnstile_verified', 'true');
        sessionStorage.setItem('turnstile_timestamp', Date.now().toString());
        onVerified();
        return;
      }

      const { data, error } = await supabase
        .from('platform_settings')
        .select('turnstile_enabled, turnstile_site_key, turnstile_strict_mode, turnstile_timeout_seconds')
        .single();

      if (error) throw error;

      if (!data?.turnstile_enabled) {
        onVerified();
        return;
      }

      // Configurer le mode et timeout
      setStrictMode(data?.turnstile_strict_mode ?? false);
      setTimeoutSeconds(data?.turnstile_timeout_seconds ?? 10);

      if (!data?.turnstile_site_key) {
        // En mode tolérant, on laisse passer même sans clé
        if (!data?.turnstile_strict_mode) {
                    sessionStorage.setItem('turnstile_verified', 'true');
          sessionStorage.setItem('turnstile_timestamp', Date.now().toString());
          onVerified();
          return;
        }
        setError('Configuration Turnstile manquante');
        setIsLoading(false);
        return;
      }

      setSiteKey(data.turnstile_site_key);
      loadTurnstileScript(data.turnstile_site_key);
    } catch (err) {
      setError('Erreur de chargement');
      setIsLoading(false);
    }
  };

  const loadTurnstileScript = (key: string) => {

    if (document.querySelector('script[src*="challenges.cloudflare.com"]')) {
      initializeTurnstile(key);
      return;
    }

    const script = document.createElement('script');
    script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js';
    script.async = true;
    script.defer = true;
    script.onload = () => {
      initializeTurnstile(key);
    };
    script.onerror = (e) => {
      
      // En mode tolérant, on laisse passer
      if (!strictMode) {
                sessionStorage.setItem('turnstile_verified', 'true');
        sessionStorage.setItem('turnstile_timestamp', Date.now().toString());
        sessionStorage.setItem('turnstile_bypassed', 'true');
        onVerified();
        return;
      }

      setError('La vérification de sécurité est temporairement indisponible. Veuillez réessayer dans quelques instants.');
      setIsLoading(false);
    };
    document.head.appendChild(script);
  };

  const initializeTurnstile = (key: string) => {
    if (isInitializedRef.current) {
      return;
    }

    if (!window.turnstile || !turnstileRef.current) {
      retryCountRef.current += 1;

      if (retryCountRef.current >= 50) {
        setError('La vérification de sécurité ne peut pas se charger. Veuillez recharger la page ou réessayer plus tard.');
        setIsLoading(false);
        return;
      }

      setTimeout(() => initializeTurnstile(key), 100);
      return;
    }

    isInitializedRef.current = true;
    setIsLoading(false);

    try {
      widgetIdRef.current = window.turnstile.render(turnstileRef.current, {
        sitekey: key,
        callback: handleVerification,
        'error-callback': handleError,
        theme: 'light',
        size: 'normal',
      });
    } catch (err) {
      setError('Une erreur est survenue lors du chargement de la vérification de sécurité. Veuillez réessayer.');
      isInitializedRef.current = false;
    }
  };

  const handleVerification = async (token: string) => {
    setIsVerifying(true);
    setError(null);

    try {
      const apiUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/verify-turnstile`;
      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ token }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.error || 'Vérification échouée');
      }

      sessionStorage.setItem('turnstile_verified', 'true');
      sessionStorage.setItem('turnstile_timestamp', Date.now().toString());
      onVerified();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Vérification échouée');
      setIsVerifying(false);
    }
  };

  const handleError = () => {
    // En mode tolérant, le déblocage automatique s'occupera de l'accès
    if (!strictMode) {
      setError('La vérification a rencontré un problème. Déblocage automatique en cours...');
    } else {
      setError('La vérification de sécurité a échoué. Veuillez réessayer ou recharger la page.');
    }
    setIsVerifying(false);
  };

  useEffect(() => {
    return () => {
      if (widgetIdRef.current && window.turnstile) {
        try {
          window.turnstile.remove(widgetIdRef.current);
        } catch (err) {
        }
      }
    };
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-slate-100 flex items-center justify-center p-4">
      <div className="bg-white rounded-lg shadow-xl p-8 max-w-md w-full">
        <div className="text-center mb-6">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-blue-100 rounded-full mb-4">
            <Shield className="w-8 h-8 text-blue-600" />
          </div>
          <h2 className="text-2xl font-bold text-gray-900 mb-2">
            Vérification de sécurité
          </h2>
          <p className="text-gray-600">
            {strictMode
              ? 'Veuillez compléter la vérification pour continuer'
              : 'Vérification optionnelle - Déblocage automatique dans quelques secondes'
            }
          </p>
          {!strictMode && timeoutSeconds > 0 && secondsElapsed < timeoutSeconds && (
            <div className="mt-3">
              <p className="text-sm text-blue-600 font-medium">
                Déblocage automatique dans {timeoutSeconds - secondsElapsed}s...
              </p>
              <div className="w-full bg-gray-200 rounded-full h-2 mt-2">
                <div
                  className="bg-blue-600 h-2 rounded-full transition-all duration-1000"
                  style={{ width: `${(secondsElapsed / timeoutSeconds) * 100}%` }}
                ></div>
              </div>
            </div>
          )}
        </div>

        <div className="flex flex-col items-center">
          <div ref={turnstileRef} className="mb-4"></div>

          {isLoading && (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="w-8 h-8 text-blue-600 animate-spin" />
            </div>
          )}

          {isVerifying && (
            <div className="flex items-center gap-2 text-blue-600 mt-4">
              <Loader2 className="w-5 h-5 animate-spin" />
              <span>Vérification en cours...</span>
            </div>
          )}

          {error && (
            <div className="mt-4 p-4 bg-red-50 border border-red-200 rounded-lg w-full">
              <p className="text-red-700 text-sm text-center">{error}</p>
              <div className="mt-3 flex justify-center">
                <button
                  onClick={() => window.location.reload()}
                  className="px-4 py-2 bg-blue-600 text-white text-sm rounded-lg hover:bg-blue-700 transition-colors"
                >
                  Recharger la page
                </button>
              </div>
            </div>
          )}
        </div>

        <div className="mt-6 text-center text-xs text-gray-500">
          <p>Protégé par Cloudflare Turnstile</p>
        </div>
      </div>
    </div>
  );
}
