import { Clock, AlertCircle, Calendar } from 'lucide-react';
import { useSubscription } from '../../hooks/useSubscription';
import { usePageNavigation } from '../../hooks/useNavigate';

export default function SubscriptionExpiryCountdown() {
  const { subscription, loading } = useSubscription();
  const navigate = usePageNavigation();

  if (loading || subscription.status !== 'active' || subscription.subscriptionDaysRemaining === null) {
    return null;
  }

  const daysLeft = subscription.subscriptionDaysRemaining;

  // Afficher seulement à partir de 25 jours et moins
  if (daysLeft > 25) {
    return null;
  }

  const isUrgent = daysLeft <= 3;
  const isWarning = daysLeft <= 7 && daysLeft > 3;
  const isInfo = daysLeft > 7;

  const handleClick = () => {
    navigate('/settings?tab=subscription');
  };

  return (
    <button
      onClick={handleClick}
      className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-semibold transition-all hover:scale-105 ${
        isUrgent
          ? 'bg-red-100 text-red-700 hover:bg-red-200 animate-pulse'
          : isWarning
          ? 'bg-orange-100 text-orange-700 hover:bg-orange-200'
          : 'bg-blue-100 text-blue-700 hover:bg-blue-200'
      }`}
      title={`Votre abonnement ${subscription.plan} expire dans ${daysLeft} jour${daysLeft > 1 ? 's' : ''}. Cliquez pour renouveler.`}
    >
      {isUrgent ? (
        <AlertCircle size={18} className="animate-bounce" />
      ) : isWarning ? (
        <AlertCircle size={18} />
      ) : (
        <Calendar size={18} />
      )}
      <span className="hidden sm:inline">
        {daysLeft === 0 ? (
          'Expire aujourd\'hui'
        ) : daysLeft === 1 ? (
          'Expire demain'
        ) : daysLeft <= 7 ? (
          `${daysLeft} jours restants`
        ) : (
          `${daysLeft}j restants`
        )}
      </span>
      <span className="sm:hidden font-bold">
        {daysLeft}j
      </span>
    </button>
  );
}
