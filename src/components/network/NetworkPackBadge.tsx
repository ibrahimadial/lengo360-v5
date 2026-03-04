import { useState, useEffect } from 'react';
import { Shield, Crown, Star, Info } from 'lucide-react';
import { supabase } from '../../lib/supabase';

export default function NetworkPackBadge() {
  const [pack, setPack] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [showTooltip, setShowTooltip] = useState(false);

  useEffect(() => {
    fetchCurrentPack();

    const channel = supabase
      .channel('network_pack_changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'company_network_packs'
        },
        () => {
          fetchCurrentPack();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const fetchCurrentPack = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data: profile } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user.id)
        .maybeSingle();

      if (!profile?.company_id) return;

      const { data: subscription } = await supabase
        .from('company_network_packs')
        .select('*, packs:network_packs(*)')
        .eq('company_id', profile.company_id)
        .in('status', ['active', 'cancelled'])
        .gte('expires_at', new Date().toISOString())
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (subscription?.packs) {
        setPack({
          name: subscription.packs.name,
          slug: subscription.packs.slug,
          expiresAt: subscription.expires_at,
          status: subscription.status
        });
      } else {
        setPack(null);
      }
    } catch (error) {
    } finally {
      setLoading(false);
    }
  };

  if (loading || !pack) {
    return null;
  }

  const getPackIcon = () => {
    if (pack.slug === 'nimba-verified') return Crown;
    if (pack.slug === 'bate') return Star;
    return Shield;
  };

  const getPackColor = () => {
    if (pack.slug === 'nimba-verified') return { bg: '#FFD700', text: '#000', border: '#FFA500' };
    if (pack.slug === 'bate') return { bg: '#2362B0', text: '#fff', border: '#1a4a80' };
    return { bg: '#F97316', text: '#fff', border: '#ea580c' };
  };

  const Icon = getPackIcon();
  const colors = getPackColor();
  const expiresIn = Math.ceil((new Date(pack.expiresAt).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24));

  return (
    <div className="relative">
      <button
        onMouseEnter={() => setShowTooltip(true)}
        onMouseLeave={() => setShowTooltip(false)}
        className="flex items-center gap-2 px-3 py-1.5 rounded-lg transition-all hover:opacity-90 shadow-sm"
        style={{
          backgroundColor: colors.bg,
          color: colors.text,
          borderWidth: '1px',
          borderStyle: 'solid',
          borderColor: colors.border
        }}
      >
        <Icon size={16} />
        <span className="text-sm font-semibold">{pack.name}</span>
      </button>

      {showTooltip && (
        <div className="absolute top-full mt-2 right-0 z-50 w-64 bg-white rounded-lg shadow-xl border-2 border-gray-200 p-4">
          <div className="flex items-start gap-3 mb-3">
            <div
              className="w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0"
              style={{ backgroundColor: colors.bg }}
            >
              <Icon size={20} style={{ color: colors.text }} />
            </div>
            <div className="flex-1">
              <h4 className="font-semibold text-gray-900 text-sm">{pack.name}</h4>
              <p className="text-xs text-gray-600 mt-0.5">
                {pack.status === 'active' ? 'Pack actif' : 'Pack annulé'}
              </p>
            </div>
          </div>

          <div className="space-y-2 text-xs">
            <div className="flex items-center justify-between py-1.5 px-2 bg-gray-50 rounded">
              <span className="text-gray-600">Statut</span>
              <span className={`font-semibold ${pack.status === 'active' ? 'text-green-600' : 'text-orange-600'}`}>
                {pack.status === 'active' ? 'Actif' : 'Annulé'}
              </span>
            </div>

            <div className="flex items-center justify-between py-1.5 px-2 bg-gray-50 rounded">
              <span className="text-gray-600">Expire dans</span>
              <span className={`font-semibold ${expiresIn <= 7 ? 'text-red-600' : 'text-gray-900'}`}>
                {expiresIn} jour{expiresIn > 1 ? 's' : ''}
              </span>
            </div>

            <div className="flex items-center justify-between py-1.5 px-2 bg-gray-50 rounded">
              <span className="text-gray-600">Date d'expiration</span>
              <span className="font-semibold text-gray-900">
                {new Date(pack.expiresAt).toLocaleDateString('fr-FR', {
                  day: '2-digit',
                  month: 'short',
                  year: 'numeric'
                })}
              </span>
            </div>
          </div>

          {expiresIn <= 7 && (
            <div className="mt-3 p-2 bg-amber-50 border border-amber-200 rounded text-xs text-amber-800">
              <div className="flex items-start gap-1.5">
                <Info size={14} className="flex-shrink-0 mt-0.5" />
                <span>Votre pack expire bientôt. Pensez à le renouveler !</span>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
