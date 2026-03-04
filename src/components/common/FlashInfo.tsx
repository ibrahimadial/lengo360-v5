import { useState, useEffect } from 'react';
import { X, Info, CheckCircle, AlertTriangle, AlertCircle, Sparkles } from 'lucide-react';
import { supabase } from '../../lib/supabase';

interface FlashInfoData {
  id: string;
  title: string;
  message: string;
  type: 'info' | 'success' | 'warning' | 'error';
}

export default function FlashInfo() {
  const [flashInfo, setFlashInfo] = useState<FlashInfoData | null>(null);
  const [isVisible, setIsVisible] = useState(false);
  const [isClosing, setIsClosing] = useState(false);

  useEffect(() => {
    loadFlashInfo();

    const channel = supabase
      .channel('flash-info-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'flash_infos',
        },
        () => {
          loadFlashInfo();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  // Ajouter un padding au body quand la flash info est visible
  useEffect(() => {
    if (isVisible && flashInfo && !isClosing) {
      document.body.style.paddingTop = '48px';
    } else {
      document.body.style.paddingTop = '0';
    }

    return () => {
      document.body.style.paddingTop = '0';
    };
  }, [isVisible, flashInfo, isClosing]);

  const loadFlashInfo = async () => {
    try {
      const { data, error } = await supabase
        .from('flash_infos')
        .select('id, title, message, type')
        .eq('is_active', true)
        .gte('end_date', new Date().toISOString())
        .lte('start_date', new Date().toISOString())
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (error) throw error;

      if (data) {
        const dismissedFlashIds = JSON.parse(
          sessionStorage.getItem('dismissedFlashInfos') || '[]'
        );

        if (!dismissedFlashIds.includes(data.id)) {
          setFlashInfo(data);
          setIsVisible(true);
        }
      } else {
        setFlashInfo(null);
        setIsVisible(false);
      }
    } catch (error) {
          }
  };

  const handleClose = () => {
    if (flashInfo) {
      setIsClosing(true);
      setTimeout(() => {
        const dismissedFlashIds = JSON.parse(
          sessionStorage.getItem('dismissedFlashInfos') || '[]'
        );
        dismissedFlashIds.push(flashInfo.id);
        sessionStorage.setItem('dismissedFlashInfos', JSON.stringify(dismissedFlashIds));
        setIsVisible(false);
        setIsClosing(false);
      }, 300);
    }
  };

  if (!isVisible || !flashInfo) return null;

  const getStyles = () => {
    switch (flashInfo.type) {
      case 'success':
        return {
          bg: 'from-emerald-500/95 to-emerald-600/95',
          border: 'border-emerald-400/30',
          icon: <CheckCircle className="w-4 h-4" />,
          accentGlow: 'shadow-emerald-500/20'
        };
      case 'warning':
        return {
          bg: 'from-amber-500/95 to-amber-600/95',
          border: 'border-amber-400/30',
          icon: <AlertTriangle className="w-4 h-4" />,
          accentGlow: 'shadow-amber-500/20'
        };
      case 'error':
        return {
          bg: 'from-rose-500/95 to-rose-600/95',
          border: 'border-rose-400/30',
          icon: <AlertCircle className="w-4 h-4" />,
          accentGlow: 'shadow-rose-500/20'
        };
      default:
        return {
          bg: 'from-blue-600/95 to-indigo-600/95',
          border: 'border-blue-400/30',
          icon: <Sparkles className="w-4 h-4" />,
          accentGlow: 'shadow-blue-500/20'
        };
    }
  };

  const styles = getStyles();

  return (
    <div
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
        isClosing ? 'opacity-0 -translate-y-full' : 'opacity-100 translate-y-0'
      }`}
    >
      <div className={`bg-gradient-to-r ${styles.bg} backdrop-blur-sm border-b ${styles.border} shadow-lg ${styles.accentGlow}`}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3 py-2">
            {/* Icon with glow effect */}
            <div className="flex-shrink-0 flex items-center justify-center w-7 h-7 bg-white/20 rounded-lg backdrop-blur-sm">
              <div className="text-white">
                {styles.icon}
              </div>
            </div>

            {/* Content */}
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="font-semibold text-white text-xs sm:text-sm leading-tight">
                  {flashInfo.title}
                </h3>
                <span className="hidden sm:inline text-white/40">•</span>
                <p className="text-white/90 text-xs sm:text-sm leading-tight">
                  {flashInfo.message}
                </p>
              </div>
            </div>

            {/* Close button */}
            <button
              onClick={handleClose}
              className="flex-shrink-0 group relative p-1.5 rounded-lg hover:bg-white/10 transition-all duration-200"
              title="Fermer"
              aria-label="Fermer le message"
            >
              <X className="w-4 h-4 text-white/80 group-hover:text-white transition-colors" />
            </button>
          </div>
        </div>
      </div>

      {/* Subtle bottom accent line */}
      <div className="h-0.5 bg-gradient-to-r from-transparent via-white/30 to-transparent" />
    </div>
  );
}
