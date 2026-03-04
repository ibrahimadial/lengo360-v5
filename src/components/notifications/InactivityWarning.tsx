import { useState, useEffect } from 'react';
import { Clock, X } from 'lucide-react';

export default function InactivityWarning() {
  const [showWarning, setShowWarning] = useState(false);
  const [timeRemaining, setTimeRemaining] = useState(300); // 5 minutes en secondes
  const [isWarningTime, setIsWarningTime] = useState(false);

  useEffect(() => {
    const INACTIVITY_TIMEOUT = 20 * 60 * 1000; // 20 minutes
    const WARNING_TIME = 5 * 60 * 1000; // 5 minutes avant expiration
    let lastActivityTime = Date.now();
    let warningTimer: NodeJS.Timeout;
    let countdownInterval: NodeJS.Interval;
    let throttleTimer: NodeJS.Timeout | null = null;

    const resetActivity = () => {
      lastActivityTime = Date.now();

      // Throttle: ne réinitialiser le timer qu'une fois toutes les 5 secondes max
      if (throttleTimer) {
        // Même avec throttle, on continue de mettre à jour lastActivityTime
        return;
      }

      throttleTimer = setTimeout(() => {
        throttleTimer = null;
      }, 5000); // 5 secondes de throttle

      setShowWarning(false);
      setIsWarningTime(false);

      if (warningTimer) clearTimeout(warningTimer);
      if (countdownInterval) clearInterval(countdownInterval);

      // Programmer l'avertissement pour 15 minutes après la dernière activité
      warningTimer = setTimeout(() => {
        setIsWarningTime(true);
        setShowWarning(true);
        setTimeRemaining(300);

        // Démarrer le compte à rebours
        countdownInterval = setInterval(() => {
          const elapsed = Date.now() - lastActivityTime;
          const remaining = Math.max(0, Math.floor((INACTIVITY_TIMEOUT - elapsed) / 1000));
          setTimeRemaining(remaining);

          if (remaining === 0) {
            clearInterval(countdownInterval);
          }
        }, 1000);
      }, INACTIVITY_TIMEOUT - WARNING_TIME);
    };

    const immediateActivityEvents = ['mousedown', 'keydown', 'keypress', 'scroll', 'touchstart', 'click'];
    const throttledActivityEvents = ['mousemove', 'touchmove'];

    // Handler avec throttle pour mousemove/touchmove
    let moveThrottleTimer: NodeJS.Timeout | null = null;
    const throttledResetActivity = () => {
      lastActivityTime = Date.now();

      if (moveThrottleTimer) return;

      moveThrottleTimer = setTimeout(() => {
        moveThrottleTimer = null;
      }, 2000); // Throttle de 2 secondes

      // Réinitialiser l'avertissement aussi
      if (throttleTimer) return;

      throttleTimer = setTimeout(() => {
        throttleTimer = null;
      }, 5000);

      setShowWarning(false);
      setIsWarningTime(false);

      if (warningTimer) clearTimeout(warningTimer);
      if (countdownInterval) clearInterval(countdownInterval);

      warningTimer = setTimeout(() => {
        setIsWarningTime(true);
        setShowWarning(true);
        setTimeRemaining(300);

        countdownInterval = setInterval(() => {
          const elapsed = Date.now() - lastActivityTime;
          const remaining = Math.max(0, Math.floor((INACTIVITY_TIMEOUT - elapsed) / 1000));
          setTimeRemaining(remaining);

          if (remaining === 0) {
            clearInterval(countdownInterval);
          }
        }, 1000);
      }, INACTIVITY_TIMEOUT - WARNING_TIME);
    };

    immediateActivityEvents.forEach(event => {
      document.addEventListener(event, resetActivity, { passive: true, capture: true });
    });

    throttledActivityEvents.forEach(event => {
      document.addEventListener(event, throttledResetActivity, { passive: true, capture: true });
    });

    resetActivity();

    return () => {
      if (warningTimer) clearTimeout(warningTimer);
      if (countdownInterval) clearInterval(countdownInterval);
      if (throttleTimer) clearTimeout(throttleTimer);
      if (moveThrottleTimer) clearTimeout(moveThrottleTimer);
      immediateActivityEvents.forEach(event => {
        document.removeEventListener(event, resetActivity, true);
      });
      throttledActivityEvents.forEach(event => {
        document.removeEventListener(event, throttledResetActivity, true);
      });
    };
  }, []);

  const formatTime = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const handleDismiss = () => {
    setShowWarning(false);
  };

  if (!showWarning || !isWarningTime) return null;

  return (
    <div className="fixed bottom-4 right-4 z-50 animate-slide-up">
      <div className="bg-amber-50 border-l-4 border-amber-500 rounded-lg shadow-lg p-4 max-w-md">
        <div className="flex items-start gap-3">
          <div className="flex-shrink-0">
            <Clock className="w-6 h-6 text-amber-600" />
          </div>
          <div className="flex-1">
            <h3 className="font-semibold text-amber-900 mb-1">
              Session bientôt expirée
            </h3>
            <p className="text-sm text-amber-800 mb-2">
              Vous serez déconnecté dans <strong>{formatTime(timeRemaining)}</strong> en raison de l'inactivité.
            </p>
            <p className="text-xs text-amber-700">
              Bougez votre souris ou cliquez pour rester connecté.
            </p>
          </div>
          <button
            onClick={handleDismiss}
            className="flex-shrink-0 text-amber-600 hover:text-amber-800 transition-colors"
            aria-label="Fermer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>
    </div>
  );
}
