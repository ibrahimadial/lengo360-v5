import React, { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { Tag, Plus, CreditCard as Edit2, Trash2, Search, Calendar, Percent, DollarSign, Users, TrendingUp, Gift, Copy, Check } from 'lucide-react';

interface PromoCode {
  id: string;
  code: string;
  description: string;
  discount_type: 'percentage' | 'fixed_amount';
  discount_value: number;
  valid_from: string;
  valid_until: string;
  max_uses: number | null;
  current_uses: number;
  min_purchase_amount: number;
  applicable_plans: string[] | null;
  is_active: boolean;
  is_for_renewal: boolean;
  is_for_new_subscription: boolean;
  created_at: string;
}

interface SubscriptionPlan {
  id: string;
  name: string;
}

interface PromoCodeUsage {
  id: string;
  company_name: string;
  original_amount: number;
  discount_amount: number;
  final_amount: number;
  used_at: string;
}

export default function PromoCodesManager() {
  const [promoCodes, setPromoCodes] = useState<PromoCode[]>([]);
  const [subscriptionPlans, setSubscriptionPlans] = useState<SubscriptionPlan[]>([]);
  const [selectedUsage, setSelectedUsage] = useState<PromoCodeUsage[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [showUsageModal, setShowUsageModal] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState<'all' | 'active' | 'inactive' | 'expired'>('all');
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [editingPromoCode, setEditingPromoCode] = useState<PromoCode | null>(null);
  const [formData, setFormData] = useState({
    code: '',
    description: '',
    discount_type: 'percentage' as 'percentage' | 'fixed_amount',
    discount_value: '',
    valid_from: new Date().toISOString().split('T')[0],
    valid_until: '',
    max_uses: '',
    min_purchase_amount: '0',
    applicable_plans: [] as string[],
    is_active: true,
    is_for_renewal: false,
    is_for_new_subscription: true
  });

  useEffect(() => {
    loadPromoCodes();
    loadSubscriptionPlans();
  }, []);

  const loadPromoCodes = async () => {
    try {
      const { data, error } = await supabase
        .from('promo_codes')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setPromoCodes(data || []);
    } catch (error) {
          } finally {
      setLoading(false);
    }
  };

  const loadSubscriptionPlans = async () => {
    try {
      const { data, error } = await supabase
        .from('subscription_plans')
        .select('id, name')
        .order('name');

      if (error) throw error;
      setSubscriptionPlans(data || []);
    } catch (error) {
          }
  };

  const loadPromoCodeUsage = async (promoCodeId: string) => {
    try {
      const { data, error } = await supabase
        .from('promo_code_usage')
        .select(`
          id,
          original_amount,
          discount_amount,
          final_amount,
          used_at,
          companies!inner(name)
        `)
        .eq('promo_code_id', promoCodeId)
        .order('used_at', { ascending: false });

      if (error) throw error;

      const usage = data?.map(item => ({
        id: item.id,
        company_name: (item.companies as any).name,
        original_amount: item.original_amount,
        discount_amount: item.discount_amount,
        final_amount: item.final_amount,
        used_at: item.used_at
      })) || [];

      setSelectedUsage(usage);
      setShowUsageModal(true);
    } catch (error) {
          }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      const promoCodeData = {
        code: formData.code.toUpperCase().trim(),
        description: formData.description,
        discount_type: formData.discount_type,
        discount_value: parseFloat(formData.discount_value),
        valid_from: new Date(formData.valid_from).toISOString(),
        valid_until: new Date(formData.valid_until).toISOString(),
        max_uses: formData.max_uses ? parseInt(formData.max_uses) : null,
        min_purchase_amount: parseFloat(formData.min_purchase_amount),
        applicable_plans: formData.applicable_plans.length > 0 ? formData.applicable_plans : null,
        is_active: formData.is_active,
        is_for_renewal: formData.is_for_renewal,
        is_for_new_subscription: formData.is_for_new_subscription
      };

      if (editingPromoCode) {
        const { error } = await supabase
          .from('promo_codes')
          .update(promoCodeData)
          .eq('id', editingPromoCode.id);

        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('promo_codes')
          .insert([promoCodeData]);

        if (error) throw error;
      }

      await loadPromoCodes();
      resetForm();
    } catch (error: any) {
            alert(error.message || 'Erreur lors de la sauvegarde du code promo');
    }
  };

  const handleEdit = (promoCode: PromoCode) => {
    setEditingPromoCode(promoCode);
    setFormData({
      code: promoCode.code,
      description: promoCode.description || '',
      discount_type: promoCode.discount_type,
      discount_value: promoCode.discount_value.toString(),
      valid_from: new Date(promoCode.valid_from).toISOString().split('T')[0],
      valid_until: new Date(promoCode.valid_until).toISOString().split('T')[0],
      max_uses: promoCode.max_uses?.toString() || '',
      min_purchase_amount: promoCode.min_purchase_amount.toString(),
      applicable_plans: promoCode.applicable_plans || [],
      is_active: promoCode.is_active,
      is_for_renewal: promoCode.is_for_renewal,
      is_for_new_subscription: promoCode.is_for_new_subscription
    });
    setShowForm(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Êtes-vous sûr de vouloir supprimer ce code promo ?')) return;

    try {
      const { error } = await supabase
        .from('promo_codes')
        .delete()
        .eq('id', id);

      if (error) throw error;
      await loadPromoCodes();
    } catch (error) {
          }
  };

  const toggleActive = async (id: string, currentStatus: boolean) => {
    try {
      const { error } = await supabase
        .from('promo_codes')
        .update({ is_active: !currentStatus })
        .eq('id', id);

      if (error) throw error;
      await loadPromoCodes();
    } catch (error) {
          }
  };

  const copyToClipboard = (code: string) => {
    navigator.clipboard.writeText(code);
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(null), 2000);
  };

  const resetForm = () => {
    setFormData({
      code: '',
      description: '',
      discount_type: 'percentage',
      discount_value: '',
      valid_from: new Date().toISOString().split('T')[0],
      valid_until: '',
      max_uses: '',
      min_purchase_amount: '0',
      applicable_plans: [],
      is_active: true,
      is_for_renewal: false,
      is_for_new_subscription: true
    });
    setEditingPromoCode(null);
    setShowForm(false);
  };

  const getDiscountDisplay = (promoCode: PromoCode) => {
    if (promoCode.discount_type === 'percentage') {
      return `${promoCode.discount_value}%`;
    }
    return `${promoCode.discount_value.toLocaleString()} GNF`;
  };

  const isExpired = (validUntil: string) => {
    return new Date(validUntil) < new Date();
  };

  const filteredPromoCodes = promoCodes.filter(promo => {
    const matchesSearch = promo.code.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         promo.description?.toLowerCase().includes(searchTerm.toLowerCase());

    if (!matchesSearch) return false;

    switch (filterStatus) {
      case 'active':
        return promo.is_active && !isExpired(promo.valid_until);
      case 'inactive':
        return !promo.is_active;
      case 'expired':
        return isExpired(promo.valid_until);
      default:
        return true;
    }
  });

  const stats = {
    total: promoCodes.length,
    active: promoCodes.filter(p => p.is_active && !isExpired(p.valid_until)).length,
    expired: promoCodes.filter(p => isExpired(p.valid_until)).length,
    totalUsage: promoCodes.reduce((sum, p) => sum + p.current_uses, 0)
  };

  if (loading) {
    return <div className="flex justify-center items-center h-64">Chargement...</div>;
  }

  return (
    <div className="space-y-6">
      {/* Statistiques */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Total Codes</p>
              <p className="text-2xl font-bold text-gray-900">{stats.total}</p>
            </div>
            <Tag className="w-8 h-8 text-blue-600" />
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Codes Actifs</p>
              <p className="text-2xl font-bold text-green-600">{stats.active}</p>
            </div>
            <Gift className="w-8 h-8 text-green-600" />
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Codes Expirés</p>
              <p className="text-2xl font-bold text-red-600">{stats.expired}</p>
            </div>
            <Calendar className="w-8 h-8 text-red-600" />
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Utilisations</p>
              <p className="text-2xl font-bold text-purple-600">{stats.totalUsage}</p>
            </div>
            <TrendingUp className="w-8 h-8 text-purple-600" />
          </div>
        </div>
      </div>

      {/* En-tête */}
      <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold text-gray-900">Codes Promo</h2>
            <p className="text-gray-600">Gérez les codes promotionnels pour les abonnements</p>
          </div>
          <button
            onClick={() => setShowForm(true)}
            className="inline-flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            <Plus className="w-5 h-5 mr-2" />
            Nouveau Code Promo
          </button>
        </div>

        {/* Filtres */}
        <div className="flex flex-col md:flex-row gap-4 mt-6">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
            <input
              type="text"
              placeholder="Rechercher un code..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value as any)}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            <option value="all">Tous les statuts</option>
            <option value="active">Actifs</option>
            <option value="inactive">Inactifs</option>
            <option value="expired">Expirés</option>
          </select>
        </div>
      </div>

      {/* Liste des codes promo */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Code</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Description</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Réduction</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Type</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Validité</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Utilisation</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Statut</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Actions</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {filteredPromoCodes.map((promo) => {
                const expired = isExpired(promo.valid_until);
                const usagePercent = promo.max_uses ? (promo.current_uses / promo.max_uses) * 100 : 0;

                return (
                  <tr key={promo.id} className={expired ? 'bg-gray-50' : ''}>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        <code className="px-3 py-1 bg-blue-100 text-blue-800 rounded font-mono text-sm font-bold">
                          {promo.code}
                        </code>
                        <button
                          onClick={() => copyToClipboard(promo.code)}
                          className="text-gray-400 hover:text-gray-600"
                        >
                          {copiedCode === promo.code ? (
                            <Check className="w-4 h-4 text-green-600" />
                          ) : (
                            <Copy className="w-4 h-4" />
                          )}
                        </button>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-sm text-gray-900">{promo.description}</div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-1 text-sm font-semibold text-gray-900">
                        {promo.discount_type === 'percentage' ? (
                          <Percent className="w-4 h-4 text-green-600" />
                        ) : (
                          <DollarSign className="w-4 h-4 text-green-600" />
                        )}
                        {getDiscountDisplay(promo)}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex flex-col gap-1">
                        {promo.is_for_new_subscription && (
                          <span className="inline-flex items-center px-2 py-1 rounded-full text-xs bg-blue-100 text-blue-800">
                            Nouveaux abonnements
                          </span>
                        )}
                        {promo.is_for_renewal && (
                          <span className="inline-flex items-center px-2 py-1 rounded-full text-xs bg-purple-100 text-purple-800">
                            Réabonnements
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-sm text-gray-900">
                        {new Date(promo.valid_from).toLocaleDateString()} - {new Date(promo.valid_until).toLocaleDateString()}
                      </div>
                      {expired && (
                        <span className="inline-flex items-center px-2 py-1 rounded-full text-xs bg-red-100 text-red-800 mt-1">
                          Expiré
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => loadPromoCodeUsage(promo.id)}
                          className="text-sm text-blue-600 hover:text-blue-800 font-medium"
                        >
                          {promo.current_uses} {promo.max_uses ? `/ ${promo.max_uses}` : ''}
                        </button>
                        {promo.max_uses && (
                          <div className="flex-1 bg-gray-200 rounded-full h-2 min-w-[60px]">
                            <div
                              className={`h-2 rounded-full ${
                                usagePercent >= 100 ? 'bg-red-600' : usagePercent >= 75 ? 'bg-yellow-600' : 'bg-green-600'
                              }`}
                              style={{ width: `${Math.min(usagePercent, 100)}%` }}
                            />
                          </div>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <button
                        onClick={() => toggleActive(promo.id, promo.is_active)}
                        className={`px-3 py-1 rounded-full text-xs font-medium ${
                          promo.is_active
                            ? 'bg-green-100 text-green-800'
                            : 'bg-gray-100 text-gray-800'
                        }`}
                      >
                        {promo.is_active ? 'Actif' : 'Inactif'}
                      </button>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => handleEdit(promo)}
                          className="text-blue-600 hover:text-blue-800"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(promo.id)}
                          className="text-red-600 hover:text-red-800"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Formulaire de création/édition */}
      {showForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <h3 className="text-lg font-semibold mb-4">
                {editingPromoCode ? 'Modifier le code promo' : 'Nouveau code promo'}
              </h3>

              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Code Promo *
                    </label>
                    <input
                      type="text"
                      required
                      value={formData.code}
                      onChange={(e) => setFormData({ ...formData, code: e.target.value.toUpperCase() })}
                      placeholder="PROMO2026"
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg font-mono uppercase"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Type de réduction *
                    </label>
                    <select
                      required
                      value={formData.discount_type}
                      onChange={(e) => setFormData({ ...formData, discount_type: e.target.value as any })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                    >
                      <option value="percentage">Pourcentage (%)</option>
                      <option value="fixed_amount">Montant fixe (GNF)</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Description
                  </label>
                  <textarea
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    rows={2}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Valeur de réduction *
                    </label>
                    <input
                      type="number"
                      required
                      min="0"
                      step="0.01"
                      value={formData.discount_value}
                      onChange={(e) => setFormData({ ...formData, discount_value: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Montant minimum d'achat
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={formData.min_purchase_amount}
                      onChange={(e) => setFormData({ ...formData, min_purchase_amount: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Date de début *
                    </label>
                    <input
                      type="date"
                      required
                      value={formData.valid_from}
                      onChange={(e) => setFormData({ ...formData, valid_from: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Date de fin *
                    </label>
                    <input
                      type="date"
                      required
                      value={formData.valid_until}
                      onChange={(e) => setFormData({ ...formData, valid_until: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Nombre maximum d'utilisations
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={formData.max_uses}
                    onChange={(e) => setFormData({ ...formData, max_uses: e.target.value })}
                    placeholder="Illimité"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Plans applicables
                  </label>
                  <div className="space-y-2 max-h-32 overflow-y-auto border border-gray-300 rounded-lg p-3">
                    <label className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={formData.applicable_plans.length === 0}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setFormData({ ...formData, applicable_plans: [] });
                          }
                        }}
                        className="rounded"
                      />
                      <span className="text-sm">Tous les plans</span>
                    </label>
                    {subscriptionPlans.map(plan => (
                      <label key={plan.id} className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={formData.applicable_plans.includes(plan.id)}
                          onChange={(e) => {
                            if (e.target.checked) {
                              setFormData({
                                ...formData,
                                applicable_plans: [...formData.applicable_plans, plan.id]
                              });
                            } else {
                              setFormData({
                                ...formData,
                                applicable_plans: formData.applicable_plans.filter(id => id !== plan.id)
                              });
                            }
                          }}
                          className="rounded"
                        />
                        <span className="text-sm">{plan.name}</span>
                      </label>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={formData.is_for_new_subscription}
                      onChange={(e) => setFormData({ ...formData, is_for_new_subscription: e.target.checked })}
                      className="rounded"
                    />
                    <span className="text-sm font-medium">Valide pour les nouveaux abonnements</span>
                  </label>

                  <label className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={formData.is_for_renewal}
                      onChange={(e) => setFormData({ ...formData, is_for_renewal: e.target.checked })}
                      className="rounded"
                    />
                    <span className="text-sm font-medium">Valide pour les réabonnements</span>
                  </label>

                  <label className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={formData.is_active}
                      onChange={(e) => setFormData({ ...formData, is_active: e.target.checked })}
                      className="rounded"
                    />
                    <span className="text-sm font-medium">Code actif</span>
                  </label>
                </div>

                <div className="flex justify-end gap-2 pt-4">
                  <button
                    type="button"
                    onClick={resetForm}
                    className="px-4 py-2 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200"
                  >
                    Annuler
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                  >
                    {editingPromoCode ? 'Mettre à jour' : 'Créer'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Modal d'utilisation */}
      {showUsageModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg max-w-4xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold">Historique d'utilisation</h3>
                <button
                  onClick={() => setShowUsageModal(false)}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <span className="text-2xl">×</span>
                </button>
              </div>

              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Entreprise</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Montant original</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Réduction</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Montant final</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Date</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {selectedUsage.map((usage) => (
                      <tr key={usage.id}>
                        <td className="px-6 py-4 text-sm text-gray-900">{usage.company_name}</td>
                        <td className="px-6 py-4 text-sm text-gray-900">{usage.original_amount.toLocaleString()} GNF</td>
                        <td className="px-6 py-4 text-sm text-green-600 font-medium">-{usage.discount_amount.toLocaleString()} GNF</td>
                        <td className="px-6 py-4 text-sm font-bold text-gray-900">{usage.final_amount.toLocaleString()} GNF</td>
                        <td className="px-6 py-4 text-sm text-gray-500">{new Date(usage.used_at).toLocaleString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
