import { useState, useEffect } from 'react';
import { Bell, Calendar, Check, Mail, MessageSquare, RefreshCw, AlertCircle, Send } from 'lucide-react';
import { supabase } from '../../lib/supabase';

interface Reminder {
  id: string;
  company_name: string;
  company_email: string;
  company_phone: string;
  reminder_type: '25_days' | '1_day';
  email_sent: boolean;
  sms_sent: boolean;
  expiry_date: string;
  sent_at: string;
}

export default function SubscriptionRemindersManager() {
  const [reminders, setReminders] = useState<Reminder[]>([]);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [filter, setFilter] = useState<'all' | '25_days' | '1_day'>('all');
  const [stats, setStats] = useState({
    total: 0,
    email_sent: 0,
    sms_sent: 0,
    last_7_days: 0
  });

  useEffect(() => {
    fetchReminders();
    fetchStats();
  }, [filter]);

  const fetchReminders = async () => {
    try {
      setLoading(true);
      let query = supabase
        .from('subscription_expiry_reminders')
        .select('*')
        .order('sent_at', { ascending: false })
        .limit(100);

      if (filter !== 'all') {
        query = query.eq('reminder_type', filter);
      }

      const { data, error } = await query;

      if (error) throw error;
      setReminders(data || []);
    } catch (error) {
          } finally {
      setLoading(false);
    }
  };

  const fetchStats = async () => {
    try {
      const { count: total } = await supabase
        .from('subscription_expiry_reminders')
        .select('*', { count: 'exact', head: true });

      const { count: email_sent } = await supabase
        .from('subscription_expiry_reminders')
        .select('*', { count: 'exact', head: true })
        .eq('email_sent', true);

      const { count: sms_sent } = await supabase
        .from('subscription_expiry_reminders')
        .select('*', { count: 'exact', head: true })
        .eq('sms_sent', true);

      const sevenDaysAgo = new Date();
      sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

      const { count: last_7_days } = await supabase
        .from('subscription_expiry_reminders')
        .select('*', { count: 'exact', head: true })
        .gte('sent_at', sevenDaysAgo.toISOString());

      setStats({
        total: total || 0,
        email_sent: email_sent || 0,
        sms_sent: sms_sent || 0,
        last_7_days: last_7_days || 0
      });
    } catch (error) {
          }
  };

  const handleSendReminders = async () => {
    if (!confirm('Voulez-vous déclencher l\'envoi des rappels d\'expiration maintenant ?')) {
      return;
    }

    try {
      setSending(true);
      const { data: { session } } = await supabase.auth.getSession();

      if (!session) {
        alert('Session expirée');
        return;
      }

      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/send-subscription-expiry-reminders`,
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${session.access_token}`,
            'Content-Type': 'application/json',
          },
        }
      );

      const result = await response.json();

      if (result.success) {
        alert(`✅ ${result.message}\n\nEnvoyés: ${result.stats?.sent || 0}\nÉchoués: ${result.stats?.failed || 0}\nIgnorés: ${result.stats?.skipped || 0}`);
        await fetchReminders();
        await fetchStats();
      } else {
        alert(`Erreur: ${result.error}`);
      }
    } catch (error: any) {
            alert('Erreur lors de l\'envoi des rappels: ' + error.message);
    } finally {
      setSending(false);
    }
  };

  const getReminderTypeLabel = (type: string) => {
    return type === '25_days' ? '25 jours' : '1 jour';
  };

  const getReminderTypeBadgeColor = (type: string) => {
    return type === '25_days'
      ? 'bg-yellow-100 text-yellow-800'
      : 'bg-red-100 text-red-800';
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">
            Rappels d'Expiration d'Abonnements
          </h2>
          <p className="text-gray-600 mt-1">
            Gestion automatique des rappels envoyés aux entreprises guinéennes
          </p>
        </div>
        <button
          onClick={handleSendReminders}
          disabled={sending}
          className="bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 transition-colors flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {sending ? (
            <>
              <RefreshCw size={20} className="animate-spin" />
              Envoi en cours...
            </>
          ) : (
            <>
              <Send size={20} />
              Envoyer les rappels maintenant
            </>
          )}
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Total rappels</p>
              <p className="text-2xl font-bold text-gray-900 mt-1">{stats.total}</p>
            </div>
            <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
              <Bell className="text-blue-600" size={24} />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Emails envoyés</p>
              <p className="text-2xl font-bold text-gray-900 mt-1">{stats.email_sent}</p>
            </div>
            <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
              <Mail className="text-green-600" size={24} />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">SMS envoyés</p>
              <p className="text-2xl font-bold text-gray-900 mt-1">{stats.sms_sent}</p>
            </div>
            <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center">
              <MessageSquare className="text-purple-600" size={24} />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">7 derniers jours</p>
              <p className="text-2xl font-bold text-gray-900 mt-1">{stats.last_7_days}</p>
            </div>
            <div className="w-12 h-12 bg-orange-100 rounded-lg flex items-center justify-center">
              <Calendar className="text-orange-600" size={24} />
            </div>
          </div>
        </div>
      </div>

      <div className="bg-blue-50 border border-blue-200 rounded-xl p-4">
        <div className="flex items-start gap-3">
          <AlertCircle className="text-blue-600 flex-shrink-0 mt-0.5" size={20} />
          <div>
            <h3 className="text-sm font-semibold text-blue-900 mb-1">
              Fonctionnement automatique
            </h3>
            <p className="text-sm text-blue-800">
              Les rappels sont envoyés automatiquement à <strong>25 jours</strong> et <strong>1 jour</strong> avant l'expiration
              des abonnements des entreprises guinéennes uniquement. L'email inclut un design élégant avec les détails de l'abonnement.
              Le SMS est limité à 145 caractères et inclut le nom de l'entreprise.
            </p>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <div className="p-4 border-b bg-gray-50">
          <div className="flex items-center gap-4">
            <h3 className="font-semibold text-gray-900">Historique des rappels</h3>
            <div className="flex gap-2">
              <button
                onClick={() => setFilter('all')}
                className={`px-3 py-1 rounded-lg text-sm font-medium transition-colors ${
                  filter === 'all'
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                Tous
              </button>
              <button
                onClick={() => setFilter('25_days')}
                className={`px-3 py-1 rounded-lg text-sm font-medium transition-colors ${
                  filter === '25_days'
                    ? 'bg-yellow-600 text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                25 jours
              </button>
              <button
                onClick={() => setFilter('1_day')}
                className={`px-3 py-1 rounded-lg text-sm font-medium transition-colors ${
                  filter === '1_day'
                    ? 'bg-red-600 text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                1 jour
              </button>
            </div>
          </div>
        </div>

        {loading ? (
          <div className="p-8 text-center">
            <div className="text-gray-500">Chargement...</div>
          </div>
        ) : reminders.length === 0 ? (
          <div className="p-8 text-center text-gray-500">
            <Bell className="mx-auto text-gray-400 mb-4" size={64} />
            <p className="mb-2">Aucun rappel enregistré</p>
            <p className="text-sm">Les rappels apparaîtront ici une fois envoyés</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Entreprise
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Type
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Date expiration
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Email
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    SMS
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Envoyé le
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {reminders.map((reminder) => (
                  <tr key={reminder.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div>
                        <div className="font-medium text-gray-900">{reminder.company_name}</div>
                        <div className="text-sm text-gray-500">{reminder.company_email}</div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`px-3 py-1 rounded-full text-xs font-medium ${getReminderTypeBadgeColor(reminder.reminder_type)}`}>
                        {getReminderTypeLabel(reminder.reminder_type)}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {new Date(reminder.expiry_date).toLocaleDateString('fr-FR')}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      {reminder.email_sent ? (
                        <div className="flex items-center gap-2 text-green-600">
                          <Check size={16} />
                          <span className="text-sm">Envoyé</span>
                        </div>
                      ) : (
                        <span className="text-sm text-gray-400">Non envoyé</span>
                      )}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      {reminder.sms_sent ? (
                        <div className="flex items-center gap-2 text-green-600">
                          <Check size={16} />
                          <span className="text-sm">Envoyé</span>
                        </div>
                      ) : (
                        <span className="text-sm text-gray-400">Non envoyé</span>
                      )}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {new Date(reminder.sent_at).toLocaleString('fr-FR')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
