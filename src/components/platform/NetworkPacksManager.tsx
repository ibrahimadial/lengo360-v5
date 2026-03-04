import { useState, useEffect } from 'react';
import { Plus, Edit2, Trash2, Save, X, Network, Users, DollarSign, Calendar, Check, Power, Gift, AlertTriangle, Building2, History, FileText } from 'lucide-react';
import { supabase } from '../../lib/supabase';

interface NetworkPack {
  id: string;
  name: string;
  slug: string;
  description: string;
  price_monthly: number | string;
  price_yearly: number | string;
  features: string[];
  active: boolean;
  display_order: number;
  created_at: string;
  updated_at: string;
}

interface CompanyPack {
  id: string;
  company_id: string;
  pack_id: string;
  status: string;
  billing_cycle: string;
  started_at: string;
  expires_at: string;
  created_at: string;
  updated_at: string;
  company: {
    name: string;
    email: string;
  };
}

const AVAILABLE_FEATURES = [
  'Publication d\'opportunités d\'affaires',
  'Consultation d\'opportunités d\'affaires',
  'Connexions avec d\'autres entreprises',
  'Messagerie directe sécurisée',
  'Visibilité dans l\'annuaire des entreprises',
  'Profil entreprise détaillé',
  'Notifications en temps réel',
  'Recherche avancée d\'entreprises',
  'Filtres par secteur d\'activité',
  'Statistiques de visibilité',
  'Badge de membre premium',
  'Support prioritaire',
  'Accès aux événements exclusifs',
  'Partage de documents',
  'Création de groupes de discussion',
];

