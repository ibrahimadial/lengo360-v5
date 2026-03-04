import { useState, useEffect } from 'react';
import { Plus, Search, Edit2, Trash2, Building2, User, Phone, Mail, MapPin, Eye, X, Users, TrendingUp, UserCheck, UserX, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, Filter, Download, Upload } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { getFieldLabel, shouldShowField } from '../../utils/countryLabels';
import ImportClientsModal from './ImportClientsModal';

interface Client {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  company_name: string | null;
  address: string | null;
  city: string | null;
  postal_code: string | null;
  country: string | null;
  website: string | null;
  notes: string | null;
  contact_person: string | null;
  type: 'individual' | 'company';
  status: 'prospect' | 'client' | 'inactive';
  created_at: string;
  rccm: string | null;
  nif_code: string | null;
  vat_number: string | null;
  legal_entity_type: string | null;
  currency: string | null;
  effectifs: number | null;
  logo_url: string | null;
  client_code: string | null;
  supplier_code: string | null;
  sales_rep: string | null;
  third_party_nature: string;
  account_status: string;
  sales_representative?: { name: string } | null;
}

interface ClientListProps {
  onAddClient: () => void;
  onEditClient: (client: Client) => void;
}

const ITEMS_PER_PAGE = 10;

export default function ClientList({ onAddClient, onEditClient }: ClientListProps) {
  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState<'all' | 'prospect' | 'client' | 'inactive'>('all');
  const [selectedClient, setSelectedClient] = useState<Client | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [showImportModal, setShowImportModal] = useState(false);
  const { user } = useAuth();

  useEffect(() => {
    fetchClients();
  }, []);

  const fetchClients = async () => {
    try {
      setLoading(true);
      const { data: profile } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user?.id)
        .maybeSingle();

      if (!profile?.company_id) return;

      const { data: customersData, error: customersError } = await supabase
        .from('customers')
        .select('*')
        .eq('company_id', profile.company_id)
        .neq('customer_category', 'walk_in')
        .order('created_at', { ascending: false });

      if (customersError) throw customersError;

      const { data: salesReps, error: salesRepsError } = await supabase
        .from('sales_representatives')
        .select('id, name')
        .eq('company_id', profile.company_id);

      if (salesRepsError) throw salesRepsError;

      const salesRepsMap = new Map(salesReps?.map(rep => [rep.id, rep]) || []);

      const enrichedClients = customersData?.map(customer => ({
        ...customer,
        sales_representative: customer.sales_rep ? salesRepsMap.get(customer.sales_rep) : null
      })) || [];

      setClients(enrichedClients);
    } catch (error) {
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Êtes-vous sûr de vouloir supprimer ce client ?')) return;

    try {
      const { error } = await supabase
        .from('customers')
        .delete()
        .eq('id', id);

      if (error) throw error;
      setClients(clients.filter(c => c.id !== id));
    } catch (error) {
      alert('Erreur lors de la suppression du client');
    }
  };

  const filteredClients = clients.filter(client => {
    const matchesSearch =
      client.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      client.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      client.company_name?.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesFilter = filterStatus === 'all' || client.status === filterStatus;

    return matchesSearch && matchesFilter;
  });

  const stats = {
    total: clients.length,
    active: clients.filter(c => c.status === 'client').length,
    prospects: clients.filter(c => c.status === 'prospect').length,
    inactive: clients.filter(c => c.status === 'inactive').length,
  };

  const totalPages = Math.ceil(filteredClients.length / ITEMS_PER_PAGE);
  const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
  const endIndex = startIndex + ITEMS_PER_PAGE;
  const paginatedClients = filteredClients.slice(startIndex, endIndex);

  const goToPage = (page: number) => {
    setCurrentPage(Math.max(1, Math.min(page, totalPages)));
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="text-center space-y-4">
          <div className="animate-spin rounded-full h-16 w-16 border-4 border-blue-200 border-t-blue-600 mx-auto"></div>
          <p className="text-gray-600 font-medium">Chargement des clients...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 p-6 space-y-6">
      <div className="bg-white rounded-2xl shadow-lg border border-gray-200 p-8">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Gestion des Clients</h1>
            <p className="text-gray-600 mt-2">Gérez vos clients et prospects en toute simplicité</p>
          </div>
          <button
            onClick={onAddClient}
            className="flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-xl hover:shadow-lg transition-all duration-200 font-semibold"
          >
            <Plus size={20} />
            Nouveau Client
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-xl p-6 border border-blue-200">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-blue-700 mb-1">Total Clients</p>
                <p className="text-3xl font-bold text-blue-900">{stats.total}</p>
              </div>
              <div className="w-14 h-14 bg-blue-600 rounded-xl flex items-center justify-center shadow-lg">
                <Users className="text-white" size={28} />
              </div>
            </div>
          </div>

          <div className="bg-gradient-to-br from-green-50 to-green-100 rounded-xl p-6 border border-green-200">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-green-700 mb-1">Clients Actifs</p>
                <p className="text-3xl font-bold text-green-900">{stats.active}</p>
              </div>
              <div className="w-14 h-14 bg-green-600 rounded-xl flex items-center justify-center shadow-lg">
                <UserCheck className="text-white" size={28} />
              </div>
            </div>
          </div>

          <div className="bg-gradient-to-br from-amber-50 to-amber-100 rounded-xl p-6 border border-amber-200">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-amber-700 mb-1">Prospects</p>
                <p className="text-3xl font-bold text-amber-900">{stats.prospects}</p>
              </div>
              <div className="w-14 h-14 bg-amber-600 rounded-xl flex items-center justify-center shadow-lg">
                <TrendingUp className="text-white" size={28} />
              </div>
            </div>
          </div>

          <div className="bg-gradient-to-br from-gray-50 to-gray-100 rounded-xl p-6 border border-gray-300">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-700 mb-1">Inactifs</p>
                <p className="text-3xl font-bold text-gray-900">{stats.inactive}</p>
              </div>
              <div className="w-14 h-14 bg-gray-600 rounded-xl flex items-center justify-center shadow-lg">
                <UserX className="text-white" size={28} />
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow-lg border border-gray-200 p-6">
        <div className="flex flex-col lg:flex-row gap-4 items-start lg:items-center justify-between mb-6">
          <div className="flex-1 w-full lg:max-w-md relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
            <input
              type="text"
              placeholder="Rechercher par nom, email ou société..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-12 pr-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
            />
          </div>

          <div className="flex gap-3 items-center">
            <div className="relative">
              <Filter className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value as any)}
                className="pl-10 pr-8 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent appearance-none bg-white font-medium text-gray-700 cursor-pointer"
              >
                <option value="all">Tous les statuts</option>
                <option value="client">Clients Actifs</option>
                <option value="prospect">Prospects</option>
                <option value="inactive">Inactifs</option>
              </select>
            </div>

            <button
              onClick={() => setShowImportModal(true)}
              className="flex items-center gap-2 px-4 py-3 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition-colors font-medium"
              title="Importer"
            >
              <Upload size={18} />
              Importer
            </button>

            <button
              className="flex items-center gap-2 px-4 py-3 border border-gray-300 text-gray-700 rounded-xl hover:bg-gray-50 transition-colors font-medium"
              title="Exporter"
            >
              <Download size={18} />
              Exporter
            </button>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="bg-gradient-to-r from-gray-50 to-gray-100 border-b border-gray-200">
                  <th className="text-left py-4 px-6 text-xs font-bold text-gray-700 uppercase tracking-wider">Client</th>
                  <th className="text-left py-4 px-6 text-xs font-bold text-gray-700 uppercase tracking-wider">Code</th>
                  <th className="text-left py-4 px-6 text-xs font-bold text-gray-700 uppercase tracking-wider">Type</th>
                  <th className="text-left py-4 px-6 text-xs font-bold text-gray-700 uppercase tracking-wider">Contact</th>
                  <th className="text-center py-4 px-6 text-xs font-bold text-gray-700 uppercase tracking-wider">Statut</th>
                  <th className="text-center py-4 px-6 text-xs font-bold text-gray-700 uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {paginatedClients.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-6 py-16 text-center">
                      <div className="flex flex-col items-center justify-center">
                        <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center mb-4">
                          <Users size={40} className="text-gray-400" />
                        </div>
                        <h3 className="text-lg font-semibold text-gray-900 mb-2">Aucun client trouvé</h3>
                        <p className="text-gray-600 mb-6">Commencez par ajouter votre premier client</p>
                        <button
                          onClick={onAddClient}
                          className="inline-flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-xl hover:shadow-lg transition-all font-semibold"
                        >
                          <Plus size={20} />
                          Ajouter un client
                        </button>
                      </div>
                    </td>
                  </tr>
                ) : (
                  paginatedClients.map((client) => (
                    <tr key={client.id} className="hover:bg-blue-50/50 transition-colors duration-150 group">
                      <td className="py-4 px-6">
                        <div className="flex items-center gap-3">
                          {client.logo_url ? (
                            <img
                              src={client.logo_url}
                              alt=""
                              className="w-10 h-10 rounded-lg object-cover border border-gray-200"
                            />
                          ) : (
                            <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-blue-600 rounded-lg flex items-center justify-center shadow-sm">
                              {client.type === 'company' ? (
                                <Building2 size={20} className="text-white" />
                              ) : (
                                <User size={20} className="text-white" />
                              )}
                            </div>
                          )}
                          <div>
                            <p className="text-sm font-semibold text-gray-900">
                              {client.company_name || client.name}
                            </p>
                            {client.type === 'company' && client.contact_person && (
                              <p className="text-xs text-gray-500">
                                <User size={12} className="inline mr-1" />
                                {client.contact_person}
                              </p>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="py-4 px-6">
                        <span className="inline-flex items-center px-3 py-1 bg-blue-50 text-blue-700 text-xs font-semibold rounded-lg">
                          {client.client_code || '-'}
                        </span>
                      </td>
                      <td className="py-4 px-6">
                        <span className="text-sm text-gray-700 font-medium">
                          {client.type === 'individual' ? 'Particulier' : 'Entreprise'}
                        </span>
                      </td>
                      <td className="py-4 px-6">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2 text-sm text-gray-700">
                            <Mail size={14} className="text-gray-400" />
                            {client.email}
                          </div>
                          {client.phone && (
                            <div className="flex items-center gap-2 text-sm text-gray-600">
                              <Phone size={14} className="text-gray-400" />
                              {client.phone}
                            </div>
                          )}
                        </div>
                      </td>
                      <td className="py-4 px-6 text-center">
                        <span
                          className={`inline-flex items-center px-3 py-1.5 text-xs font-semibold rounded-lg shadow-sm ${
                            client.status === 'client'
                              ? 'bg-gradient-to-r from-green-500 to-emerald-500 text-white'
                              : client.status === 'prospect'
                              ? 'bg-gradient-to-r from-amber-500 to-orange-500 text-white'
                              : 'bg-gray-200 text-gray-700'
                          }`}
                        >
                          {client.status === 'client' ? 'Actif' : client.status === 'prospect' ? 'Prospect' : 'Inactif'}
                        </span>
                      </td>
                      <td className="py-4 px-6">
                        <div className="flex items-center justify-center gap-2">
                          <button
                            onClick={() => setSelectedClient(client)}
                            className="p-2 text-blue-600 bg-blue-50 hover:bg-blue-100 rounded-lg transition-all duration-200 hover:shadow-md group/btn"
                            title="Voir les détails"
                          >
                            <Eye size={16} className="group-hover/btn:scale-110 transition-transform" />
                          </button>
                          <button
                            onClick={() => onEditClient(client)}
                            className="p-2 text-green-600 bg-green-50 hover:bg-green-100 rounded-lg transition-all duration-200 hover:shadow-md group/btn"
                            title="Modifier"
                          >
                            <Edit2 size={16} className="group-hover/btn:scale-110 transition-transform" />
                          </button>
                          <button
                            onClick={() => handleDelete(client.id)}
                            className="p-2 text-red-600 bg-red-50 hover:bg-red-100 rounded-lg transition-all duration-200 hover:shadow-md group/btn"
                            title="Supprimer"
                          >
                            <Trash2 size={16} className="group-hover/btn:scale-110 transition-transform" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {totalPages > 1 && (
            <div className="border-t border-gray-200 bg-gradient-to-r from-gray-50 to-gray-100 px-6 py-4">
              <div className="flex items-center justify-between">
                <div className="text-sm text-gray-600">
                  Affichage de <span className="font-semibold text-gray-900">{startIndex + 1}</span> à{' '}
                  <span className="font-semibold text-gray-900">{Math.min(endIndex, filteredClients.length)}</span> sur{' '}
                  <span className="font-semibold text-gray-900">{filteredClients.length}</span> clients
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => goToPage(1)}
                    disabled={currentPage === 1}
                    className="p-2 rounded-lg bg-white border border-gray-300 text-gray-700 hover:bg-blue-50 hover:border-blue-300 hover:text-blue-600 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-white disabled:hover:border-gray-300 disabled:hover:text-gray-700 transition-all duration-200 shadow-sm hover:shadow-md"
                    title="Première page"
                  >
                    <ChevronsLeft size={18} />
                  </button>

                  <button
                    onClick={() => goToPage(currentPage - 1)}
                    disabled={currentPage === 1}
                    className="p-2 rounded-lg bg-white border border-gray-300 text-gray-700 hover:bg-blue-50 hover:border-blue-300 hover:text-blue-600 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-white disabled:hover:border-gray-300 disabled:hover:text-gray-700 transition-all duration-200 shadow-sm hover:shadow-md"
                    title="Page précédente"
                  >
                    <ChevronLeft size={18} />
                  </button>

                  <div className="flex items-center gap-2">
                    {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => {
                      if (
                        page === 1 ||
                        page === totalPages ||
                        (page >= currentPage - 1 && page <= currentPage + 1)
                      ) {
                        return (
                          <button
                            key={page}
                            onClick={() => goToPage(page)}
                            className={`min-w-[40px] px-3 py-2 rounded-lg text-sm font-semibold transition-all duration-200 shadow-sm ${
                              currentPage === page
                                ? 'bg-gradient-to-r from-blue-500 to-blue-600 text-white shadow-md'
                                : 'bg-white border border-gray-300 text-gray-700 hover:bg-blue-50 hover:border-blue-300 hover:text-blue-600 hover:shadow-md'
                            }`}
                          >
                            {page}
                          </button>
                        );
                      } else if (page === currentPage - 2 || page === currentPage + 2) {
                        return (
                          <span key={page} className="px-2 text-gray-500">
                            ...
                          </span>
                        );
                      }
                      return null;
                    })}
                  </div>

                  <button
                    onClick={() => goToPage(currentPage + 1)}
                    disabled={currentPage === totalPages}
                    className="p-2 rounded-lg bg-white border border-gray-300 text-gray-700 hover:bg-blue-50 hover:border-blue-300 hover:text-blue-600 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-white disabled:hover:border-gray-300 disabled:hover:text-gray-700 transition-all duration-200 shadow-sm hover:shadow-md"
                    title="Page suivante"
                  >
                    <ChevronRight size={18} />
                  </button>

                  <button
                    onClick={() => goToPage(totalPages)}
                    disabled={currentPage === totalPages}
                    className="p-2 rounded-lg bg-white border border-gray-300 text-gray-700 hover:bg-blue-50 hover:border-blue-300 hover:text-blue-600 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-white disabled:hover:border-gray-300 disabled:hover:text-gray-700 transition-all duration-200 shadow-sm hover:shadow-md"
                    title="Dernière page"
                  >
                    <ChevronsRight size={18} />
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {selectedClient && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-5xl w-full max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-gradient-to-r from-blue-600 to-blue-700 px-8 py-6 flex items-center justify-between rounded-t-2xl shadow-lg z-10">
              <div className="flex items-center gap-4">
                {selectedClient.logo_url ? (
                  <img
                    src={selectedClient.logo_url}
                    alt=""
                    className="w-16 h-16 rounded-xl object-cover border-2 border-white shadow-lg"
                  />
                ) : (
                  <div className="w-16 h-16 bg-white rounded-xl flex items-center justify-center shadow-lg">
                    {selectedClient.type === 'company' ? (
                      <Building2 size={32} className="text-blue-600" />
                    ) : (
                      <User size={32} className="text-blue-600" />
                    )}
                  </div>
                )}
                <div>
                  <h3 className="text-2xl font-bold text-white">Détails du Client</h3>
                  <p className="text-blue-100 text-sm">
                    {selectedClient.type === 'company' && selectedClient.company_name
                      ? selectedClient.company_name
                      : selectedClient.name}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setSelectedClient(null)}
                className="p-2 hover:bg-white/20 rounded-lg transition-colors text-white"
              >
                <X size={24} />
              </button>
            </div>

            <div className="p-8 space-y-6">
              <div className="flex gap-3">
                <span
                  className={`inline-flex items-center px-4 py-2 text-sm font-semibold rounded-lg shadow-sm ${
                    selectedClient.status === 'client'
                      ? 'bg-gradient-to-r from-green-500 to-emerald-500 text-white'
                      : selectedClient.status === 'prospect'
                      ? 'bg-gradient-to-r from-amber-500 to-orange-500 text-white'
                      : 'bg-gray-200 text-gray-700'
                  }`}
                >
                  {selectedClient.status === 'client'
                    ? 'Client Actif'
                    : selectedClient.status === 'prospect'
                    ? 'Prospect'
                    : 'Inactif'}
                </span>
                <span
                  className={`inline-flex items-center px-4 py-2 text-sm font-semibold rounded-lg shadow-sm ${
                    selectedClient.account_status === 'active'
                      ? 'bg-green-100 text-green-800'
                      : selectedClient.account_status === 'inactive'
                      ? 'bg-gray-200 text-gray-700'
                      : 'bg-orange-100 text-orange-800'
                  }`}
                >
                  Compte{' '}
                  {selectedClient.account_status === 'active'
                    ? 'Actif'
                    : selectedClient.account_status === 'inactive'
                    ? 'Inactif'
                    : 'Suspendu'}
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="bg-gradient-to-br from-gray-50 to-gray-100 rounded-xl p-6 border border-gray-200">
                  <h5 className="font-bold text-gray-900 mb-4 flex items-center gap-2">
                    <User size={20} className="text-blue-600" />
                    Informations générales
                  </h5>

                  <div className="space-y-3">
                    <div>
                      <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">
                        Code Client
                      </p>
                      <p className="text-sm font-semibold text-blue-600">
                        {selectedClient.client_code || '-'}
                      </p>
                    </div>

                    {selectedClient.supplier_code && (
                      <div>
                        <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">
                          Code Fournisseur
                        </p>
                        <p className="text-sm font-semibold text-gray-900">
                          {selectedClient.supplier_code}
                        </p>
                      </div>
                    )}

                    <div>
                      <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">
                        Type de tiers
                      </p>
                      <p className="text-sm text-gray-900">
                        {selectedClient.type === 'individual' ? 'Particulier' : 'Entreprise'}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">
                        Nature du tiers
                      </p>
                      <p className="text-sm text-gray-900">
                        {selectedClient.third_party_nature === 'client'
                          ? 'Client'
                          : selectedClient.third_party_nature === 'supplier'
                          ? 'Fournisseur'
                          : selectedClient.third_party_nature === 'both'
                          ? 'Client & Fournisseur'
                          : '-'}
                      </p>
                    </div>

                    {selectedClient.contact_person && (
                      <div>
                        <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">
                          Personne de contact
                        </p>
                        <p className="text-sm text-gray-900">{selectedClient.contact_person}</p>
                      </div>
                    )}

                    {selectedClient.sales_representative && (
                      <div>
                        <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">
                          Commercial assigné
                        </p>
                        <p className="text-sm text-gray-900">{selectedClient.sales_representative.name}</p>
                      </div>
                    )}
                  </div>
                </div>

                <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-xl p-6 border border-blue-200">
                  <h5 className="font-bold text-gray-900 mb-4 flex items-center gap-2">
                    <Phone size={20} className="text-blue-600" />
                    Coordonnées
                  </h5>

                  <div className="space-y-3">
                    <div className="flex items-start gap-3">
                      <Mail size={18} className="text-blue-600 mt-0.5 flex-shrink-0" />
                      <div>
                        <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">
                          Email
                        </p>
                        <p className="text-sm text-gray-900 break-all">{selectedClient.email}</p>
                      </div>
                    </div>

                    {selectedClient.phone && (
                      <div className="flex items-start gap-3">
                        <Phone size={18} className="text-blue-600 mt-0.5 flex-shrink-0" />
                        <div>
                          <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">
                            Téléphone
                          </p>
                          <p className="text-sm text-gray-900">{selectedClient.phone}</p>
                        </div>
                      </div>
                    )}

                    {selectedClient.address && (
                      <div className="flex items-start gap-3">
                        <MapPin size={18} className="text-blue-600 mt-0.5 flex-shrink-0" />
                        <div>
                          <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">
                            Adresse
                          </p>
                          <p className="text-sm text-gray-900">{selectedClient.address}</p>
                          {(selectedClient.city || selectedClient.postal_code) && (
                            <p className="text-sm text-gray-900">
                              {selectedClient.postal_code} {selectedClient.city}
                            </p>
                          )}
                          {selectedClient.country && (
                            <p className="text-sm text-gray-900">{selectedClient.country}</p>
                          )}
                        </div>
                      </div>
                    )}

                    {selectedClient.website && (
                      <div>
                        <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">
                          Site web
                        </p>
                        <a
                          href={selectedClient.website}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-sm text-blue-600 hover:underline"
                        >
                          {selectedClient.website}
                        </a>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {selectedClient.type === 'company' && (
                <div className="bg-gradient-to-br from-amber-50 to-amber-100 rounded-xl p-6 border border-amber-200">
                  <h5 className="font-bold text-gray-900 mb-4 flex items-center gap-2">
                    <Building2 size={20} className="text-amber-600" />
                    Informations légales
                  </h5>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {selectedClient.rccm && (
                      <div>
                        <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">
                          {getFieldLabel(selectedClient.country || 'Guinea', 'registration', true)}
                        </p>
                        <p className="text-sm text-gray-900">{selectedClient.rccm}</p>
                      </div>
                    )}

                    {selectedClient.nif_code && (
                      <div>
                        <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">
                          {getFieldLabel(
                            selectedClient.country || 'Guinea',
                            shouldShowField(selectedClient.country || 'Guinea', 'ice') ? 'ice' : 'tax',
                            true
                          )}
                        </p>
                        <p className="text-sm text-gray-900">{selectedClient.nif_code}</p>
                      </div>
                    )}

                    {shouldShowField(selectedClient.country || 'Guinea', 'vat') &&
                      selectedClient.vat_number && (
                        <div>
                          <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">
                            {getFieldLabel(selectedClient.country || 'Guinea', 'vat', true)}
                          </p>
                          <p className="text-sm text-gray-900">{selectedClient.vat_number}</p>
                        </div>
                      )}

                    {selectedClient.legal_entity_type && (
                      <div>
                        <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">
                          Type d'entité légale
                        </p>
                        <p className="text-sm text-gray-900">{selectedClient.legal_entity_type}</p>
                      </div>
                    )}

                    {selectedClient.effectifs !== null && (
                      <div>
                        <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">
                          Effectifs
                        </p>
                        <p className="text-sm text-gray-900">{selectedClient.effectifs} employés</p>
                      </div>
                    )}

                    {selectedClient.currency && (
                      <div>
                        <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">
                          Devise
                        </p>
                        <p className="text-sm text-gray-900">{selectedClient.currency}</p>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {selectedClient.notes && (
                <div className="bg-gradient-to-br from-gray-50 to-gray-100 rounded-xl p-6 border border-gray-200">
                  <h5 className="font-bold text-gray-900 mb-3">Notes</h5>
                  <p className="text-sm text-gray-700 whitespace-pre-wrap">{selectedClient.notes}</p>
                </div>
              )}

              <div className="flex gap-3 pt-4 border-t border-gray-200">
                <button
                  onClick={() => {
                    setSelectedClient(null);
                    onEditClient(selectedClient);
                  }}
                  className="flex-1 flex items-center justify-center gap-2 px-6 py-3 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-xl hover:shadow-lg transition-all duration-200 font-semibold"
                >
                  <Edit2 size={18} />
                  Modifier
                </button>
                <button
                  onClick={() => setSelectedClient(null)}
                  className="flex-1 px-6 py-3 border-2 border-gray-300 text-gray-700 rounded-xl hover:bg-gray-50 transition-colors font-semibold"
                >
                  Fermer
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {showImportModal && (
        <ImportClientsModal
          onClose={() => setShowImportModal(false)}
          onSuccess={() => {
            fetchClients();
            setShowImportModal(false);
          }}
        />
      )}
    </div>
  );
}
