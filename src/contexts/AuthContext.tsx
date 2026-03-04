import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { User } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';

interface AuthContextType {
  user: User | null;
  currentCompany: string | null;
  loading: boolean;
  requiresMFA: boolean;
  pendingMFAUserId: string | null;
  signIn: (email: string, password: string) => Promise<{ requiresMFA: boolean; userId?: string }>;
  signUp: (email: string, password: string, fullName?: string) => Promise<{ data: any; error: any }>;
  signOut: () => Promise<void>;
  completeMFAVerification: () => void;
  cancelMFAVerification: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [currentCompany, setCurrentCompany] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [requiresMFA, setRequiresMFA] = useState(false);
  const [pendingMFAUserId, setPendingMFAUserId] = useState<string | null>(null);

  useEffect(() => {
    const loadUserCompany = async (userId: string) => {
      try {
                const { data: profile, error } = await supabase
          .from('profiles')
          .select('company_id')
          .eq('id', userId)
          .maybeSingle();


        if (error) {
          return null;
        }

        const companyId = profile?.company_id;
                return (companyId && companyId.trim() !== '') ? companyId : null;
      } catch (error) {
                return null;
      }
    };

    const checkCompanyExists = async (userId: string) => {
      try {
        // Ne pas vérifier si on est en train de vérifier le 2FA
        const checking2FA = sessionStorage.getItem('checking_2fa') === 'true';
        if (checking2FA) {
          return true;
        }

        const { data: companyExists, error } = await supabase
          .rpc('check_user_company_exists', { user_id: userId });

        if (error) {
                    return true;
        }

        if (companyExists === false) {
          await supabase.auth.signOut();
          window.location.replace('/login?error=company_deleted');
          return false;
        }

        return true;
      } catch (error) {
                return true;
      }
    };

    supabase.auth.getSession().then(async ({ data: { session } }) => {
      if (session?.user) {
        const exists = await checkCompanyExists(session.user.id);
        if (exists) {
          setUser(session.user);
          const companyId = await loadUserCompany(session.user.id);
          setCurrentCompany(companyId);
        } else {
          setUser(null);
          setCurrentCompany(null);
        }
      } else {
        setUser(null);
        setCurrentCompany(null);
      }
      setLoading(false);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      (async () => {
        if (session?.user) {
          const exists = await checkCompanyExists(session.user.id);
          if (exists) {
            setUser((prevUser) => {
              if (prevUser?.id === session.user.id) return prevUser;
              return session.user;
            });
            const companyId = await loadUserCompany(session.user.id);
            setCurrentCompany((prevCompany) => {
              if (prevCompany === companyId) return prevCompany;
              return companyId;
            });
          } else {
            setUser(null);
            setCurrentCompany(null);
          }
        } else {
          setUser(null);
          setCurrentCompany(null);
        }
      })();
    });

    // Écouter les déconnexions forcées en temps réel
    const forcedLogoutChannel = supabase
      .channel('forced-logouts')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'forced_logouts',
          filter: `user_id=eq.${user?.id}`
        },
        async (payload) => {
          // L'entreprise a été supprimée, forcer la déconnexion immédiate
          await supabase.auth.signOut();
          localStorage.setItem('forced_logout_reason', payload.new.reason || 'company_deleted');
          window.location.replace('/login?error=company_deleted');
        }
      )
      .subscribe();

