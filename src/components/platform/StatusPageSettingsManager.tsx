import { useState, useEffect } from 'react';
import { Activity, Save, Eye, EyeOff, AlertCircle, CheckCircle, Info, Zap } from 'lucide-react';
import { supabase } from '../../lib/supabase';

interface MonitoringSettings {
  id?: string;
  monitoring_provider: 'statuspage' | 'hyperping' | null;

  // StatusPage
  statuspage_enabled: boolean;
  statuspage_api_url: string;
  statuspage_page_id?: string;
  statuspage_show_footer: boolean;

  // HyperPing
  hyperping_enabled: boolean;
  hyperping_api_key: string;
  hyperping_monitor_id: string;
  hyperping_show_footer: boolean;

  updated_at?: string;
}

export default function StatusPageSettingsManager() {
  const [settings, setSettings] = useState<MonitoringSettings>({
    monitoring_provider: null,
    statuspage_enabled: false,
    statuspage_api_url: 'https://lengo360.statuspage.io/api',
    statuspage_show_footer: true,
    hyperping_enabled: false,
    hyperping_api_key: '',
    hyperping_monitor_id: '',
    hyperping_show_footer: true
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [showStatuspageUrl, setShowStatuspageUrl] = useState(false);
  const [showHyperpingKey, setShowHyperpingKey] = useState(false);

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('platform_settings')
        .select(`
          id,
          monitoring_provider,
          statuspage_enabled,
          statuspage_api_url,
          statuspage_page_id,
          statuspage_show_footer,
          hyperping_enabled,
          hyperping_api_key,
          hyperping_monitor_id,
          hyperping_show_footer
        `)
        .limit(1)
        .single();

      if (error) throw error;

      if (data) {
        setSettings({
          id: data.id,
          monitoring_provider: data.monitoring_provider || null,
          statuspage_enabled: data.statuspage_enabled || false,
          statuspage_api_url: data.statuspage_api_url || 'https://lengo360.statuspage.io/api',
          statuspage_page_id: data.statuspage_page_id || '',
          statuspage_show_footer: data.statuspage_show_footer !== false,
          hyperping_enabled: data.hyperping_enabled || false,
          hyperping_api_key: data.hyperping_api_key || '',
          hyperping_monitor_id: data.hyperping_monitor_id || '',
          hyperping_show_footer: data.hyperping_show_footer !== false
        });
      }
    } catch (err) {
            setError('Impossible de charger les paramètres');
    } finally {
      setLoading(false);
    }
  };

  const saveSettings = async () => {
    try {
      setSaving(true);
      setError('');
      setSuccess('');

      if (!settings.id) {
        setError('ID des paramètres introuvable');
        return;
      }

      const { error } = await supabase
        .from('platform_settings')
        .update({
          monitoring_provider: settings.monitoring_provider,
          statuspage_enabled: settings.statuspage_enabled,
          statuspage_api_url: settings.statuspage_api_url,
          statuspage_page_id: settings.statuspage_page_id || null,
          statuspage_show_footer: settings.statuspage_show_footer,
          hyperping_enabled: settings.hyperping_enabled,
          hyperping_api_key: settings.hyperping_api_key,
          hyperping_monitor_id: settings.hyperping_monitor_id,
          hyperping_show_footer: settings.hyperping_show_footer,
          updated_at: new Date().toISOString()
        })
        .eq('id', settings.id);

      if (error) throw error;

      setSuccess('Paramètres de monitoring enregistrés avec succès');
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
            setError('Erreur lors de la sauvegarde des paramètres');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="bg-gradient-to-br from-blue-50 to-indigo-50 rounded-xl p-6 border border-blue-200">
        <div className="flex items-start gap-4">
          <div className="bg-blue-600 rounded-lg p-3">
            <Activity className="text-white" size={24} />
          </div>
          <div className="flex-1">
            <h3 className="text-lg font-semibold text-gray-900 mb-2">
              Monitoring et Statut des Services
            </h3>
            <p className="text-sm text-gray-600">
              Choisissez votre provider de monitoring pour afficher le statut en temps réel de vos services.
              Le badge sera affiché dans le footer du site vitrine.
            </p>
          </div>
        </div>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4 flex items-start gap-3">
          <AlertCircle className="text-red-600 flex-shrink-0 mt-0.5" size={20} />
          <p className="text-sm text-red-800">{error}</p>
        </div>
      )}

      {success && (
        <div className="bg-green-50 border border-green-200 rounded-lg p-4 flex items-start gap-3">
          <CheckCircle className="text-green-600 flex-shrink-0 mt-0.5" size={20} />
          <p className="text-sm text-green-800">{success}</p>
        </div>
      )}

      {/* Choix du provider */}
      <div className="bg-white rounded-xl border border-gray-200 p-6">
        <h4 className="text-base font-semibold text-gray-900 mb-4">Provider de monitoring actif</h4>
        <div className="grid md:grid-cols-2 gap-4">
          <button
            onClick={() => setSettings({ ...settings, monitoring_provider: 'statuspage' })}
            className={`p-4 rounded-lg border-2 transition-all ${
              settings.monitoring_provider === 'statuspage'
                ? 'border-blue-500 bg-blue-50'
                : 'border-gray-200 hover:border-gray-300'
            }`}
          >
            <div className="flex items-center gap-3">
              <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${
                settings.monitoring_provider === 'statuspage'
                  ? 'border-blue-500 bg-blue-500'
                  : 'border-gray-300'
              }`}>
                {settings.monitoring_provider === 'statuspage' && (
                  <div className="w-2 h-2 bg-white rounded-full"></div>
                )}
              </div>
              <div className="text-left">
                <div className="font-medium text-gray-900">StatusPage</div>
                <div className="text-xs text-gray-500">Atlassian StatusPage.io</div>
              </div>
            </div>
          </button>

          <button
            onClick={() => setSettings({ ...settings, monitoring_provider: 'hyperping' })}
            className={`p-4 rounded-lg border-2 transition-all ${
              settings.monitoring_provider === 'hyperping'
                ? 'border-orange-500 bg-orange-50'
                : 'border-gray-200 hover:border-gray-300'
            }`}
          >
            <div className="flex items-center gap-3">
              <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${
                settings.monitoring_provider === 'hyperping'
                  ? 'border-orange-500 bg-orange-500'
                  : 'border-gray-300'
              }`}>
                {settings.monitoring_provider === 'hyperping' && (
                  <div className="w-2 h-2 bg-white rounded-full"></div>
                )}
              </div>
              <div className="text-left">
                <div className="font-medium text-gray-900 flex items-center gap-2">
                  HyperPing <Zap size={14} className="text-orange-500" />
                </div>
                <div className="text-xs text-gray-500">Monitoring ultra-rapide</div>
              </div>
            </div>
          </button>
        </div>
      </div>

      {/* Configuration StatusPage */}
      {settings.monitoring_provider === 'statuspage' && (
        <div className="bg-white rounded-xl border border-gray-200 p-6 space-y-6">
          <div className="flex items-center justify-between pb-4 border-b border-gray-200">
            <div className="flex items-center gap-3">
              <Activity className="text-blue-600" size={20} />
              <h4 className="text-base font-semibold text-gray-900">Configuration StatusPage</h4>
            </div>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={settings.statuspage_enabled}
                onChange={(e) => setSettings({ ...settings, statuspage_enabled: e.target.checked })}
                className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
              />
              <span className="text-sm font-medium text-gray-700">Activer</span>
            </label>
          </div>

          {settings.statuspage_enabled && (
            <>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  URL de l'API StatusPage *
                </label>
                <div className="relative">
                  <input
                    type={showStatuspageUrl ? 'text' : 'password'}
                    value={settings.statuspage_api_url}
                    onChange={(e) => setSettings({ ...settings, statuspage_api_url: e.target.value })}
                    className="w-full px-4 py-3 pr-12 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="https://lengo360.statuspage.io/api"
                  />
                  <button
                    type="button"
                    onClick={() => setShowStatuspageUrl(!showStatuspageUrl)}
                    className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-500 hover:text-gray-700"
                  >
                    {showStatuspageUrl ? <EyeOff size={20} /> : <Eye size={20} />}
                  </button>
                </div>
                <p className="text-xs text-gray-500 mt-1">
                  URL de base de votre API StatusPage
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Page ID (optionnel)
                </label>
                <input
                  type="text"
                  value={settings.statuspage_page_id || ''}
                  onChange={(e) => setSettings({ ...settings, statuspage_page_id: e.target.value })}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="ID de votre page"
                />
              </div>

              <div className="pt-4 border-t border-gray-200">
                <label className="flex items-center gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={settings.statuspage_show_footer}
                    onChange={(e) => setSettings({ ...settings, statuspage_show_footer: e.target.checked })}
                    className="w-5 h-5 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                  />
                  <span className="text-sm font-medium text-gray-900">Afficher dans le footer</span>
                </label>
              </div>
            </>
          )}
        </div>
      )}

      {/* Configuration HyperPing */}
      {settings.monitoring_provider === 'hyperping' && (
        <div className="bg-white rounded-xl border border-gray-200 p-6 space-y-6">
          <div className="flex items-center justify-between pb-4 border-b border-gray-200">
            <div className="flex items-center gap-3">
              <Zap className="text-orange-500" size={20} />
              <h4 className="text-base font-semibold text-gray-900">Configuration HyperPing</h4>
            </div>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={settings.hyperping_enabled}
                onChange={(e) => setSettings({ ...settings, hyperping_enabled: e.target.checked })}
                className="w-4 h-4 text-orange-600 border-gray-300 rounded focus:ring-orange-500"
              />
              <span className="text-sm font-medium text-gray-700">Activer</span>
            </label>
          </div>

          {settings.hyperping_enabled && (
            <>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Clé API HyperPing *
                </label>
                <div className="relative">
                  <input
                    type={showHyperpingKey ? 'text' : 'password'}
                    value={settings.hyperping_api_key}
                    onChange={(e) => setSettings({ ...settings, hyperping_api_key: e.target.value })}
                    className="w-full px-4 py-3 pr-12 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                    placeholder="hp_xxxxxxxxxxxxxxxxx"
                  />
                  <button
                    type="button"
                    onClick={() => setShowHyperpingKey(!showHyperpingKey)}
                    className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-500 hover:text-gray-700"
                  >
                    {showHyperpingKey ? <EyeOff size={20} /> : <Eye size={20} />}
                  </button>
                </div>
                <p className="text-xs text-gray-500 mt-1">
                  Votre clé API HyperPing (disponible dans Settings → API)
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Monitor ID *
                </label>
                <input
                  type="text"
                  value={settings.hyperping_monitor_id}
                  onChange={(e) => setSettings({ ...settings, hyperping_monitor_id: e.target.value })}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                  placeholder="mon_123456"
                />
                <p className="text-xs text-gray-500 mt-1">
                  ID du moniteur à afficher (visible dans l'URL du moniteur)
                </p>
              </div>

              <div className="pt-4 border-t border-gray-200">
                <label className="flex items-center gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={settings.hyperping_show_footer}
                    onChange={(e) => setSettings({ ...settings, hyperping_show_footer: e.target.checked })}
                    className="w-5 h-5 text-orange-600 border-gray-300 rounded focus:ring-orange-500"
                  />
                  <span className="text-sm font-medium text-gray-900">Afficher dans le footer</span>
                </label>
              </div>

              <div className="bg-orange-50 border border-orange-200 rounded-lg p-4">
                <div className="flex items-start gap-3">
                  <Info className="text-orange-600 flex-shrink-0 mt-0.5" size={18} />
                  <div>
                    <p className="text-sm text-orange-900 font-medium mb-2">Documentation HyperPing</p>
                    <ul className="text-xs text-orange-800 space-y-1 list-disc list-inside">
                      <li>Créez un compte sur hyperping.io</li>
                      <li>Créez un moniteur pour votre service</li>
                      <li>Récupérez votre clé API dans Settings → API</li>
                      <li>Trouvez le Monitor ID dans l'URL du moniteur</li>
                    </ul>
                    <a
                      href="https://hyperping.com/docs/api/overview"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs text-orange-600 hover:text-orange-700 underline mt-2 inline-block"
                    >
                      Voir la documentation complète →
                    </a>
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      )}

      <div className="flex items-center justify-end">
        <button
          onClick={saveSettings}
          disabled={saving}
          className="flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-lg hover:from-blue-700 hover:to-blue-800 transition-all shadow-md hover:shadow-lg disabled:opacity-50 disabled:cursor-not-allowed font-medium"
        >
          <Save size={18} />
          {saving ? 'Enregistrement...' : 'Enregistrer les paramètres'}
        </button>
      </div>
    </div>
  );
}
