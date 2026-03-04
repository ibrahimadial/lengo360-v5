import React, { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { Plus, Trash2, Save, RefreshCw, Info } from 'lucide-react';

interface RTSTaxBracket {
  id: string;
  company_id: string;
  bracket_name: string;
  min_amount: number;
  max_amount: number | null;
  rate: number;
  order_index: number;
  active: boolean;
}

interface RTSTaxBracketsManagerProps {
  companyId: string;
}

export default function RTSTaxBracketsManager({ companyId }: RTSTaxBracketsManagerProps) {
  const [brackets, setBrackets] = useState<RTSTaxBracket[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null);

  useEffect(() => {
    loadBrackets();
  }, [companyId]);

  const loadBrackets = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('rts_tax_brackets')
        .select('*')
        .eq('company_id', companyId)
        .order('order_index');

      if (error) throw error;

      if (!data || data.length === 0) {
        const { error: rpcError } = await supabase.rpc('create_default_rts_brackets', {
          p_company_id: companyId
        });

        if (rpcError) throw rpcError;

        const { data: newData, error: reloadError } = await supabase
          .from('rts_tax_brackets')
          .select('*')
          .eq('company_id', companyId)
          .order('order_index');

        if (reloadError) throw reloadError;
        setBrackets(newData || []);
      } else {
        setBrackets(data);
      }
    } catch (error: any) {
      setMessage({ type: 'error', text: error.message });
    } finally {
      setLoading(false);
    }
  };

  const handleAddBracket = () => {
    const lastBracket = brackets[brackets.length - 1];
    const newBracket: RTSTaxBracket = {
      id: `temp-${Date.now()}`,
      company_id: companyId,
      bracket_name: `Tranche ${brackets.length + 1}`,
      min_amount: lastBracket ? (lastBracket.max_amount || 0) + 1 : 0,
      max_amount: null,
      rate: 5,
      order_index: brackets.length + 1,
      active: true
    };
    setBrackets([...brackets, newBracket]);
  };

  const handleUpdateBracket = (index: number, field: keyof RTSTaxBracket, value: any) => {
    const updated = [...brackets];
    updated[index] = { ...updated[index], [field]: value };
    setBrackets(updated);
  };

  const handleDeleteBracket = async (index: number) => {
    const bracket = brackets[index];

    if (bracket.id.startsWith('temp-')) {
      setBrackets(brackets.filter((_, i) => i !== index));
      return;
    }

    if (!confirm('Êtes-vous sûr de vouloir supprimer cette tranche ?')) return;

    try {
      const { error } = await supabase
        .from('rts_tax_brackets')
        .delete()
        .eq('id', bracket.id);

      if (error) throw error;

      setBrackets(brackets.filter((_, i) => i !== index));
      setMessage({ type: 'success', text: 'Tranche supprimée avec succès' });
    } catch (error: any) {
      setMessage({ type: 'error', text: error.message });
    }
  };

  const handleSave = async () => {
    try {
      setSaving(true);
      setMessage(null);

      for (const bracket of brackets) {
        if (bracket.id.startsWith('temp-')) {
          const { id, ...bracketData } = bracket;
          const { error } = await supabase
            .from('rts_tax_brackets')
            .insert(bracketData);

          if (error) throw error;
        } else {
          const { error } = await supabase
            .from('rts_tax_brackets')
            .update({
              bracket_name: bracket.bracket_name,
              min_amount: bracket.min_amount,
              max_amount: bracket.max_amount,
              rate: bracket.rate,
              order_index: bracket.order_index,
              active: bracket.active
            })
            .eq('id', bracket.id);

          if (error) throw error;
        }
      }

      await loadBrackets();
      setMessage({ type: 'success', text: 'Tranches RTS enregistrées avec succès' });
    } catch (error: any) {
      setMessage({ type: 'error', text: error.message });
    } finally {
      setSaving(false);
    }
  };

  const handleResetToDefault = async () => {
    if (!confirm('Êtes-vous sûr de vouloir réinitialiser aux tranches par défaut ? Cela supprimera toutes vos tranches personnalisées.')) {
      return;
    }

    try {
      setSaving(true);
      setMessage(null);

      await supabase
        .from('rts_tax_brackets')
        .delete()
        .eq('company_id', companyId);

      const { error } = await supabase.rpc('create_default_rts_brackets', {
        p_company_id: companyId
      });

      if (error) throw error;

      await loadBrackets();
      setMessage({ type: 'success', text: 'Tranches RTS réinitialisées avec succès' });
    } catch (error: any) {
      setMessage({ type: 'error', text: error.message });
    } finally {
      setSaving(false);
    }
  };

  const formatCurrency = (amount: number | null) => {
    if (amount === null) return 'Illimité';
    return new Intl.NumberFormat('fr-FR', {
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(amount) + ' GNF';
  };

  const formatShortAmount = (amount: number | null) => {
    if (amount === null) return 'Illimité';
    if (amount >= 1000000) {
      return (amount / 1000000).toFixed(1).replace('.0', '') + 'M';
    }
    if (amount >= 1000) {
      return (amount / 1000).toFixed(0) + 'K';
    }
    return amount.toString();
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
        <div className="flex items-start space-x-3">
          <Info className="h-5 w-5 text-blue-600 mt-0.5 flex-shrink-0" />
          <div className="text-sm text-blue-800">
            <p className="font-semibold mb-1">Configuration des tranches RTS (Retenue à la Source)</p>
            <p className="mb-2">
              Le système RTS utilise un barème progressif par tranches. Chaque tranche de revenu imposable
              est taxée à un taux différent. Les tranches sont appliquées dans l'ordre jusqu'à ce que
              le revenu total soit épuisé.
            </p>
            <p className="text-xs bg-white/50 p-2 rounded">
              <strong>💡 Astuce :</strong> Pour saisir facilement les montants :
              1 million = 1000000 GNF • 1.5M = 1500000 GNF • 3M = 3000000 GNF
            </p>
          </div>
        </div>
      </div>

      {message && (
        <div className={`p-4 rounded-lg ${
          message.type === 'success' ? 'bg-green-50 text-green-800 border border-green-200' : 'bg-red-50 text-red-800 border border-red-200'
        }`}>
          {message.text}
        </div>
      )}

      <div className="bg-white rounded-lg shadow-sm border border-gray-200">
        <div className="p-6 border-b border-gray-200">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold text-gray-900">Tranches d'imposition RTS</h3>
            <div className="flex space-x-2">
              <button
                onClick={handleResetToDefault}
                disabled={saving}
                className="flex items-center space-x-2 px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <RefreshCw className="h-4 w-4" />
                <span>Réinitialiser</span>
              </button>
              <button
                onClick={handleAddBracket}
                className="flex items-center space-x-2 px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700"
              >
                <Plus className="h-4 w-4" />
                <span>Ajouter une tranche</span>
              </button>
            </div>
          </div>
        </div>

        <div className="p-6">
          <div className="space-y-4">
            {brackets.map((bracket, index) => (
              <div key={bracket.id} className="border border-gray-200 rounded-lg p-4 bg-gray-50">
                <div className="grid grid-cols-1 md:grid-cols-6 gap-4">
                  <div className="md:col-span-2">
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Nom de la tranche
                    </label>
                    <input
                      type="text"
                      value={bracket.bracket_name}
                      onChange={(e) => handleUpdateBracket(index, 'bracket_name', e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Montant min
                    </label>
                    <div className="relative">
                      <input
                        type="number"
                        value={bracket.min_amount}
                        onChange={(e) => handleUpdateBracket(index, 'min_amount', parseFloat(e.target.value) || 0)}
                        className="w-full px-3 py-2 pr-16 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        placeholder="0"
                      />
                      <span className="absolute right-3 top-2 text-gray-500 text-sm">GNF</span>
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Montant max
                    </label>
                    <div className="relative">
                      <input
                        type="number"
                        value={bracket.max_amount || ''}
                        onChange={(e) => handleUpdateBracket(index, 'max_amount', e.target.value ? parseFloat(e.target.value) : null)}
                        placeholder="Illimité"
                        className="w-full px-3 py-2 pr-16 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      />
                      <span className="absolute right-3 top-2 text-gray-500 text-sm">GNF</span>
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Taux (%)
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      value={bracket.rate}
                      onChange={(e) => handleUpdateBracket(index, 'rate', parseFloat(e.target.value) || 0)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  </div>

                  <div className="flex items-end space-x-2">
                    <label className="flex items-center space-x-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={bracket.active}
                        onChange={(e) => handleUpdateBracket(index, 'active', e.target.checked)}
                        className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                      />
                      <span className="text-sm text-gray-700">Active</span>
                    </label>
                    <button
                      onClick={() => handleDeleteBracket(index)}
                      className="p-2 text-red-600 hover:bg-red-50 rounded-lg"
                    >
                      <Trash2 className="h-5 w-5" />
                    </button>
                  </div>
                </div>

                <div className="mt-3 pt-3 border-t border-gray-200">
                  <p className="text-sm text-gray-600">
                    Tranche {bracket.order_index} : De <span className="font-semibold text-blue-700">{formatShortAmount(bracket.min_amount)}</span> à{' '}
                    <span className="font-semibold text-blue-700">{formatShortAmount(bracket.max_amount)}</span> GNF - Taux : <span className="font-semibold text-green-700">{bracket.rate}%</span>
                  </p>
                </div>
              </div>
            ))}

            {brackets.length === 0 && (
              <div className="text-center py-12 text-gray-500">
                <p>Aucune tranche configurée. Cliquez sur "Ajouter une tranche" pour commencer.</p>
              </div>
            )}
          </div>

          {brackets.length > 0 && (
            <div className="mt-6 flex justify-end">
              <button
                onClick={handleSave}
                disabled={saving}
                className="flex items-center space-x-2 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Save className="h-5 w-5" />
                <span>{saving ? 'Enregistrement...' : 'Enregistrer les tranches'}</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
