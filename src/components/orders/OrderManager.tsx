import { useState, useEffect } from 'react';
import { Plus, Search, Filter } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import OrderForm from './OrderForm';
import OrderList from './OrderList';
import { useCompanyCurrency } from '../../hooks/useCompanyCurrency';

interface OrderManagerProps {
  orderType: 'internal' | 'supplier';
  statusFilter?: string;
}

export default function OrderManager({ orderType, statusFilter }: OrderManagerProps) {
  const { currency } = useCompanyCurrency();
  const { user } = useAuth();
  const [orders, setOrders] = useState<any[]>([]);
  const [filteredOrders, setFilteredOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState<any>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [currentStatusFilter, setCurrentStatusFilter] = useState(statusFilter || 'all');

  useEffect(() => {
    fetchOrders();
  }, [orderType]);

  useEffect(() => {
    setCurrentStatusFilter(statusFilter || 'all');
  }, [statusFilter]);

  useEffect(() => {
    filterOrders();
  }, [searchTerm, currentStatusFilter, orders]);

  const fetchOrders = async () => {
    try {
      setLoading(true);
      const { data: profileData } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user?.id)
        .maybeSingle();

      if (!profileData?.company_id) {
        setLoading(false);
        return;
      }

      const relationField = orderType === 'internal' ? 'customer:customer_id(id, name, company_name, type)' : 'supplier:supplier_id(id, name, company_name, type)';

      const { data, error } = await supabase
        .from('orders')
        .select(`*, ${relationField}`)
        .eq('company_id', profileData.company_id)
        .eq('order_type', orderType)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setOrders(data || []);
    } catch (error) {
    } finally {
      setLoading(false);
    }
  };

  const filterOrders = () => {
    let filtered = [...orders];

    if (currentStatusFilter !== 'all') {
      if (currentStatusFilter === 'processing_orders') {
        filtered = filtered.filter(o => ['confirmed', 'processing', 'shipped'].includes(o.status));
      } else if (currentStatusFilter === 'delivered_orders') {
        filtered = filtered.filter(o => o.status === 'delivered');
      } else if (currentStatusFilter === 'archived') {
        filtered = filtered.filter(o => o.status === 'archived' || o.status === 'cancelled');
      } else {
        filtered = filtered.filter(o => o.status === currentStatusFilter);
      }
    }

    if (searchTerm.trim()) {
      const term = searchTerm.toLowerCase();
      filtered = filtered.filter(order =>
        order.order_number?.toLowerCase().includes(term) ||
        order.title?.toLowerCase().includes(term) ||
        order.customer?.name?.toLowerCase().includes(term) ||
        order.customer?.company_name?.toLowerCase().includes(term) ||
        order.supplier?.name?.toLowerCase().includes(term) ||
        order.supplier?.company_name?.toLowerCase().includes(term)
      );
    }

    setFilteredOrders(filtered);
  };

  const handleEdit = (order: any) => {
    setSelectedOrder(order);
    setShowForm(true);
  };

  const handleDelete = async (id: string) => {
    try {
      const { error } = await supabase
        .from('orders')
        .delete()
        .eq('id', id);

      if (error) throw error;
      fetchOrders();
    } catch (error) {
    }
  };

  const handleStatusChange = async (orderId: string, newStatus: string) => {
    try {
      const { error } = await supabase
        .from('orders')
        .update({ status: newStatus })
        .eq('id', orderId);

      if (error) {
        alert('Erreur lors de la mise à jour du statut: ' + error.message);
        return;
      }

      fetchOrders();
    } catch (error: any) {
      alert('Erreur lors de la mise à jour du statut');
    }
  };

  const handlePaymentStatusChange = async (orderId: string, newPaymentStatus: string) => {
    try {
      const { error } = await supabase
        .from('orders')
        .update({ payment_status: newPaymentStatus })
        .eq('id', orderId);

      if (error) {
        alert('Erreur lors de la mise à jour du statut de paiement: ' + error.message);
        return;
      }

      fetchOrders();
    } catch (error: any) {
      alert('Erreur lors de la mise à jour du statut de paiement');
    }
  };

  const handleCloseForm = () => {
    setShowForm(false);
    setSelectedOrder(null);
  };

  const handleSave = () => {
    fetchOrders();
    handleCloseForm();
  };

  const getPageTitle = () => {
    const typePrefix = orderType === 'internal' ? 'Commandes Clients' : 'Bons de Commande Fournisseurs';

    switch (currentStatusFilter) {
      case 'all':
        return typePrefix;
      case 'pending':
        return 'État de la commande';
      case 'processing_orders':
        return orderType === 'internal' ? 'Commandes traitées' : 'Commandes Reçues/Validées';
      case 'archived':
        return 'Commandes Archivées';
      default:
        return typePrefix;
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {!showForm ? (
        <>
          {/* Header avec gradient moderne */}
          <div className="relative">
            <div className="absolute inset-0 bg-gradient-to-r from-blue-50 via-white to-blue-50 rounded-2xl -z-10"></div>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-6 rounded-2xl border border-blue-100/50 shadow-sm">
              <div>
                <h1 className="text-3xl font-black bg-gradient-to-r from-gray-800 via-gray-700 to-gray-900 bg-clip-text text-transparent mb-1">
                  {getPageTitle()}
                </h1>
                <p className="text-sm text-gray-600 font-medium">
                  Gérez vos {orderType === 'internal' ? 'commandes clients' : 'bons de commande fournisseurs'} en toute simplicité
                </p>
              </div>
              <button
                onClick={() => setShowForm(true)}
                className="flex items-center gap-2 px-6 py-3 text-white rounded-xl transition-all duration-200 font-semibold shadow-lg hover:shadow-xl hover:-translate-y-0.5 transform"
                style={{
                  background: 'linear-gradient(to right, #2362B0, #1d4e8f)',
                  boxShadow: '0 10px 15px -3px rgba(35, 98, 176, 0.3), 0 4px 6px -4px rgba(35, 98, 176, 0.3)'
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.background = 'linear-gradient(to right, #1d4e8f, #1a4478)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.background = 'linear-gradient(to right, #2362B0, #1d4e8f)';
                }}
              >
                <Plus size={20} />
                {orderType === 'internal' ? 'Nouvelle Commande' : 'Nouveau Bon de Commande'}
              </button>
            </div>
          </div>

          {/* Barre de recherche et filtres modernes */}
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex-1">
              <div className="relative group">
                <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400 group-focus-within:text-blue-600 transition-colors" size={20} />
                <input
                  type="text"
                  placeholder="Rechercher par numéro, titre, client ou fournisseur..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-12 pr-4 py-3.5 bg-white border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all duration-200 text-sm placeholder:text-gray-400 shadow-sm hover:shadow-md"
                />
              </div>
            </div>

            <div className="sm:w-72">
              <div className="relative group">
                <Filter className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400 group-focus-within:text-blue-600 transition-colors pointer-events-none" size={20} />
                <select
                  value={currentStatusFilter}
                  onChange={(e) => setCurrentStatusFilter(e.target.value)}
                  className="w-full pl-12 pr-10 py-3.5 bg-white border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all duration-200 text-sm appearance-none cursor-pointer shadow-sm hover:shadow-md font-medium"
                  style={{
                    backgroundImage: `url("data:image/svg+xml,%3csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 20 20'%3e%3cpath stroke='%236b7280' stroke-linecap='round' stroke-linejoin='round' stroke-width='1.5' d='M6 8l4 4 4-4'/%3e%3c/svg%3e")`,
                    backgroundPosition: 'right 0.75rem center',
                    backgroundRepeat: 'no-repeat',
                    backgroundSize: '1.5em 1.5em',
                  }}
                >
                  <option value="all">📋 Toutes les commandes</option>
                  <option value="draft">✏️ Brouillons</option>
                  <option value="pending">⏳ En attente</option>
                  <option value="confirmed">✅ Confirmées</option>
                  <option value="processing_orders">⚙️ En traitement</option>
                  <option value="delivered_orders">📦 Livrées</option>
                  <option value="archived">📁 Archivées</option>
                </select>
              </div>
            </div>
          </div>

          {/* Statistiques modernes */}
          <div className="bg-gradient-to-br from-white via-blue-50/30 to-white rounded-2xl p-6 border border-blue-100 shadow-sm">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-gradient-to-br from-blue-600 to-blue-700 rounded-xl flex items-center justify-center shadow-lg shadow-blue-600/30">
                  <span className="text-white font-bold text-lg">{filteredOrders.length}</span>
                </div>
                <div>
                  <p className="text-sm font-semibold text-gray-900">
                    {filteredOrders.length === 0 ? 'Aucune commande' : filteredOrders.length === 1 ? '1 commande' : `${filteredOrders.length} commandes`}
                  </p>
                  <p className="text-xs text-gray-500">
                    {searchTerm ? `Résultats pour "${searchTerm}"` : currentStatusFilter === 'all' ? 'Total enregistré' : 'Filtrée(s)'}
                  </p>
                </div>
              </div>

              {filteredOrders.length > 0 && (
                <div className="flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-green-50 to-emerald-50 rounded-xl border border-green-200/50">
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                    <span className="text-xs font-semibold text-gray-700 uppercase tracking-wider">Montant Total</span>
                  </div>
                  <div className="h-6 w-px bg-green-300 mx-2"></div>
                  <span className="text-xl font-black bg-gradient-to-r from-green-700 to-emerald-700 bg-clip-text text-transparent">
                    {filteredOrders.reduce((sum, o) => sum + parseFloat(o.total_amount), 0).toLocaleString()} {currency}
                  </span>
                </div>
              )}
            </div>
          </div>

          <OrderList
            orders={filteredOrders}
            onEdit={handleEdit}
            onDelete={handleDelete}
            onStatusChange={handleStatusChange}
            onPaymentStatusChange={handlePaymentStatusChange}
          />
        </>
      ) : (
        <OrderForm
          order={selectedOrder}
          orderType={orderType}
          onClose={handleCloseForm}
          onSave={handleSave}
        />
      )}
    </div>
  );
}
