import { useState, useEffect } from 'react';
import { Search, Building2, Users, Calendar, Eye, Ban, CheckCircle, Filter, Trash2, ChevronLeft, ChevronRight, TrendingUp, Activity } from 'lucide-react';
import { usePersistedState } from '../../hooks/usePersistedState';

interface Company {
  id: string;
  name: string;
  email: string;
  phone: string;
  address: string;
  business_type: string;
  created_at: string;
  user_count?: number;
  subscription_status?: string;
  subscription_plan_name?: string;
  subscription_billing_cycle?: string;
}

export default function CompaniesManager() {
  const [companies, setCompanies] = useState<Company[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [selectedCompany, setSelectedCompany] = usePersistedState<Company | null>('platform_selected_company', null);
  const [showDetails, setShowDetails] = usePersistedState<boolean>('platform_show_company_details', false);
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  useEffect(() => {
    loadCompanies();
  }, []);

  const loadCompanies = async () => {
    try {
      const adminData = sessionStorage.getItem('portal_admin');
      if (!adminData) {
                alert('Session administrateur expirée. Veuillez vous reconnecter.');
        window.location.href = '/portal/login';
        return;
      }

      const admin = JSON.parse(adminData);
      
      const apiUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/portal-admin-companies`;

      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
        },
        body: JSON.stringify({
          admin_id: admin.id,
          action: 'list'
        }),
      });

      const data = await response.json();
      
      if (!response.ok || data.error) {
                alert(`Erreur lors du chargement des entreprises: ${data.error || 'Erreur inconnue'}`);
        return;
      }

      setCompanies(data.companies || []);
          } catch (error: any) {
            alert(`Erreur: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  const updateCompanyStatus = async (companyId: string, newStatus: string) => {
    try {
      const adminData = sessionStorage.getItem('portal_admin');
      if (!adminData) return;

      const admin = JSON.parse(adminData);
      const apiUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/portal-admin-companies`;

      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
        },
        body: JSON.stringify({
          admin_id: admin.id,
          action: 'update_status',
          company_id: companyId,
          new_status: newStatus
        }),
      });

      const data = await response.json();

      if (!response.ok || data.error) {
        alert('Erreur lors de la mise à jour du statut');
        return;
      }

      alert('Statut mis à jour avec succès');
      setShowDetails(false);
      loadCompanies();
    } catch (error) {
      alert('Erreur lors de la mise à jour du statut');
    }
  };

  const deleteCompany = async (companyId: string, companyName: string) => {
    if (!confirm(`Voulez-vous vraiment supprimer l'entreprise "${companyName}" ?\n\nATTENTION: Cette action supprimera également tous les utilisateurs, données et fichiers associés à cette entreprise. Cette action est IRRÉVERSIBLE.`)) {
      return;
    }

    try {
      const adminData = sessionStorage.getItem('portal_admin');
      if (!adminData) {
        alert('Session administrateur non trouvée');
        return;
      }

      const admin = JSON.parse(adminData);

      const apiUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/portal-admin-companies`;

      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
        },
        body: JSON.stringify({
          admin_id: admin.id,
          action: 'delete',
          company_id: companyId
        }),
      });

      const data = await response.json();

      if (!response.ok || data.error) {
        alert(`Erreur lors de la suppression de l'entreprise:\n${data.error || data.details || 'Erreur inconnue'}`);
        return;
      }

      alert('Entreprise supprimée avec succès');
      setShowDetails(false);
      loadCompanies();
    } catch (error: any) {
      alert(`Erreur lors de la suppression de l'entreprise:\n${error.message || 'Erreur inconnue'}`);
    }
  };

  const filteredCompanies = companies.filter(company => {
    const matchesSearch = company.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          company.email?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === 'all' || company.subscription_status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  // Pagination
  const totalPages = Math.ceil(filteredCompanies.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const paginatedCompanies = filteredCompanies.slice(startIndex, endIndex);

  // Reset to page 1 when search or filter changes
  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, statusFilter]);

  // Statistics
  const stats = {
    total: companies.length,
    active: companies.filter(c => c.subscription_status === 'active').length,
    trial: companies.filter(c => c.subscription_status === 'trial').length,
    suspended: companies.filter(c => c.subscription_status === 'suspended' || c.subscription_status === 'expired').length,
  };

  const getStatusBadge = (status: string) => {
    const badges = {
      'active': { label: 'Actif', class: 'bg-green-100 text-green-800' },
      'trial': { label: 'Essai', class: 'bg-blue-100 text-blue-800' },
      'suspended': { label: 'Suspendu', class: 'bg-orange-100 text-orange-800' },
      'cancelled': { label: 'Annulé', class: 'bg-red-100 text-red-800' },
      'expired': { label: 'Expiré', class: 'bg-red-100 text-red-800' },
      'none': { label: 'Aucun', class: 'bg-gray-100 text-gray-800' }
    };
    return badges[status as keyof typeof badges] || badges.none;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl p-6 text-white shadow-lg transform hover:scale-105 transition-transform duration-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-blue-100 text-sm font-medium mb-1">Total Entreprises</p>
              <p className="text-3xl font-bold">{stats.total}</p>
            </div>
            <div className="bg-white/20 p-3 rounded-lg">
              <Building2 size={24} />
            </div>
          </div>
        </div>

        <div className="bg-gradient-to-br from-green-500 to-green-600 rounded-xl p-6 text-white shadow-lg transform hover:scale-105 transition-transform duration-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-green-100 text-sm font-medium mb-1">Actives</p>
              <p className="text-3xl font-bold">{stats.active}</p>
            </div>
            <div className="bg-white/20 p-3 rounded-lg">
              <CheckCircle size={24} />
            </div>
          </div>
        </div>

        <div className="bg-gradient-to-br from-cyan-500 to-cyan-600 rounded-xl p-6 text-white shadow-lg transform hover:scale-105 transition-transform duration-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-cyan-100 text-sm font-medium mb-1">En Essai</p>
              <p className="text-3xl font-bold">{stats.trial}</p>
            </div>
            <div className="bg-white/20 p-3 rounded-lg">
              <TrendingUp size={24} />
            </div>
          </div>
        </div>

        <div className="bg-gradient-to-br from-orange-500 to-orange-600 rounded-xl p-6 text-white shadow-lg transform hover:scale-105 transition-transform duration-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-orange-100 text-sm font-medium mb-1">Suspendues</p>
              <p className="text-3xl font-bold">{stats.suspended}</p>
            </div>
            <div className="bg-white/20 p-3 rounded-lg">
              <Activity size={24} />
            </div>
          </div>
        </div>
      </div>

      {/* Search and Filters */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
        <div className="flex flex-col md:flex-row gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Rechercher par nom ou email..."
              className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent transition-all"
            />
          </div>
          <div className="flex items-center gap-2">
            <Filter className="text-gray-400" size={20} />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent bg-white min-w-[200px] transition-all"
            >
              <option value="all">Tous les statuts</option>
              <option value="active">Actifs</option>
              <option value="trial">En essai</option>
              <option value="suspended">Suspendus</option>
              <option value="cancelled">Annulés</option>
              <option value="expired">Expirés</option>
            </select>
          </div>
        </div>
      </div>

      {/* Companies Table */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gradient-to-r from-gray-50 to-gray-100 border-b border-gray-200">
              <tr>
                <th className="px-6 py-4 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">
                  Entreprise
                </th>
                <th className="px-6 py-4 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">
                  Type d'activité
                </th>
                <th className="px-6 py-4 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">
                  Utilisateurs
                </th>
                <th className="px-6 py-4 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">
                  Abonnement
                </th>
                <th className="px-6 py-4 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">
                  Statut
                </th>
                <th className="px-6 py-4 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">
                  Inscription
                </th>
                <th className="px-6 py-4 text-right text-xs font-bold text-gray-700 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {paginatedCompanies.map((company) => {
                const statusBadge = getStatusBadge(company.subscription_status || 'none');
                return (
                  <tr key={company.id} className="hover:bg-blue-50/50 transition-colors duration-150">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-blue-600 rounded-lg flex items-center justify-center text-white font-bold">
                          {company.name.charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <p className="font-semibold text-gray-900">{company.name}</p>
                          <p className="text-sm text-gray-500">{company.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-700">
                        {company.business_type === 'both' ? 'Produits & Services' :
                         company.business_type === 'products' ? 'Produits' :
                         company.business_type === 'services' ? 'Services' : '-'}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        <div className="bg-blue-100 p-1.5 rounded">
                          <Users size={14} className="text-blue-600" />
                        </div>
                        <span className="text-sm font-semibold text-gray-900">{company.user_count || 0}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className="text-sm font-medium text-gray-700">
                        {company.subscription_plan_name || '-'}
                      </span>
                      {company.subscription_billing_cycle && (
                        <span className="block text-xs text-gray-500 mt-0.5">
                          {company.subscription_billing_cycle === 'monthly' ? 'Mensuel' : 'Annuel'}
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold ${statusBadge.class}`}>
                        {statusBadge.label}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2 text-sm text-gray-600">
                        <Calendar size={16} className="text-gray-400" />
                        {new Date(company.created_at).toLocaleDateString('fr-FR')}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <button
                        onClick={() => {
                          setSelectedCompany(company);
                          setShowDetails(true);
                        }}
                        className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 rounded-lg transition-all duration-200 shadow-sm hover:shadow-md"
                      >
                        <Eye size={16} />
                        Détails
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {filteredCompanies.length === 0 && (
          <div className="text-center py-16">
            <div className="inline-flex items-center justify-center w-16 h-16 bg-gray-100 rounded-full mb-4">
              <Building2 className="text-gray-400" size={32} />
            </div>
            <p className="text-gray-600 font-medium">Aucune entreprise trouvée</p>
            <p className="text-gray-500 text-sm mt-1">Essayez de modifier vos critères de recherche</p>
          </div>
        )}

        {/* Pagination */}
        {filteredCompanies.length > 0 && (
          <div className="bg-gray-50 px-6 py-4 border-t border-gray-200">
            <div className="flex items-center justify-between">
              <div className="text-sm text-gray-600">
                Affichage de <span className="font-semibold text-gray-900">{startIndex + 1}</span> à{' '}
                <span className="font-semibold text-gray-900">{Math.min(endIndex, filteredCompanies.length)}</span> sur{' '}
                <span className="font-semibold text-gray-900">{filteredCompanies.length}</span> entreprises
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                  disabled={currentPage === 1}
                  className={`inline-flex items-center gap-1 px-4 py-2 rounded-lg font-medium transition-all ${
                    currentPage === 1
                      ? 'bg-gray-200 text-gray-400 cursor-not-allowed'
                      : 'bg-white text-gray-700 hover:bg-gray-100 border border-gray-300 shadow-sm'
                  }`}
                >
                  <ChevronLeft size={16} />
                  Précédent
                </button>

                <div className="flex items-center gap-1">
                  {Array.from({ length: totalPages }, (_, i) => i + 1).map(page => (
                    <button
                      key={page}
                      onClick={() => setCurrentPage(page)}
                      className={`w-10 h-10 rounded-lg font-semibold transition-all ${
                        currentPage === page
                          ? 'bg-gradient-to-r from-blue-500 to-blue-600 text-white shadow-md'
                          : 'bg-white text-gray-700 hover:bg-gray-100 border border-gray-300'
                      }`}
                    >
                      {page}
                    </button>
                  ))}
                </div>

                <button
                  onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                  disabled={currentPage === totalPages}
                  className={`inline-flex items-center gap-1 px-4 py-2 rounded-lg font-medium transition-all ${
                    currentPage === totalPages
                      ? 'bg-gray-200 text-gray-400 cursor-not-allowed'
                      : 'bg-white text-gray-700 hover:bg-gray-100 border border-gray-300 shadow-sm'
                  }`}
                >
                  Suivant
                  <ChevronRight size={16} />
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {showDetails && selectedCompany && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-fade-in">
          <div className="bg-white rounded-2xl shadow-2xl max-w-3xl w-full max-h-[90vh] overflow-y-auto animate-scale-in">
            {/* Header with gradient */}
            <div className="sticky top-0 bg-gradient-to-r from-blue-500 to-blue-600 text-white px-8 py-6 flex items-center justify-between rounded-t-2xl">
              <div className="flex items-center gap-4">
                <div className="w-14 h-14 bg-white/20 rounded-xl flex items-center justify-center text-2xl font-bold">
                  {selectedCompany.name.charAt(0).toUpperCase()}
                </div>
                <div>
                  <h3 className="text-2xl font-bold">{selectedCompany.name}</h3>
                  <p className="text-blue-100 text-sm">{selectedCompany.email}</p>
                </div>
              </div>
              <button
                onClick={() => setShowDetails(false)}
                className="w-10 h-10 bg-white/20 hover:bg-white/30 rounded-lg flex items-center justify-center transition-colors text-2xl font-light"
              >
                ×
              </button>
            </div>

            <div className="p-8 space-y-6">
              {/* Informations générales */}
              <div className="bg-gradient-to-br from-gray-50 to-gray-100 rounded-xl p-6">
                <h4 className="text-sm font-bold text-gray-700 uppercase tracking-wider mb-4 flex items-center gap-2">
                  <Building2 size={18} className="text-blue-600" />
                  Informations générales
                </h4>
                <div className="grid grid-cols-2 gap-6">
                  <div className="space-y-1">
                    <p className="text-xs text-gray-500 uppercase tracking-wider font-medium">Nom</p>
                    <p className="font-semibold text-gray-900 text-lg">{selectedCompany.name}</p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-xs text-gray-500 uppercase tracking-wider font-medium">Email</p>
                    <p className="font-medium text-gray-900">{selectedCompany.email || '-'}</p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-xs text-gray-500 uppercase tracking-wider font-medium">Téléphone</p>
                    <p className="font-medium text-gray-900">{selectedCompany.phone || '-'}</p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-xs text-gray-500 uppercase tracking-wider font-medium">Type d'activité</p>
                    <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-blue-100 text-blue-700">
                      {selectedCompany.business_type === 'both' ? 'Produits & Services' :
                       selectedCompany.business_type === 'products' ? 'Produits' :
                       selectedCompany.business_type === 'services' ? 'Services' : '-'}
                    </span>
                  </div>
                  <div className="space-y-1">
                    <p className="text-xs text-gray-500 uppercase tracking-wider font-medium">Utilisateurs</p>
                    <div className="flex items-center gap-2">
                      <Users size={18} className="text-blue-600" />
                      <p className="font-bold text-gray-900 text-lg">{selectedCompany.user_count || 0}</p>
                    </div>
                  </div>
                  <div className="space-y-1">
                    <p className="text-xs text-gray-500 uppercase tracking-wider font-medium">Inscription</p>
                    <div className="flex items-center gap-2">
                      <Calendar size={18} className="text-blue-600" />
                      <p className="font-medium text-gray-900">
                        {new Date(selectedCompany.created_at).toLocaleDateString('fr-FR')}
                      </p>
                    </div>
                  </div>
                  <div className="col-span-2 space-y-1">
                    <p className="text-xs text-gray-500 uppercase tracking-wider font-medium">Adresse</p>
                    <p className="font-medium text-gray-900">{selectedCompany.address || '-'}</p>
                  </div>
                </div>
              </div>

              {/* Abonnement */}
              <div className="bg-gradient-to-br from-blue-50 to-cyan-50 rounded-xl p-6">
                <h4 className="text-sm font-bold text-gray-700 uppercase tracking-wider mb-4 flex items-center gap-2">
                  <TrendingUp size={18} className="text-blue-600" />
                  Abonnement
                </h4>
                <div className="grid grid-cols-3 gap-6">
                  <div className="space-y-1">
                    <p className="text-xs text-gray-500 uppercase tracking-wider font-medium">Plan</p>
                    <p className="font-bold text-gray-900 text-lg">
                      {selectedCompany.subscription_plan_name || 'Aucun'}
                    </p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-xs text-gray-500 uppercase tracking-wider font-medium">Cycle</p>
                    <p className="font-medium text-gray-900">
                      {selectedCompany.subscription_billing_cycle === 'monthly' ? 'Mensuel' :
                       selectedCompany.subscription_billing_cycle === 'yearly' ? 'Annuel' : '-'}
                    </p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-xs text-gray-500 uppercase tracking-wider font-medium">Statut</p>
                    <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-bold ${
                      selectedCompany.subscription_status === 'active' ? 'bg-green-100 text-green-700' :
                      selectedCompany.subscription_status === 'trial' ? 'bg-blue-100 text-blue-700' :
                      selectedCompany.subscription_status === 'suspended' ? 'bg-orange-100 text-orange-700' :
                      selectedCompany.subscription_status === 'cancelled' ? 'bg-red-100 text-red-700' :
                      selectedCompany.subscription_status === 'expired' ? 'bg-red-100 text-red-700' :
                      'bg-gray-100 text-gray-700'
                    }`}>
                      {selectedCompany.subscription_status === 'active' ? 'Actif' :
                       selectedCompany.subscription_status === 'trial' ? 'Essai' :
                       selectedCompany.subscription_status === 'suspended' ? 'Suspendu' :
                       selectedCompany.subscription_status === 'cancelled' ? 'Annulé' :
                       selectedCompany.subscription_status === 'expired' ? 'Expiré' : 'Aucun'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Actions */}
              <div className="space-y-3 pt-2">
                <div className="grid grid-cols-2 gap-3">
                  <button
                    onClick={() => updateCompanyStatus(selectedCompany.id, 'suspended')}
                    className="px-6 py-3 bg-gradient-to-r from-orange-500 to-orange-600 text-white rounded-xl hover:from-orange-600 hover:to-orange-700 transition-all duration-200 flex items-center justify-center gap-2 font-semibold shadow-lg hover:shadow-xl transform hover:scale-105"
                  >
                    <Ban size={20} />
                    Suspendre
                  </button>
                  <button
                    onClick={() => updateCompanyStatus(selectedCompany.id, 'active')}
                    className="px-6 py-3 bg-gradient-to-r from-green-500 to-green-600 text-white rounded-xl hover:from-green-600 hover:to-green-700 transition-all duration-200 flex items-center justify-center gap-2 font-semibold shadow-lg hover:shadow-xl transform hover:scale-105"
                  >
                    <CheckCircle size={20} />
                    Activer
                  </button>
                </div>
                <button
                  onClick={() => deleteCompany(selectedCompany.id, selectedCompany.name)}
                  className="w-full px-6 py-3 bg-gradient-to-r from-red-500 to-red-600 text-white rounded-xl hover:from-red-600 hover:to-red-700 transition-all duration-200 flex items-center justify-center gap-2 font-bold shadow-lg hover:shadow-xl transform hover:scale-105"
                >
                  <Trash2 size={20} />
                  Supprimer définitivement
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