export default function NetworkPacksManager() {
  const baseCurrency = 'GNF';
  const [packs, setPacks] = useState<NetworkPack[]>([]);
  const [companyPacks, setCompanyPacks] = useState<CompanyPack[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingPack, setEditingPack] = useState<NetworkPack | null>(null);
  const [selectedPackId, setSelectedPackId] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    slug: '',
    description: '',
    price_monthly: '',
    yearly_discount_percent: '20',
    features: [] as string[],
    display_order: '0',
    active: true,
  });

  const [showAssignModal, setShowAssignModal] = useState(false);
  const [assignPackId, setAssignPackId] = useState<string | null>(null);
  const [companies, setCompanies] = useState<any[]>([]);
  const [selectedCompanyId, setSelectedCompanyId] = useState<string>('');
  const [assignmentData, setAssignmentData] = useState({
    billing_cycle: 'monthly',
    duration_months: '1',
  });
  const [assigning, setAssigning] = useState(false);

  const [showAuditLogs, setShowAuditLogs] = useState(false);
  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  const [loadingLogs, setLoadingLogs] = useState(false);

  useEffect(() => {
    fetchPacks();
  }, []);

  useEffect(() => {
    if (selectedPackId) {
      fetchCompanyPacks(selectedPackId);
    }
  }, [selectedPackId]);

  const calculateYearlyPrice = () => {
    const monthly = parseFloat(formData.price_monthly) || 0;
    const discount = parseFloat(formData.yearly_discount_percent) || 0;
    const yearlyBase = monthly * 12;
    const yearlyPrice = yearlyBase - (yearlyBase * discount / 100);
    return Math.round(yearlyPrice);
  };

  const fetchPacks = async () => {
    try {
      
      const { data, error } = await supabase
        .from('network_packs')
        .select('*')
        .order('display_order', { ascending: true });

      
      if (error) {
                throw error;
      }

      if (!data || data.length === 0) {
              } else {
              }

      const mappedPacks = (data || []).map((pack: any) => ({
        ...pack,
        active: pack.is_active ?? pack.active ?? true
      }));

            setPacks(mappedPacks);
    } catch (error) {
          } finally {
      setLoading(false);
    }
  };

  const fetchCompanyPacks = async (packId: string) => {
    try {
      const { data, error } = await supabase
        .from('company_network_packs')
        .select(`
          *,
          company:companies(name, email)
        `)
        .eq('pack_id', packId)
        .order('started_at', { ascending: false });

      if (error) throw error;
      setCompanyPacks(data || []);
    } catch (error) {
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      const packData = {
        name: formData.name,
        slug: formData.slug,
        description: formData.description,
        price_monthly: parseFloat(formData.price_monthly),
        price_yearly: calculateYearlyPrice(),
        features: formData.features.filter(f => f.trim() !== ''),
        display_order: parseInt(formData.display_order),
        is_active: formData.active,
      };

      let error;

      if (editingPack) {
        const result = await supabase
          .from('network_packs')
          .update(packData)
          .eq('id', editingPack.id);
        error = result.error;
      } else {
        const result = await supabase
          .from('network_packs')
          .insert([packData]);
        error = result.error;
      }

      if (error) throw error;

      alert(editingPack ? 'Pack mis à jour avec succès !' : 'Pack créé avec succès !');
      setShowForm(false);
      setEditingPack(null);
      resetForm();
      await fetchPacks();
    } catch (error: any) {
            alert(error.message || 'Erreur lors de l\'enregistrement');
    }
  };

  const handleEdit = (pack: NetworkPack) => {
    setEditingPack(pack);

    const monthly = parseFloat(pack.price_monthly as any) || 0;
    const yearly = parseFloat(pack.price_yearly as any) || 0;
    const yearlyBase = monthly * 12;
    const discount = yearlyBase > 0 ? Math.round(((yearlyBase - yearly) / yearlyBase) * 100) : 20;

    setFormData({
      name: pack.name || '',
      slug: pack.slug || '',
      description: pack.description || '',
      price_monthly: monthly.toString(),
      yearly_discount_percent: discount.toString(),
      features: pack.features && pack.features.length > 0 ? pack.features : [],
      display_order: (pack.display_order || 0).toString(),
      active: pack.active ?? true,
    });
    setShowForm(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Êtes-vous sûr de vouloir supprimer ce pack réseau ?')) return;

    try {
      const { error } = await supabase
        .from('network_packs')
        .delete()
        .eq('id', id);

      if (error) throw error;

      alert('Pack supprimé avec succès !');
      await fetchPacks();
    } catch (error: any) {
            alert(error.message || 'Erreur lors de la suppression');
    }
  };

  const togglePackStatus = async (pack: NetworkPack) => {
    const newStatus = !pack.active;

    setPacks(prevPacks =>
      prevPacks.map(p =>
        p.id === pack.id ? { ...p, active: newStatus } : p
      )
    );

    try {
      const { error } = await supabase
        .from('network_packs')
        .update({ is_active: newStatus })
        .eq('id', pack.id);

      if (error) {
        setPacks(prevPacks =>
          prevPacks.map(p =>
            p.id === pack.id ? { ...p, active: pack.active } : p
          )
        );
        throw error;
      }

      alert(`Pack ${newStatus ? 'activé' : 'désactivé'} avec succès`);
    } catch (error: any) {
            alert(`Erreur: ${error.message || 'Erreur lors de la mise à jour'}`);
    }
  };

  const resetForm = () => {
    setFormData({
      name: '',
      slug: '',
      description: '',
      price_monthly: '',
      yearly_discount_percent: '20',
      features: [],
      display_order: '0',
      active: true,
    });
  };

  const toggleFeature = (feature: string) => {
    if (formData.features.includes(feature)) {
      setFormData({
        ...formData,
        features: formData.features.filter(f => f !== feature)
      });
    } else {
      setFormData({
        ...formData,
        features: [...formData.features, feature]
      });
    }
  };

  const fetchCompanies = async () => {
    try {
      const { data, error } = await supabase
        .from('companies')
        .select('id, name, email, account_status')
        .eq('account_status', 'active')
        .order('name');

      if (error) throw error;
      setCompanies(data || []);
    } catch (error: any) {
      alert('Erreur lors du chargement des entreprises: ' + error.message);
    }
  };

  const handleOpenAssignModal = (packId: string) => {
    setAssignPackId(packId);
    setShowAssignModal(true);
    setSelectedCompanyId('');
    setAssignmentData({
      billing_cycle: 'monthly',
      duration_months: '1',
    });
    fetchCompanies();
  };

  const handleAssignPack = async () => {
    if (!selectedCompanyId || !assignPackId) {
      alert('Veuillez sélectionner une entreprise');
      return;
    }

    const pack = packs.find(p => p.id === assignPackId);
    const company = companies.find(c => c.id === selectedCompanyId);

    if (!pack || !company) return;

    const confirmMessage = `
ATTRIBUTION D'UN PACK RÉSEAU

Entreprise : ${company.name}
Pack : ${pack.name}
Cycle de facturation : ${assignmentData.billing_cycle === 'monthly' ? 'Mensuel' : 'Annuel'}
Durée : ${assignmentData.duration_months} mois
Prix : ${assignmentData.billing_cycle === 'monthly'
  ? (parseFloat(pack.price_monthly as any) * parseInt(assignmentData.duration_months)).toLocaleString()
  : (parseFloat(pack.price_yearly as any)).toLocaleString()} ${baseCurrency}

⚠️ ATTENTION : Cette action sera enregistrée dans le journal d'audit et ne pourra pas être annulée.

Voulez-vous vraiment attribuer ce pack à ${company.name} ?
    `.trim();

    if (!confirm(confirmMessage)) return;

    setAssigning(true);
    try {
      const durationMonths = parseInt(assignmentData.duration_months);
      const expiresAt = new Date();
      expiresAt.setMonth(expiresAt.getMonth() + durationMonths);

      const amount = assignmentData.billing_cycle === 'monthly'
        ? parseFloat(pack.price_monthly as any) * durationMonths
        : parseFloat(pack.price_yearly as any);

      const { error } = await supabase
        .from('company_network_packs')
        .insert({
          company_id: selectedCompanyId,
          pack_id: assignPackId,
          status: 'active',
          billing_cycle: assignmentData.billing_cycle,
          amount: amount,
          currency: baseCurrency,
          started_at: new Date().toISOString(),
          expires_at: expiresAt.toISOString(),
        });

      if (error) {
        if (error.message.includes('a déjà un pack actif')) {
          alert(`❌ ERREUR : ${error.message}\n\nVeuillez d'abord annuler le pack actif de cette entreprise avant d'en attribuer un nouveau.`);
        } else if (error.message.includes('inexistante ou inactive')) {
          alert(`❌ ERREUR : ${error.message}`);
        } else {
          throw error;
        }
        return;
      }

      alert(`✅ SUCCÈS\n\nLe pack "${pack.name}" a été attribué à ${company.name}.\n\nCette attribution a été enregistrée dans le journal d'audit.`);
      setShowAssignModal(false);
      setSelectedCompanyId('');
      setAssignPackId(null);

      if (selectedPackId === assignPackId) {
        fetchCompanyPacks(assignPackId);
      }
    } catch (error: any) {
      alert('Erreur lors de l\'attribution du pack: ' + error.message);
    } finally {
      setAssigning(false);
    }
  };

  const fetchAuditLogs = async () => {
    setLoadingLogs(true);
    try {
      const { data, error } = await supabase
        .from('network_pack_audit_log')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(100);

      if (error) throw error;
      setAuditLogs(data || []);
    } catch (error: any) {
      alert('Erreur lors du chargement des logs: ' + error.message);
    } finally {
      setLoadingLogs(false);
    }
  };

  const getActionBadge = (action: string) => {
    const styles = {
      assigned: { bg: 'bg-green-100', text: 'text-green-800', label: 'Attribué' },
      cancelled: { bg: 'bg-red-100', text: 'text-red-800', label: 'Annulé' },
      updated: { bg: 'bg-blue-100', text: 'text-blue-800', label: 'Modifié' },
      deleted: { bg: 'bg-gray-100', text: 'text-gray-800', label: 'Supprimé' },
      renewed: { bg: 'bg-purple-100', text: 'text-purple-800', label: 'Renouvelé' },
    };
    const style = styles[action as keyof typeof styles] || styles.updated;
    return { ...style };
  };

  const getStatusBadge = (status: string) => {
    const styles = {
      active: 'bg-green-100 text-green-800',
      expired: 'bg-red-100 text-red-800',
      cancelled: 'bg-gray-100 text-gray-800',
    };
    return styles[status as keyof typeof styles] || 'bg-gray-100 text-gray-800';
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-64 space-y-4">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        <div className="text-gray-500">Chargement des packs réseau...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="bg-gradient-to-r from-blue-600 to-cyan-600 rounded-xl p-8 text-white">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold mb-2">Packs Réseau</h1>
            <p className="text-blue-100">Gestion des packs réseau Lengo 360</p>
            <p className="text-blue-200 text-sm mt-1">
              {packs.length} pack{packs.length > 1 ? 's' : ''} disponible{packs.length > 1 ? 's' : ''}
            </p>
          </div>
          <div className="flex gap-3">
            <button
              onClick={() => {
                setShowAuditLogs(true);
                fetchAuditLogs();
              }}
              className="px-6 py-3 bg-white/10 text-white border-2 border-white/30 rounded-lg font-semibold hover:bg-white/20 flex items-center gap-2 shadow-lg"
            >
              <History size={20} />
              Journal d'audit
            </button>
            <button
              onClick={() => {
                setShowForm(true);
                setEditingPack(null);
                resetForm();
              }}
              className="px-6 py-3 bg-white text-blue-600 rounded-lg font-semibold hover:bg-blue-50 flex items-center gap-2 shadow-lg"
            >
              <Plus size={20} />
              Nouveau Pack
            </button>
          </div>
        </div>
      </div>

      {showForm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between">
              <h2 className="text-2xl font-bold text-gray-900">
                {editingPack ? 'Modifier le Pack' : 'Nouveau Pack Réseau'}
              </h2>
              <button
                onClick={() => {
                  setShowForm(false);
                  setEditingPack(null);
                  resetForm();
                }}
                className="p-2 hover:bg-gray-100 rounded-lg"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Nom du Pack *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    placeholder="Ex: Pack Batè"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Slug (identifiant unique) *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.slug}
                    onChange={(e) => setFormData({ ...formData, slug: e.target.value.toLowerCase().replace(/\s+/g, '-') })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    placeholder="Ex: bate"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Description *
                </label>
                <textarea
                  required
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  rows={3}
                  placeholder="Description détaillée du pack"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Prix Mensuel ({baseCurrency}) *
                  </label>
                  <input
                    type="number"
                    required
                    min="0"
                    step="1"
                    value={formData.price_monthly}
                    onChange={(e) => setFormData({ ...formData, price_monthly: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    placeholder="0"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Réduction Annuelle (%) *
                  </label>
                  <input
                    type="number"
                    required
                    min="0"
                    max="100"
                    step="1"
                    value={formData.yearly_discount_percent}
                    onChange={(e) => setFormData({ ...formData, yearly_discount_percent: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    placeholder="20"
                  />
                  {formData.price_monthly && (
                    <p className="text-sm text-gray-600 mt-2">
                      Prix annuel calculé : <span className="font-semibold text-blue-600">{calculateYearlyPrice().toLocaleString()} {baseCurrency}</span>
                    </p>
                  )}
                  <p className="text-xs text-gray-500 mt-1">
                    Les prix sont stockés en {baseCurrency} et convertis automatiquement selon la devise de chaque entreprise.
                  </p>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Ordre d'affichage
                </label>
                <input
                  type="number"
                  min="0"
                  value={formData.display_order}
                  onChange={(e) => setFormData({ ...formData, display_order: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  placeholder="0"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-3">
                  Fonctionnalités
                </label>
                <div className="max-h-64 overflow-y-auto border border-gray-300 rounded-lg p-4 space-y-2">
                  {AVAILABLE_FEATURES.map((feature) => (
                    <label
                      key={feature}
                      className="flex items-start gap-3 p-2 hover:bg-gray-50 rounded-lg cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={formData.features.includes(feature)}
                        onChange={() => toggleFeature(feature)}
                        className="w-4 h-4 text-blue-600 rounded focus:ring-2 focus:ring-blue-500 mt-0.5"
                      />
                      <span className="text-sm text-gray-700">{feature}</span>
                    </label>
                  ))}
                </div>
                <p className="text-xs text-gray-500 mt-2">
                  {formData.features.length} fonctionnalité{formData.features.length > 1 ? 's' : ''} sélectionnée{formData.features.length > 1 ? 's' : ''}
                </p>
              </div>

              <div className="flex items-center gap-3">
                <input
                  type="checkbox"
                  id="active"
                  checked={formData.active}
                  onChange={(e) => setFormData({ ...formData, active: e.target.checked })}
                  className="w-4 h-4 text-blue-600 rounded focus:ring-2 focus:ring-blue-500"
                />
                <label htmlFor="active" className="text-sm font-medium text-gray-700">
                  Pack actif (disponible à l'achat)
                </label>
              </div>

              <div className="flex gap-3 pt-4 border-t border-gray-200">
                <button
                  type="button"
                  onClick={() => {
                    setShowForm(false);
                    setEditingPack(null);
                    resetForm();
                  }}
                  className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center justify-center gap-2"
                >
                  <Save size={20} />
                  {editingPack ? 'Mettre à jour' : 'Créer le Pack'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {packs.map((pack) => (
          <div
            key={`${pack.id}-${pack.updated_at}-${pack.price_monthly}-${pack.price_yearly}`}
            className={`bg-white rounded-xl border-2 ${
              pack.active ? 'border-blue-200' : 'border-gray-200'
            } p-6 hover:shadow-lg transition-all`}
          >
            <div className="flex items-start justify-between mb-4">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-cyan-600 rounded-lg flex items-center justify-center">
                  <Network className="text-white" size={24} />
                </div>
                <div>
                  <h3 className="font-bold text-lg text-gray-900">{pack.name}</h3>
                  <span className="text-xs text-gray-500">{pack.slug}</span>
                </div>
              </div>
              <div className="flex gap-1">
                <button
                  onClick={() => togglePackStatus(pack)}
                  className={`p-2 rounded-lg transition-colors ${
                    pack.active
                      ? 'text-green-600 hover:bg-green-50'
                      : 'text-gray-400 hover:bg-gray-50'
                  }`}
                  title={pack.active ? 'Désactiver le pack' : 'Activer le pack'}
                >
                  <Power size={16} />
                </button>
                <button
                  onClick={() => handleEdit(pack)}
                  className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg"
                  title="Modifier le pack"
                >
                  <Edit2 size={16} />
                </button>
                <button
                  onClick={() => handleDelete(pack.id)}
                  className="p-2 text-red-600 hover:bg-red-50 rounded-lg"
                  title="Supprimer le pack"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            </div>

            <p className="text-sm text-gray-600 mb-4 line-clamp-2">{pack.description}</p>

            <div className="space-y-3 mb-4">
              <div className="flex items-center gap-2 text-sm">
                <DollarSign className="text-green-600" size={16} />
                <div className="flex flex-col">
                  <span className="font-semibold text-gray-900">{(parseFloat(pack.price_monthly as any) || 0).toLocaleString()} {baseCurrency}/mois</span>
                  <span className="text-xs text-gray-600">{(parseFloat(pack.price_yearly as any) || 0).toLocaleString()} {baseCurrency}/an</span>
                  <span className="text-xs text-gray-500 italic">Converti selon la devise</span>
                </div>
              </div>
              <div className="flex items-center gap-2 text-sm">
                <Calendar className="text-blue-600" size={16} />
                <span className="text-gray-600">Ordre: {pack.display_order || 0}</span>
              </div>
            </div>

            {pack.features && pack.features.length > 0 && (
              <div className="mb-4">
                <p className="text-xs font-semibold text-gray-700 mb-2">Fonctionnalités :</p>
                <ul className="space-y-1">
                  {pack.features.slice(0, 3).map((feature, idx) => (
                    <li key={idx} className="text-xs text-gray-600 flex items-start gap-1">
                      <Check className="text-green-500 flex-shrink-0 mt-0.5" size={12} />
                      <span className="line-clamp-1">{feature}</span>
                    </li>
                  ))}
                  {pack.features.length > 3 && (
                    <li className="text-xs text-gray-400">+{pack.features.length - 3} autres...</li>
                  )}
                </ul>
              </div>
            )}

            <div className="space-y-2 pt-4 border-t border-gray-200">
              <div className="flex items-center justify-between gap-2">
                <button
                  onClick={() => togglePackStatus(pack)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                    pack.active
                      ? 'bg-green-100 text-green-700 hover:bg-green-200'
                      : 'bg-red-100 text-red-700 hover:bg-red-200'
                  }`}
                  title={pack.active ? 'Cliquez pour désactiver' : 'Cliquez pour activer'}
                >
                  <Power size={14} />
                  {pack.active ? 'Actif' : 'Inactif'}
                </button>
                <button
                  onClick={() => setSelectedPackId(pack.id)}
                  className="px-3 py-1.5 text-xs font-medium text-blue-600 hover:bg-blue-50 rounded-lg flex items-center gap-1"
                >
                  <Users size={14} />
                  Abonnés
                </button>
              </div>
              <button
                onClick={() => handleOpenAssignModal(pack.id)}
                disabled={!pack.active}
                className="w-full px-3 py-2 text-xs font-medium bg-gradient-to-r from-blue-600 to-cyan-600 text-white hover:from-blue-700 hover:to-cyan-700 rounded-lg flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                title={pack.active ? "Attribuer ce pack à une entreprise" : "Le pack doit être actif pour l'attribuer"}
              >
                <Gift size={14} />
                Attribuer à une entreprise
              </button>
            </div>
          </div>
        ))}
      </div>

      {packs.length === 0 && (
        <div className="text-center py-12 bg-white rounded-xl border border-gray-200">
          <Network className="mx-auto text-gray-400 mb-4" size={48} />
          <p className="text-gray-500 mb-4">Aucun pack réseau créé</p>
          <button
            onClick={() => {
              setShowForm(true);
              setEditingPack(null);
              resetForm();
            }}
            className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            Créer le premier pack
          </button>
        </div>
      )}

      {selectedPackId && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between">
              <div>
                <h2 className="text-2xl font-bold text-gray-900">Entreprises Abonnées</h2>
                <p className="text-sm text-gray-600">
                  {packs.find(p => p.id === selectedPackId)?.name}
                </p>
              </div>
              <button
                onClick={() => setSelectedPackId(null)}
                className="p-2 hover:bg-gray-100 rounded-lg"
              >
                <X size={20} />
              </button>
            </div>

            <div className="p-6">
              {companyPacks.length > 0 ? (
                <div className="space-y-3">
                  {companyPacks.map((cp) => (
                    <div
                      key={cp.id}
                      className="flex items-center justify-between p-4 border border-gray-200 rounded-lg hover:bg-gray-50"
                    >
                      <div className="flex-1">
                        <p className="font-semibold text-gray-900">{cp.company.name}</p>
                        <p className="text-sm text-gray-600">{cp.company.email}</p>
                      </div>
                      <div className="text-right">
                        <span className={`inline-block px-3 py-1 rounded-full text-xs font-medium ${getStatusBadge(cp.status)}`}>
                          {cp.status === 'active' ? 'Actif' : cp.status === 'expired' ? 'Expiré' : 'Annulé'}
                        </span>
                        <p className="text-xs text-gray-500 mt-1">
                          Expire: {new Date(cp.expires_at).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8">
                  <Users className="mx-auto text-gray-400 mb-3" size={48} />
                  <p className="text-gray-500">Aucune entreprise abonnée à ce pack</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {showAssignModal && assignPackId && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-gradient-to-r from-blue-600 to-cyan-600 text-white px-6 py-4 flex items-center justify-between rounded-t-xl">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-white/20 rounded-lg flex items-center justify-center">
                  <Gift size={24} />
                </div>
                <div>
                  <h2 className="text-2xl font-bold">Attribuer un Pack Réseau</h2>
                  <p className="text-blue-100 text-sm">
                    {packs.find(p => p.id === assignPackId)?.name}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowAssignModal(false)}
                className="p-2 hover:bg-white/20 rounded-lg"
              >
                <X size={20} />
              </button>
            </div>

            <div className="p-6 space-y-6">
              <div className="bg-amber-50 border-l-4 border-amber-500 p-4 rounded-r-lg">
                <div className="flex items-start gap-3">
                  <AlertTriangle className="text-amber-600 flex-shrink-0 mt-0.5" size={20} />
                  <div>
                    <p className="font-semibold text-amber-900 mb-1">Attention</p>
                    <ul className="text-sm text-amber-800 space-y-1">
                      <li>• Une entreprise ne peut avoir qu'un seul pack actif à la fois</li>
                      <li>• Cette action sera enregistrée dans le journal d'audit</li>
                      <li>• La validation automatique empêche les doublons et les erreurs</li>
                    </ul>
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  <Building2 className="inline-block mr-2" size={16} />
                  Sélectionner l'entreprise *
                </label>
                <select
                  value={selectedCompanyId}
                  onChange={(e) => setSelectedCompanyId(e.target.value)}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  required
                >
                  <option value="">-- Choisir une entreprise --</option>
                  {companies.map((company) => (
                    <option key={company.id} value={company.id}>
                      {company.name} ({company.email})
                    </option>
                  ))}
                </select>
                {companies.length === 0 && (
                  <p className="text-sm text-gray-500 mt-2">Chargement des entreprises...</p>
                )}
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Cycle de facturation *
                  </label>
                  <select
                    value={assignmentData.billing_cycle}
                    onChange={(e) => setAssignmentData({ ...assignmentData, billing_cycle: e.target.value })}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  >
                    <option value="monthly">Mensuel</option>
                    <option value="yearly">Annuel</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Durée (mois) *
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="36"
                    value={assignmentData.duration_months}
                    onChange={(e) => setAssignmentData({ ...assignmentData, duration_months: e.target.value })}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    placeholder="1"
                  />
                </div>
              </div>

              {selectedCompanyId && assignPackId && (
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                  <h3 className="font-semibold text-blue-900 mb-3">Récapitulatif</h3>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-blue-700">Entreprise :</span>
                      <span className="font-semibold text-blue-900">
                        {companies.find(c => c.id === selectedCompanyId)?.name}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-blue-700">Pack :</span>
                      <span className="font-semibold text-blue-900">
                        {packs.find(p => p.id === assignPackId)?.name}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-blue-700">Cycle :</span>
                      <span className="font-semibold text-blue-900">
                        {assignmentData.billing_cycle === 'monthly' ? 'Mensuel' : 'Annuel'}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-blue-700">Durée :</span>
                      <span className="font-semibold text-blue-900">
                        {assignmentData.duration_months} mois
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-blue-700">Date d'expiration :</span>
                      <span className="font-semibold text-blue-900">
                        {new Date(new Date().setMonth(new Date().getMonth() + parseInt(assignmentData.duration_months))).toLocaleDateString('fr-FR')}
                      </span>
                    </div>
                    <div className="border-t border-blue-300 pt-2 mt-2 flex justify-between">
                      <span className="text-blue-700 font-semibold">Montant total :</span>
                      <span className="font-bold text-blue-900 text-lg">
                        {(() => {
                          const pack = packs.find(p => p.id === assignPackId);
                          if (!pack) return '0';
                          const amount = assignmentData.billing_cycle === 'monthly'
                            ? parseFloat(pack.price_monthly as any) * parseInt(assignmentData.duration_months)
                            : parseFloat(pack.price_yearly as any);
                          return amount.toLocaleString();
                        })()} {baseCurrency}
                      </span>
                    </div>
                  </div>
                </div>
              )}

              <div className="flex gap-3 pt-4 border-t border-gray-200">
                <button
                  type="button"
                  onClick={() => setShowAssignModal(false)}
                  disabled={assigning}
                  className="flex-1 px-4 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 font-semibold disabled:opacity-50"
                >
                  Annuler
                </button>
                <button
                  type="button"
                  onClick={handleAssignPack}
                  disabled={!selectedCompanyId || assigning}
                  className="flex-1 px-4 py-3 bg-gradient-to-r from-blue-600 to-cyan-600 text-white rounded-lg hover:from-blue-700 hover:to-cyan-700 flex items-center justify-center gap-2 font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {assigning ? (
                    <>
                      <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                      Attribution en cours...
                    </>
                  ) : (
                    <>
                      <Check size={20} />
                      Confirmer l'attribution
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {showAuditLogs && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-6xl w-full max-h-[90vh] overflow-hidden flex flex-col">
            <div className="sticky top-0 bg-gradient-to-r from-blue-600 to-cyan-600 text-white px-6 py-4 flex items-center justify-between rounded-t-xl">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-white/20 rounded-lg flex items-center justify-center">
                  <FileText size={24} />
                </div>
                <div>
                  <h2 className="text-2xl font-bold">Journal d'Audit des Packs Réseau</h2>
                  <p className="text-blue-100 text-sm">
                    Historique complet de toutes les opérations
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowAuditLogs(false)}
                className="p-2 hover:bg-white/20 rounded-lg"
              >
                <X size={20} />
              </button>
            </div>

            <div className="p-6 overflow-y-auto flex-1">
              {loadingLogs ? (
                <div className="flex flex-col items-center justify-center h-64 space-y-4">
                  <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
                  <div className="text-gray-500">Chargement des logs...</div>
                </div>
              ) : auditLogs.length > 0 ? (
                <div className="space-y-4">
                  {auditLogs.map((log) => {
                    const actionStyle = getActionBadge(log.action);
                    return (
                      <div
                        key={log.id}
                        className="border border-gray-200 rounded-lg p-4 hover:bg-gray-50 transition-colors"
                      >
                        <div className="flex items-start justify-between mb-3">
                          <div className="flex items-center gap-3">
                            <span className={`px-3 py-1 rounded-full text-xs font-semibold ${actionStyle.bg} ${actionStyle.text}`}>
                              {actionStyle.label}
                            </span>
                            <div>
                              <p className="font-semibold text-gray-900">{log.company_name}</p>
                              <p className="text-sm text-gray-600">{log.pack_name}</p>
                            </div>
                          </div>
                          <div className="text-right text-xs text-gray-500">
                            <p>{new Date(log.created_at).toLocaleDateString('fr-FR', {
                              day: '2-digit',
                              month: 'short',
                              year: 'numeric'
                            })}</p>
                            <p>{new Date(log.created_at).toLocaleTimeString('fr-FR', {
                              hour: '2-digit',
                              minute: '2-digit'
                            })}</p>
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-4 text-sm">
                          <div>
                            <p className="text-gray-600 mb-1">Effectué par :</p>
                            <p className="font-medium text-gray-900">{log.performed_by_email || 'Système'}</p>
                          </div>
                          {log.notes && (
                            <div>
                              <p className="text-gray-600 mb-1">Note :</p>
                              <p className="font-medium text-gray-900">{log.notes}</p>
                            </div>
                          )}
                        </div>

                        {(log.old_values || log.new_values) && (
                          <div className="mt-3 pt-3 border-t border-gray-200">
                            <p className="text-xs font-semibold text-gray-700 mb-2">Détails :</p>
                            <div className="grid grid-cols-2 gap-4">
                              {log.old_values && (
                                <div className="bg-red-50 rounded p-2">
                                  <p className="text-xs font-semibold text-red-700 mb-1">Avant :</p>
                                  <div className="text-xs text-gray-700 space-y-1">
                                    {log.old_values.status && (
                                      <p>Statut : <span className="font-medium">{log.old_values.status}</span></p>
                                    )}
                                    {log.old_values.expires_at && (
                                      <p>Expire : <span className="font-medium">
                                        {new Date(log.old_values.expires_at).toLocaleDateString('fr-FR')}
                                      </span></p>
                                    )}
                                  </div>
                                </div>
                              )}
                              {log.new_values && (
                                <div className="bg-green-50 rounded p-2">
                                  <p className="text-xs font-semibold text-green-700 mb-1">Après :</p>
                                  <div className="text-xs text-gray-700 space-y-1">
                                    {log.new_values.status && (
                                      <p>Statut : <span className="font-medium">{log.new_values.status}</span></p>
                                    )}
                                    {log.new_values.expires_at && (
                                      <p>Expire : <span className="font-medium">
                                        {new Date(log.new_values.expires_at).toLocaleDateString('fr-FR')}
                                      </span></p>
                                    )}
                                    {log.new_values.amount && (
                                      <p>Montant : <span className="font-medium">
                                        {parseFloat(log.new_values.amount).toLocaleString()} {log.new_values.currency || baseCurrency}
                                      </span></p>
                                    )}
                                  </div>
                                </div>
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="text-center py-12">
                  <FileText className="mx-auto text-gray-400 mb-4" size={48} />
                  <p className="text-gray-500 mb-2">Aucun log d'audit disponible</p>
                  <p className="text-sm text-gray-400">Les opérations sur les packs seront enregistrées ici</p>
                </div>
              )}
            </div>

            <div className="border-t border-gray-200 px-6 py-4 bg-gray-50 rounded-b-xl">
              <div className="flex items-center justify-between">
                <p className="text-sm text-gray-600">
                  <span className="font-semibold">{auditLogs.length}</span> entrée{auditLogs.length > 1 ? 's' : ''} dans le journal
                </p>
                <button
                  onClick={() => setShowAuditLogs(false)}
                  className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 font-medium"
                >
                  Fermer
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
