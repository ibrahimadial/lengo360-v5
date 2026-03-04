import { useState, useEffect } from 'react';

/**
 * MODE DEBUG - VERSION SIMPLIFIÉE
 * Cette version désactive toutes les détections IP et force GNF
 * Utilisez ce fichier pour tester si le problème vient de la détection de devise
 */

interface CountryInfo {
  code: string;
  name: string;
  currency: string;
}

export function useVisitorCurrency() {
  const [currency, setCurrency] = useState<string>('GNF');
  const [countryCode, setCountryCode] = useState<string | null>('GN');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    // MODE DEBUG : Forcer la devise Guinéenne sans aucune détection
        setCurrency('GNF');
    setCountryCode('GN');
    setLoading(false);

    // Sauvegarder dans localStorage pour cohérence
    localStorage.setItem('visitor_currency', 'GNF');
    localStorage.setItem('visitor_country', 'GN');
    localStorage.setItem('visitor_currency_timestamp', Date.now().toString());
  }, []);

  const updateCurrency = (newCurrency: string, newCountryCode?: string) => {
        setCurrency(newCurrency);
    if (newCountryCode) {
      setCountryCode(newCountryCode);
    }

    localStorage.setItem('visitor_currency', newCurrency);
    if (newCountryCode) {
      localStorage.setItem('visitor_country', newCountryCode);
    }
    localStorage.setItem('visitor_currency_timestamp', Date.now().toString());

    const event = new CustomEvent('currencyChanged', {
      detail: { currency: newCurrency, countryCode: newCountryCode }
    });
    window.dispatchEvent(event);
  };

  return { currency, countryCode, loading, updateCurrency };
}