    return () => {
      subscription.unsubscribe();
      forcedLogoutChannel.unsubscribe();
    };
  }, [user?.id]);

  const signIn = async (email: string, password: string) => {
    // Nettoyer les anciennes données de navigation pour forcer le retour au dashboard
    localStorage.removeItem('selectedPage');
    sessionStorage.removeItem('just_logged_out');

    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw error;

    if (data?.user) {
      const { data: mfaSettings } = await supabase
        .from('user_mfa_settings')
        .select('totp_enabled')
        .eq('user_id', data.user.id)
        .single();

      if (mfaSettings?.totp_enabled) {
        // Ne PAS déconnecter l'utilisateur - garder la session pour vérification 2FA
        // La session est maintenue mais l'accès aux fonctionnalités est bloqué jusqu'à vérification
        setRequiresMFA(true);
        setPendingMFAUserId(data.user.id);
        sessionStorage.setItem('checking_2fa', 'true');
        // ✅ SÉCURITÉ: Ne plus stocker email/password en sessionStorage
        return { requiresMFA: true, userId: data.user.id };
      }
    }

    return { requiresMFA: false };
  };

  const completeMFAVerification = async () => {
    sessionStorage.removeItem('checking_2fa');

    setRequiresMFA(false);
    setPendingMFAUserId(null);

    // ✅ SÉCURITÉ: L'utilisateur reste connecté, pas besoin de se reconnecter
    // La session Supabase est déjà active depuis signIn
  };

  const cancelMFAVerification = async () => {
    sessionStorage.removeItem('checking_2fa');

    setRequiresMFA(false);
    setPendingMFAUserId(null);
    await supabase.auth.signOut();
  };

  const signUp = async (email: string, password: string, fullName?: string) => {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: fullName ? {
        data: { full_name: fullName }
      } : undefined
    });
    return { data, error };
  };

  const signOut = async (isInactivityTimeout: boolean = false) => {
    // Récupérer le session token du sessionStorage
    const sessionToken = sessionStorage.getItem('session_token');

    // Supprimer la session active de la base de données AVANT de se déconnecter
    if (sessionToken) {
      try {
        // Attendre que la session soit bien terminée
        await supabase.rpc('terminate_session', {
          p_session_token: sessionToken
        });
        // Attendre 500ms pour s'assurer que la suppression est bien propagée
        await new Promise(resolve => setTimeout(resolve, 500));
      } catch (error) {
        // Même en cas d'erreur, continuer la déconnexion
      }
      sessionStorage.removeItem('session_token');
    }

    // Nettoyer la page mémorisée pour revenir au dashboard lors de la prochaine connexion
    localStorage.removeItem('selectedPage');
    localStorage.removeItem('duplicate_session');
    sessionStorage.removeItem('checking_2fa');

    // Si c'est un timeout d'inactivité, marquer la session comme expirée
    if (isInactivityTimeout) {
      localStorage.setItem('session_expired', 'inactivity');
    } else {
      localStorage.removeItem('session_expired');
    }

    // Marquer qu'on vient de se déconnecter pour forcer le retour au dashboard
    sessionStorage.setItem('just_logged_out', 'true');

    // Ensuite seulement, se déconnecter de Supabase
    const { error } = await supabase.auth.signOut();
    if (error) throw error;

    // Attendre encore un peu avant de permettre une nouvelle connexion
    await new Promise(resolve => setTimeout(resolve, 200));
  };

  // Système de déconnexion automatique après 20 minutes d'inactivité
  useEffect(() => {
    if (!user || requiresMFA) return;

    const INACTIVITY_TIMEOUT = 20 * 60 * 1000; // 20 minutes en millisecondes
    let inactivityTimer: NodeJS.Timeout;
    let lastActivityTime = Date.now();
    let throttleTimer: NodeJS.Timeout | null = null;

    // Fonction pour réinitialiser le timer d'inactivité avec throttle
    const resetInactivityTimer = () => {
      lastActivityTime = Date.now();

      // Throttle: ne réinitialiser le timer qu'une fois toutes les 5 secondes max
      if (throttleTimer) return;

      throttleTimer = setTimeout(() => {
        throttleTimer = null;
      }, 5000); // 5 secondes de throttle

      // Effacer le timer précédent
      if (inactivityTimer) {
        clearTimeout(inactivityTimer);
      }

      // Créer un nouveau timer
      inactivityTimer = setTimeout(async () => {
        // Vérifier si l'utilisateur a été actif pendant le timeout
        const inactiveDuration = Date.now() - lastActivityTime;

        // Si l'utilisateur a été actif récemment (moins de 19 minutes), ne pas déconnecter
        if (inactiveDuration < INACTIVITY_TIMEOUT - 60000) {
          // Reprogrammer le timer avec le temps restant
          const remainingTime = INACTIVITY_TIMEOUT - inactiveDuration;
          inactivityTimer = setTimeout(async () => {
            await signOut(true);
          }, remainingTime);
          return;
        }

        // Déconnecter l'utilisateur après 20 minutes d'inactivité réelle
        await signOut(true);
      }, INACTIVITY_TIMEOUT);
    };

    // Événements qui indiquent une activité de l'utilisateur
    const immediateActivityEvents = [
      'mousedown',
      'keydown',
      'keypress',
      'scroll',
      'touchstart',
      'click'
    ];

    const throttledActivityEvents = ['mousemove', 'touchmove'];

    // Handler avec throttle pour mousemove et touchmove
    let moveThrottleTimer: NodeJS.Timeout | null = null;
    const throttledResetActivity = () => {
      lastActivityTime = Date.now();

      if (moveThrottleTimer) return;

      moveThrottleTimer = setTimeout(() => {
        moveThrottleTimer = null;
      }, 2000); // Throttle de 2 secondes pour mousemove/touchmove

      // Ne pas réinitialiser le timer si on est déjà en throttle général
      if (throttleTimer) return;

      throttleTimer = setTimeout(() => {
        throttleTimer = null;
      }, 5000);

      if (inactivityTimer) {
        clearTimeout(inactivityTimer);
      }

      inactivityTimer = setTimeout(async () => {
        const inactiveDuration = Date.now() - lastActivityTime;

        if (inactiveDuration < INACTIVITY_TIMEOUT - 60000) {
          const remainingTime = INACTIVITY_TIMEOUT - inactiveDuration;
          inactivityTimer = setTimeout(async () => {
            await signOut(true);
          }, remainingTime);
          return;
        }

        await signOut(true);
      }, INACTIVITY_TIMEOUT);
    };

    // Ajouter les écouteurs d'événements
    immediateActivityEvents.forEach(event => {
      document.addEventListener(event, resetInactivityTimer, { passive: true, capture: true });
    });

    throttledActivityEvents.forEach(event => {
      document.addEventListener(event, throttledResetActivity, { passive: true, capture: true });
    });

    // Démarrer le timer initial
    resetInactivityTimer();

    // Nettoyage lors du démontage du composant
    return () => {
      if (inactivityTimer) {
        clearTimeout(inactivityTimer);
      }
      if (throttleTimer) {
        clearTimeout(throttleTimer);
      }
      if (moveThrottleTimer) {
        clearTimeout(moveThrottleTimer);
      }
      immediateActivityEvents.forEach(event => {
        document.removeEventListener(event, resetInactivityTimer, true);
      });
      throttledActivityEvents.forEach(event => {
        document.removeEventListener(event, throttledResetActivity, true);
      });
    };
  }, [user, requiresMFA]);

  return (
    <AuthContext.Provider value={{
      user,
      currentCompany,
      loading,
      requiresMFA,
      pendingMFAUserId,
      signIn,
      signUp,
      signOut,
      completeMFAVerification,
      cancelMFAVerification
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
