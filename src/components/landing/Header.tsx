import { useState, useEffect } from 'react';
import { Menu, X, Sparkles, Globe, LogIn } from 'lucide-react';
import { getAppUrl } from '../../utils/navigation';
import { supabase } from '../../lib/supabase';
import { useVisitorCurrency } from '../../hooks/useVisitorCurrency';

const COUNTRY_FLAGS: Record<string, string> = {
  'GN': '🇬🇳',
  'MA': '🇲🇦',
  'CI': '🇨🇮',
  'SN': '🇸🇳'
};

interface Country {
  code: string;
  name: string;
  currency: string;
  flag: string;
}

export default function Header() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [defaultPlanId, setDefaultPlanId] = useState<string>('');
  const [platformLogo, setPlatformLogo] = useState<string>('');
  const [logoLoaded, setLogoLoaded] = useState(false);
  const [showCurrencySelector, setShowCurrencySelector] = useState(false);
  const [availableCountries, setAvailableCountries] = useState<Country[]>([]);
  const { currency, updateCurrency } = useVisitorCurrency();

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 20);
    };
    window.addEventListener('scroll', handleScroll);

    loadPlatformSettings();

    setTimeout(() => {
      loadDefaultPlan();
    }, 300);

    setTimeout(() => {
      loadActiveCurrencies();
    }, 600);

    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as HTMLElement;
      if (!target.closest('.currency-selector')) {
        setShowCurrencySelector(false);
      }
    };

    if (showCurrencySelector) {
      document.addEventListener('click', handleClickOutside);
    }

    return () => {
      document.removeEventListener('click', handleClickOutside);
    };
  }, [showCurrencySelector]);

  const loadDefaultPlan = async () => {
    try {
      const { data, error } = await supabase
        .from('subscription_plans')
        .select('id')
        .eq('is_active', true)
        .order('price_monthly', { ascending: true })
        .limit(1)
        .maybeSingle();

      if (error) throw error;
      if (data) {
        setDefaultPlanId(data.id);
      }
    } catch (error) {
    }
  };

  const loadPlatformSettings = async () => {
    try {
      const { data, error } = await supabase
        .from('platform_settings')
        .select('platform_logo_url')
        .maybeSingle();

      if (error) throw error;
      if (data?.platform_logo_url) {
        // Précharger l'image avant de l'afficher
        const img = new Image();
        img.onload = () => {
          setPlatformLogo(data.platform_logo_url);
          setLogoLoaded(true);
        };
        img.onerror = () => {
          setLogoLoaded(true);
        };
        img.src = data.platform_logo_url;
      } else {
        setLogoLoaded(true);
      }
    } catch (error) {
      setLogoLoaded(true);
    }
  };

  const loadActiveCurrencies = async () => {
    try {
      const { data, error } = await supabase
        .from('active_countries')
        .select('code, name, currency')
        .eq('is_active', true)
        .order('name');

      if (error) throw error;

      // Chaque pays a son propre bouton
      const countries: Country[] = data?.map(country => ({
        code: country.code,
        name: country.name,
        currency: country.currency,
        flag: COUNTRY_FLAGS[country.code] || '🌍'
      })) || [];

      setAvailableCountries(countries);
    } catch (error) {
    }
  };

  const getTrialUrl = () => {
    if (!defaultPlanId) return getAppUrl('/register');
    return getAppUrl(`/register?plan=${defaultPlanId}&trial=true`);
  };

  const handleCurrencyChange = (newCurrency: string) => {
    updateCurrency(newCurrency);
    setShowCurrencySelector(false);
  };

  const forceRedetectLocation = () => {
    localStorage.removeItem('visitor_currency');
    localStorage.removeItem('visitor_country');
    localStorage.removeItem('visitor_currency_timestamp');
    localStorage.removeItem('visitor_ip_detection_cache');
    localStorage.removeItem('visitor_ip_detection_timestamp');
    window.location.reload();
  };

  return (
    <header className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
      scrolled ? 'glass-effect shadow-lg' : 'bg-transparent'
    }`}>
      <nav className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-20">
          <a href="/" className="flex items-center space-x-3 group">
            {!logoLoaded ? (
              // Skeleton pendant le chargement
              <div className="flex items-center space-x-3">
                <div className="w-12 h-12 bg-gray-200 rounded-xl animate-pulse"></div>
                <div className="space-y-2">
                  <div className="h-6 w-32 bg-gray-200 rounded animate-pulse"></div>
                  <div className="h-3 w-40 bg-gray-200 rounded animate-pulse"></div>
                </div>
              </div>
            ) : platformLogo ? (
              <img
                src={platformLogo}
                alt="Platform Logo"
                className="h-12 object-contain transform group-hover:scale-105 transition-all duration-300"
              />
            ) : (
              <>
                <div className="relative">
                  <div className="w-12 h-12 bg-secondary rounded-xl flex items-center justify-center transform group-hover:scale-110 transition-all duration-300 shadow-lg">
                    <Sparkles className="text-white" size={24} />
                  </div>
                </div>
                <div>
                  <span className="text-2xl font-black text-dark group-hover:text-primary transition">Lengo 360</span>
                  <div className="text-xs text-gray-500 -mt-1">by EASY LINK GUINEA</div>
                </div>
              </>
            )}
          </a>

          <div className="hidden md:flex items-center space-x-1">
            <a href="/" className="px-4 py-2 text-gray-700 hover:text-primary font-medium transition-all hover:bg-primary/5 rounded-lg">
              Accueil
            </a>
            <a href="/services" className="px-4 py-2 text-gray-700 hover:text-primary font-medium transition-all hover:bg-primary/5 rounded-lg">
              Services
            </a>
            <a href="/tarifs" className="px-4 py-2 text-gray-700 hover:text-primary font-medium transition-all hover:bg-primary/5 rounded-lg">
              Tarifs
            </a>
            <a href="/about" className="px-4 py-2 text-gray-700 hover:text-primary font-medium transition-all hover:bg-primary/5 rounded-lg">
              À propos
            </a>
            <a href="/blog" className="px-4 py-2 text-gray-700 hover:text-primary font-medium transition-all hover:bg-primary/5 rounded-lg">
              Blog
            </a>
            <a href="/contact" className="px-4 py-2 text-gray-700 hover:text-primary font-medium transition-all hover:bg-primary/5 rounded-lg">
              Contact
            </a>
          </div>

          <div className="hidden md:flex items-center space-x-4">
            <a
              href={getAppUrl('/login')}
              className="group relative px-8 py-3 bg-white border-2 border-primary text-primary font-bold rounded-xl shadow-xl hover:shadow-2xl transition-all duration-300 hover:scale-110 flex items-center gap-2.5 hover:bg-primary hover:text-white"
            >
              <div className="absolute inset-0 bg-gradient-to-r from-primary to-primary-dark opacity-0 group-hover:opacity-100 transition-opacity rounded-xl"></div>
              <LogIn size={20} className="relative z-10 group-hover:scale-110 transition-transform" />
              <span className="relative z-10 text-base">Connexion</span>
              <div className="absolute -inset-1 bg-gradient-to-r from-primary to-primary-dark rounded-xl opacity-20 blur group-hover:opacity-40 transition-opacity"></div>
            </a>
            <a
              href="/tarifs"
              className="px-6 py-3 bg-gradient-to-r from-secondary to-secondary/90 text-white font-bold rounded-xl hover:shadow-xl transition-all shadow-lg hover:scale-105 duration-300 text-base"
            >
              Essayer
            </a>

            {currency && (
              <div className="relative currency-selector">
                <button
                  onClick={() => setShowCurrencySelector(!showCurrencySelector)}
                  className="flex items-center gap-2 px-3 py-2 text-gray-700 hover:text-primary hover:bg-gray-50 rounded-lg transition-all"
                  title="Changer de devise"
                >
                  <Globe size={18} />
                  <span className="font-medium text-sm">
                    {availableCountries.find(c => c.currency === currency)?.flag} {currency}
                  </span>
                </button>

                {showCurrencySelector && (
                  <div className="absolute top-full mt-2 right-0 bg-white border border-gray-200 rounded-lg shadow-xl z-50 min-w-[180px]">
                    {availableCountries.map((country) => (
                      <button
                        key={country.code}
                        onClick={() => handleCurrencyChange(country.currency)}
                        className={`w-full px-4 py-2 text-left hover:bg-gray-50 transition-colors flex items-center gap-2 ${
                          currency === country.currency ? 'bg-primary/10 text-primary font-semibold' : 'text-gray-700'
                        }`}
                      >
                        <span>{country.flag}</span>
                        <span className="text-sm">{country.currency}</span>
                      </button>
                    ))}
                    <div className="border-t border-gray-200">
                      <button
                        onClick={forceRedetectLocation}
                        className="w-full px-4 py-2 text-left hover:bg-gray-50 transition-colors text-xs text-gray-500 hover:text-primary rounded-b-lg"
                      >
                        Redétecter ma position
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          <button
            className="md:hidden p-2 hover:bg-gray-100 rounded-lg transition"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          >
            {mobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>

        {mobileMenuOpen && (
          <div className="md:hidden py-6 border-t border-gray-200 animate-slide-up">
            <div className="flex flex-col space-y-3">
              <a href="/" className="px-4 py-3 text-gray-700 hover:text-primary hover:bg-primary/5 rounded-lg font-medium transition" onClick={() => setMobileMenuOpen(false)}>
                Accueil
              </a>
              <a href="/services" className="px-4 py-3 text-gray-700 hover:text-primary hover:bg-primary/5 rounded-lg font-medium transition" onClick={() => setMobileMenuOpen(false)}>
                Services
              </a>
              <a href="/tarifs" className="px-4 py-3 text-gray-700 hover:text-primary hover:bg-primary/5 rounded-lg font-medium transition" onClick={() => setMobileMenuOpen(false)}>
                Tarifs
              </a>
              <a href="/about" className="px-4 py-3 text-gray-700 hover:text-primary hover:bg-primary/5 rounded-lg font-medium transition" onClick={() => setMobileMenuOpen(false)}>
                À propos
              </a>
              <a href="/blog" className="px-4 py-3 text-gray-700 hover:text-primary hover:bg-primary/5 rounded-lg font-medium transition" onClick={() => setMobileMenuOpen(false)}>
                Blog
              </a>
              <a href="/contact" className="px-4 py-3 text-gray-700 hover:text-primary hover:bg-primary/5 rounded-lg font-medium transition" onClick={() => setMobileMenuOpen(false)}>
                Contact
              </a>
              <div className="pt-4 border-t border-gray-200 space-y-2">
                <div className="px-4 mb-3">
                  <p className="text-sm text-gray-700 mb-2 font-semibold">Devise</p>
                  <div className="grid grid-cols-2 gap-2">
                    {availableCountries.map((country) => (
                      <button
                        key={country.code}
                        onClick={() => handleCurrencyChange(country.currency)}
                        className={`flex-1 px-3 py-2.5 rounded-lg text-sm font-semibold transition-all ${
                          currency === country.currency
                            ? 'bg-primary text-white shadow-md'
                            : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                        }`}
                      >
                        {country.flag} {country.currency}
                      </button>
                    ))}
                  </div>
                  <button
                    onClick={forceRedetectLocation}
                    className="w-full mt-2 px-3 py-2 text-xs text-gray-500 hover:text-primary transition-colors text-center"
                  >
                    Redétecter ma position
                  </button>
                </div>
                <a
                  href={getAppUrl('/login')}
                  className="flex items-center justify-center gap-2.5 px-6 py-4 bg-white border-2 border-primary text-primary font-bold rounded-xl shadow-xl hover:shadow-2xl hover:bg-primary hover:text-white transition-all duration-300 text-base"
                >
                  <LogIn size={20} />
                  <span>Connexion</span>
                </a>
                <a
                  href="/tarifs"
                  className="block px-6 py-4 bg-gradient-to-r from-secondary to-secondary/90 text-white rounded-xl font-bold text-center hover:shadow-xl transition-all shadow-lg text-base"
                >
                  Essayer
                </a>
              </div>
            </div>
          </div>
        )}
      </nav>
    </header>
  );
}
