import { useState, useEffect } from 'react';
import { Activity, AlertCircle, CheckCircle, AlertTriangle } from 'lucide-react';

interface StatusPageStatus {
  indicator: 'none' | 'minor' | 'major' | 'critical';
  description: string;
}

interface StatusPageResponse {
  status: StatusPageStatus;
  page?: {
    name: string;
    url: string;
  };
}

interface HyperPingMonitor {
  id: string;
  name: string;
  status: 'up' | 'down' | 'degraded' | 'unknown';
  uptime_percentage?: number;
}

interface HyperPingResponse {
  data: HyperPingMonitor;
}

type MonitoringProvider = 'statuspage' | 'hyperping';

export default function StatusBadge() {
  const [status, setStatus] = useState<StatusPageStatus>({
    indicator: 'none',
    description: 'Tous les systèmes sont opérationnels'
  });
  const [pageUrl, setPageUrl] = useState<string>('');
  const [isLoading, setIsLoading] = useState(true);
  const [isEnabled, setIsEnabled] = useState(false);
  const [provider, setProvider] = useState<MonitoringProvider>('statuspage');

  useEffect(() => {
    checkIfEnabled();
  }, []);

  useEffect(() => {
    if (isEnabled) {
      fetchStatus();
      const interval = setInterval(fetchStatus, 60000); // Update every 60 seconds
      return () => clearInterval(interval);
    }
  }, [isEnabled, provider]);

  const checkIfEnabled = async () => {
    try {
      const response = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/rest/v1/platform_settings?select=monitoring_provider,statuspage_enabled,statuspage_show_footer,hyperping_enabled,hyperping_show_footer&limit=1`, {
        headers: {
          'apikey': import.meta.env.VITE_SUPABASE_ANON_KEY,
          'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`
        }
      });

      if (response.ok) {
        const data = await response.json();
        if (data && data.length > 0) {
          const settings = data[0];
          const selectedProvider = settings.monitoring_provider;

          if (selectedProvider === 'statuspage' && settings.statuspage_enabled && settings.statuspage_show_footer) {
            setProvider('statuspage');
            setIsEnabled(true);
          } else if (selectedProvider === 'hyperping' && settings.hyperping_enabled && settings.hyperping_show_footer) {
            setProvider('hyperping');
            setIsEnabled(true);
          }
        }
      }
    } catch (error) {
          } finally {
      setIsLoading(false);
    }
  };

  const fetchStatus = async () => {
    try {
      if (provider === 'statuspage') {
        await fetchStatusPageStatus();
      } else if (provider === 'hyperping') {
        await fetchHyperPingStatus();
      }
    } catch (error) {
          }
  };

  const fetchStatusPageStatus = async () => {
    const response = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/rest/v1/platform_settings?select=statuspage_api_url&limit=1`, {
      headers: {
        'apikey': import.meta.env.VITE_SUPABASE_ANON_KEY,
        'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`
      }
    });

    if (!response.ok) return;

    const settings = await response.json();
    if (!settings || settings.length === 0) return;

    const apiUrl = settings[0].statuspage_api_url;
    if (!apiUrl) return;

    // Fetch status from StatusPage API
    const statusResponse = await fetch(`${apiUrl}/v2/summary.json`);
    if (!statusResponse.ok) return;

    const data: StatusPageResponse = await statusResponse.json();

    setStatus(data.status);
    if (data.page?.url) {
      setPageUrl(data.page.url);
    }
  };

  const fetchHyperPingStatus = async () => {
    const response = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/rest/v1/platform_settings?select=hyperping_api_key,hyperping_monitor_id&limit=1`, {
      headers: {
        'apikey': import.meta.env.VITE_SUPABASE_ANON_KEY,
        'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`
      }
    });

    if (!response.ok) return;

    const settings = await response.json();
    if (!settings || settings.length === 0) return;

    const apiKey = settings[0].hyperping_api_key;
    const monitorId = settings[0].hyperping_monitor_id;
    if (!apiKey || !monitorId) return;

    // Fetch status from HyperPing API
    const statusResponse = await fetch(`https://hyperping.io/api/v1/monitors/${monitorId}`, {
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Accept': 'application/json'
      }
    });

    if (!statusResponse.ok) return;

    const data: HyperPingResponse = await statusResponse.json();
    const monitor = data.data;

    // Convert HyperPing status to our status format
    let indicator: 'none' | 'minor' | 'major' | 'critical' = 'none';
    let description = 'Tous les systèmes sont opérationnels';

    switch (monitor.status) {
      case 'up':
        indicator = 'none';
        description = 'Tous les systèmes sont opérationnels';
        break;
      case 'degraded':
        indicator = 'minor';
        description = 'Performance dégradée';
        break;
      case 'down':
        indicator = 'critical';
        description = 'Système hors ligne';
        break;
      case 'unknown':
        indicator = 'major';
        description = 'Statut inconnu';
        break;
    }

    setStatus({ indicator, description });
    setPageUrl('https://hyperping.io');
  };

  if (isLoading || !isEnabled) {
    return null;
  }

  const getStatusColor = () => {
    switch (status.indicator) {
      case 'none':
        return 'bg-green-400';
      case 'minor':
        return 'bg-yellow-400';
      case 'major':
        return 'bg-orange-400';
      case 'critical':
        return 'bg-red-400';
      default:
        return 'bg-gray-400';
    }
  };

  const getStatusTextColor = () => {
    switch (status.indicator) {
      case 'none':
        return 'text-green-400';
      case 'minor':
        return 'text-yellow-400';
      case 'major':
        return 'text-orange-400';
      case 'critical':
        return 'text-red-400';
      default:
        return 'text-gray-400';
    }
  };

  const getStatusText = () => {
    switch (status.indicator) {
      case 'none':
        return 'Système Opérationnel';
      case 'minor':
        return 'Incident mineur';
      case 'major':
        return 'Incident majeur';
      case 'critical':
        return 'Panne critique';
      default:
        return 'Inconnu';
    }
  };

  const handleClick = () => {
    if (pageUrl) {
      window.open(pageUrl, '_blank');
    }
  };

  return (
    <div
      onClick={handleClick}
      className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-gray-800/50 border border-gray-700/50 backdrop-blur-sm ${
        pageUrl ? 'cursor-pointer hover:border-gray-600' : ''
      } transition-all duration-200`}
    >
      <div className="relative flex items-center">
        <span className={`inline-flex h-2 w-2 rounded-full ${getStatusColor()}`}></span>
        {status.indicator !== 'none' && (
          <span className={`absolute inline-flex h-2 w-2 rounded-full ${getStatusColor()} opacity-75 animate-ping`}></span>
        )}
      </div>
      <span className={`text-xs font-medium ${getStatusTextColor()}`}>{getStatusText()}</span>
    </div>
  );
}
