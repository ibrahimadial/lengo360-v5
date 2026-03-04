import { useState, useEffect } from 'react';
import { Eye, Plus, RefreshCw, Search, X, Package, Calendar, FileText, MapPin, ArrowRight, AlertCircle, ArrowDownCircle, ArrowUpCircle, ArrowRightCircle } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useCompanyCurrency } from '../../hooks/useCompanyCurrency';

interface Movement {
  id: string;
  product_id: string;
  warehouse_id: string;
  movement_type: string;
  quantity: number;
  reference_document: string | null;
  document_type: string | null;
  movement_date: string;
  from_warehouse_id: string | null;
  to_warehouse_id: string | null;
  notes: string | null;
  created_at: string;
  products?: { name: string; code?: string };
  warehouses?: { name: string };
  from_warehouse?: { name: string };
  to_warehouse?: { name: string };
  stock_after?: number;
}

interface ProductSummary {
  product_id: string;
  product_name: string;
  product_code?: string;
  total_in: number;
  total_out: number;
  total_transfer: number;
  current_stock: number;
  movements: Movement[];
}

interface Product {
  id: string;
  name: string;
}

interface Warehouse {
  id: string;
  name: string;
}

export default function StockMovements() {
  const { currency } = useCompanyCurrency();
  const [movements, setMovements] = useState<Movement[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState<string>('all');
  const [selectedProduct, setSelectedProduct] = useState<ProductSummary | null>(null);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 15;
  const [formData, setFormData] = useState({
    product_id: '',
    warehouse_id: '',
    movement_type: 'in',
    quantity: 0,
    reference_document: '',
    from_warehouse_id: '',
    to_warehouse_id: '',
    notes: ''
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        setLoading(false);
        return;
      }

      const { data: profile } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user.id)
        .maybeSingle();

      if (!profile?.company_id) {
        setLoading(false);
        return;
      }

      const [movementsRes, productsRes, warehousesRes, stockLevelsRes] = await Promise.all([
        supabase
          .from('stock_movements')
          .select('*, products!inner(name, code), warehouses!inner(name)')
          .eq('company_id', profile.company_id)
          .order('created_at', { ascending: false }),
        supabase
          .from('products')
          .select('id, name')
          .eq('company_id', profile.company_id)
          .eq('type', 'product')
          .eq('is_active', true)
          .order('name'),
        supabase
          .from('warehouses')
          .select('id, name')
          .eq('company_id', profile.company_id)
          .eq('status', 'active')
          .order('name'),
        supabase
          .from('stock_levels')
          .select('product_id, warehouse_id, quantity')
          .eq('company_id', profile.company_id)
      ]);

      if (movementsRes.data && stockLevelsRes.data) {
        const stockMap = new Map<string, number>();
        stockLevelsRes.data.forEach(level => {
          const key = `${level.product_id}-${level.warehouse_id}`;
          stockMap.set(key, level.quantity);
        });

        const movementsWithStock = movementsRes.data.map((movement, index) => {
          const key = `${movement.product_id}-${movement.warehouse_id}`;
          const currentStock = stockMap.get(key) || 0;

          let stockAfter = currentStock;
          for (let i = 0; i < index; i++) {
            const prevMovement = movementsRes.data[i];
            if (prevMovement.product_id === movement.product_id &&
                prevMovement.warehouse_id === movement.warehouse_id) {
              const change = prevMovement.movement_type === 'in' ? -prevMovement.quantity :
                           prevMovement.movement_type === 'out' ? prevMovement.quantity : 0;
              stockAfter += change;
            }
          }

          return {
            ...movement,
            stock_after: stockAfter
          };
        });

        setMovements(movementsWithStock);
      }
      if (productsRes.data) setProducts(productsRes.data);
      if (warehousesRes.data) setWarehouses(warehousesRes.data);
    } catch (error) {
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data: profile } = await supabase
        .from('profiles')
        .select('company_id, id')
        .eq('id', user.id)
        .maybeSingle();

      if (!profile?.company_id) return;

      const movementData = {
        company_id: profile.company_id,
        product_id: formData.product_id,
        warehouse_id: formData.warehouse_id,
        movement_type: formData.movement_type,
        quantity: formData.quantity,
        reference_document: formData.reference_document || null,
        from_warehouse_id: formData.from_warehouse_id || null,
        to_warehouse_id: formData.to_warehouse_id || null,
        notes: formData.notes || null,
        movement_date: new Date().toISOString(),
        created_by: profile.id
      };

      await supabase.from('stock_movements').insert([movementData]);

      await fetchData();
      setShowForm(false);
      setFormData({
        product_id: '',
        warehouse_id: '',
        movement_type: 'in',
        quantity: 0,
        reference_document: '',
        from_warehouse_id: '',
        to_warehouse_id: '',
        notes: ''
      });
    } catch (error) {
    }
  };

  // Grouper les mouvements par produit
  const getProductSummaries = (): ProductSummary[] => {
    const summaryMap = new Map<string, ProductSummary>();

    movements.forEach(movement => {
      const key = movement.product_id;

      if (!summaryMap.has(key)) {
        summaryMap.set(key, {
          product_id: movement.product_id,
          product_name: movement.products?.name || 'Produit inconnu',
          product_code: movement.products?.code,
          total_in: 0,
          total_out: 0,
          total_transfer: 0,
          current_stock: 0,
          movements: []
        });
      }

      const summary = summaryMap.get(key)!;
      summary.movements.push(movement);

      if (movement.movement_type === 'in') {
        summary.total_in += movement.quantity;
      } else if (movement.movement_type === 'out') {
        summary.total_out += movement.quantity;
      } else if (movement.movement_type === 'transfer') {
        summary.total_transfer += movement.quantity;
      }

      // Utiliser le stock_after du mouvement le plus récent
      if (summary.movements.length === 1 && movement.stock_after !== undefined) {
        summary.current_stock = movement.stock_after;
      }
    });

    return Array.from(summaryMap.values());
  };

  const filteredSummaries = getProductSummaries().filter(summary => {
    const matchesSearch = summary.product_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         summary.product_code?.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesSearch;
  });

  const getMovementTypeIcon = (type: string) => {
    switch(type) {
      case 'in': return <ArrowDownCircle className="w-5 h-5 text-green-600" />;
      case 'out': return <ArrowUpCircle className="w-5 h-5 text-red-600" />;
      case 'transfer': return <ArrowRightCircle className="w-5 h-5 text-blue-600" />;
      default: return null;
    }
  };

  const getMovementTypeBadge = (type: string) => {
    switch(type) {
      case 'in':
        return <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-bold bg-gradient-to-br from-emerald-50 to-emerald-100 text-emerald-700 border border-emerald-200">
          <ArrowDownCircle className="w-4 h-4" strokeWidth={2.5} />
          Entrée
        </span>;
      case 'out':
        return <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-bold bg-gradient-to-br from-rose-50 to-rose-100 text-rose-700 border border-rose-200">
          <ArrowUpCircle className="w-4 h-4" strokeWidth={2.5} />
          Sortie
        </span>;
      case 'transfer':
        return <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-bold bg-gradient-to-br from-blue-50 to-blue-100 text-blue-700 border border-blue-200">
          <ArrowRightCircle className="w-4 h-4" strokeWidth={2.5} />
          Transfert
        </span>;
      default:
        return null;
    }
  };

  const generateShortReference = (uuid: string) => {
    const alphanumeric = uuid.replace(/-/g, '').toUpperCase();
    return alphanumeric.substring(0, 5);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-3xl font-bold text-gray-900 tracking-tight">Mouvements de Stock</h2>
          <p className="text-gray-500 mt-2">Suivi détaillé des entrées, sorties et transferts de stock</p>
        </div>
        <div className="flex gap-3">
          <button
            onClick={fetchData}
            disabled={loading}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-white border border-gray-200 rounded-lg hover:bg-gray-50 hover:border-gray-300 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed shadow-sm hover:shadow"
          >
            <RefreshCw className={`w-5 h-5 text-gray-600 ${loading ? 'animate-spin' : ''}`} />
            <span className="text-sm font-medium text-gray-700">
              {loading ? 'Actualisation...' : 'Actualiser'}
            </span>
          </button>
          <button
            onClick={() => setShowForm(true)}
            disabled={loading}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-white rounded-lg transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed shadow-lg hover:shadow-xl"
            style={{ backgroundColor: '#2362B0' }}
            onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#1a4d8a'}
            onMouseLeave={(e) => e.currentTarget.style.backgroundColor = '#2362B0'}
          >
            <Plus className="w-5 h-5" />
            <span className="text-sm font-medium">Nouveau mouvement</span>
          </button>
        </div>
      </div>

      {/* Table Card */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden hover:shadow-lg transition-shadow duration-300">
        <div className="p-6 border-b border-gray-100">
          <div className="relative">
            <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
            <input
              type="text"
              placeholder="Rechercher un produit par nom ou code..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-12 pr-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-gray-50 focus:bg-white transition-colors"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gradient-to-r from-gray-50 to-gray-100 border-b border-gray-200">
              <tr>
                <th className="py-4 px-6 text-left text-xs font-bold text-gray-600 uppercase tracking-wider">N°</th>
                <th className="py-4 px-6 text-left text-xs font-bold text-gray-600 uppercase tracking-wider">Produit</th>
                <th className="py-4 px-6 text-center text-xs font-bold text-gray-600 uppercase tracking-wider">Total Entrées</th>
                <th className="py-4 px-6 text-center text-xs font-bold text-gray-600 uppercase tracking-wider">Total Sorties</th>
                <th className="py-4 px-6 text-center text-xs font-bold text-gray-600 uppercase tracking-wider">Transferts</th>
                <th className="py-4 px-6 text-center text-xs font-bold text-gray-600 uppercase tracking-wider">Stock Actuel</th>
                <th className="py-4 px-6 text-center text-xs font-bold text-gray-600 uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filteredSummaries.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-16 text-center">
                    <div className="flex flex-col items-center gap-4">
                      <div className="w-20 h-20 bg-gradient-to-br from-gray-100 to-gray-200 rounded-2xl flex items-center justify-center">
                        <Package className="w-10 h-10 text-gray-400" />
                      </div>
                      <div>
                        <p className="text-lg font-semibold text-gray-900 mb-1">Aucun mouvement trouvé</p>
                        <p className="text-sm text-gray-500">Essayez de modifier vos critères de recherche</p>
                      </div>
                    </div>
                  </td>
                </tr>
              ) : (
                filteredSummaries.map((summary, index) => (
                  <tr key={summary.product_id} className="group hover:bg-gradient-to-r hover:from-blue-50/50 hover:to-transparent transition-all duration-200">
                    <td className="py-4 px-6">
                      <div className="w-8 h-8 bg-gradient-to-br from-gray-100 to-gray-200 rounded-lg flex items-center justify-center">
                        <span className="text-sm font-bold text-gray-700">{index + 1}</span>
                      </div>
                    </td>
                    <td className="py-4 px-6">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-gradient-to-br from-blue-100 to-blue-200 rounded-lg flex items-center justify-center">
                          <Package className="w-5 h-5 text-blue-600" />
                        </div>
                        <div>
                          <span className="text-sm font-bold text-gray-900 block">{summary.product_name}</span>
                          {summary.product_code && (
                            <span className="text-xs text-gray-500 font-medium">{summary.product_code}</span>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="py-4 px-6 text-center">
                      <div className="inline-flex items-center gap-2 px-3 py-2 bg-gradient-to-br from-emerald-50 to-emerald-100 rounded-xl border border-emerald-200">
                        <ArrowDownCircle className="w-4 h-4 text-emerald-600" strokeWidth={2.5} />
                        <span className="text-sm font-extrabold text-emerald-700">{summary.total_in}</span>
                      </div>
                    </td>
                    <td className="py-4 px-6 text-center">
                      <div className="inline-flex items-center gap-2 px-3 py-2 bg-gradient-to-br from-rose-50 to-rose-100 rounded-xl border border-rose-200">
                        <ArrowUpCircle className="w-4 h-4 text-rose-600" strokeWidth={2.5} />
                        <span className="text-sm font-extrabold text-rose-700">{summary.total_out}</span>
                      </div>
                    </td>
                    <td className="py-4 px-6 text-center">
                      <div className="inline-flex items-center gap-2 px-3 py-2 bg-gradient-to-br from-blue-50 to-blue-100 rounded-xl border border-blue-200">
                        <ArrowRightCircle className="w-4 h-4 text-blue-600" strokeWidth={2.5} />
                        <span className="text-sm font-extrabold text-blue-700">{summary.total_transfer}</span>
                      </div>
                    </td>
                    <td className="py-4 px-6 text-center">
                      <div className="inline-flex items-center gap-2 px-4 py-2 bg-gradient-to-br from-gray-100 to-gray-200 rounded-xl border border-gray-300">
                        <Package className="w-4 h-4 text-gray-600" />
                        <span className="text-sm font-extrabold text-gray-900">{summary.current_stock}</span>
                      </div>
                    </td>
                    <td className="py-4 px-6 text-center">
                      <button
                        onClick={() => {
                          setSelectedProduct(summary);
                          setCurrentPage(1);
                          setShowDetailsModal(true);
                        }}
                        className="inline-flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-xl hover:from-blue-700 hover:to-blue-800 transition-all duration-200 shadow-lg shadow-blue-500/30 hover:shadow-xl hover:shadow-blue-500/40 group-hover:scale-105"
                      >
                        <Eye className="w-4 h-4" strokeWidth={2.5} />
                        <span className="text-sm font-medium">Voir</span>
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Détails des mouvements */}
      {showDetailsModal && selectedProduct && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-3xl max-w-6xl w-full max-h-[90vh] overflow-hidden shadow-2xl animate-in fade-in duration-200">
            <div className="px-8 py-6 flex justify-between items-center border-b-4" style={{ backgroundColor: '#2362B0', borderBottomColor: '#1a4d8a' }}>
              <div className="flex items-center gap-4">
                <div className="w-14 h-14 bg-white/20 rounded-2xl flex items-center justify-center backdrop-blur-sm">
                  <Package className="w-8 h-8 text-white" strokeWidth={2.5} />
                </div>
                <div>
                  <h3 className="text-2xl font-extrabold text-white tracking-tight">{selectedProduct.product_name}</h3>
                  {selectedProduct.product_code && (
                    <p className="text-blue-100 text-sm font-medium mt-1">Code: {selectedProduct.product_code}</p>
                  )}
                </div>
              </div>
              <button
                onClick={() => setShowDetailsModal(false)}
                className="text-white hover:bg-white/20 p-3 rounded-xl transition-all duration-200 hover:scale-110"
              >
                <X className="w-6 h-6" strokeWidth={2.5} />
              </button>
            </div>

            <div className="p-8 overflow-y-auto max-h-[calc(90vh-110px)]">
              {/* Résumé KPI Cards */}
              <div className="grid grid-cols-4 gap-6 mb-8">
                <div className="group relative bg-gradient-to-br from-emerald-50 to-white rounded-2xl border border-emerald-100 p-6 hover:shadow-xl hover:shadow-emerald-100/50 transition-all duration-300 hover:scale-105">
                  <div className="absolute top-4 right-4 w-12 h-12 bg-emerald-500/10 rounded-xl flex items-center justify-center group-hover:bg-emerald-500/20 transition-colors">
                    <ArrowDownCircle className="w-6 h-6 text-emerald-600" strokeWidth={2.5} />
                  </div>
                  <div className="space-y-2">
                    <span className="text-xs font-bold text-emerald-600 uppercase tracking-wide">Total Entrées</span>
                    <p className="text-3xl font-extrabold text-gray-900">{selectedProduct.total_in}</p>
                  </div>
                </div>

                <div className="group relative bg-gradient-to-br from-rose-50 to-white rounded-2xl border border-rose-100 p-6 hover:shadow-xl hover:shadow-rose-100/50 transition-all duration-300 hover:scale-105">
                  <div className="absolute top-4 right-4 w-12 h-12 bg-rose-500/10 rounded-xl flex items-center justify-center group-hover:bg-rose-500/20 transition-colors">
                    <ArrowUpCircle className="w-6 h-6 text-rose-600" strokeWidth={2.5} />
                  </div>
                  <div className="space-y-2">
                    <span className="text-xs font-bold text-rose-600 uppercase tracking-wide">Total Sorties</span>
                    <p className="text-3xl font-extrabold text-gray-900">{selectedProduct.total_out}</p>
                  </div>
                </div>

                <div className="group relative bg-gradient-to-br from-blue-50 to-white rounded-2xl border border-blue-100 p-6 hover:shadow-xl hover:shadow-blue-100/50 transition-all duration-300 hover:scale-105">
                  <div className="absolute top-4 right-4 w-12 h-12 bg-blue-500/10 rounded-xl flex items-center justify-center group-hover:bg-blue-500/20 transition-colors">
                    <ArrowRightCircle className="w-6 h-6 text-blue-600" strokeWidth={2.5} />
                  </div>
                  <div className="space-y-2">
                    <span className="text-xs font-bold text-blue-600 uppercase tracking-wide">Transferts</span>
                    <p className="text-3xl font-extrabold text-gray-900">{selectedProduct.total_transfer}</p>
                  </div>
                </div>

                <div className="group relative bg-gradient-to-br from-gray-50 to-white rounded-2xl border border-gray-200 p-6 hover:shadow-xl hover:shadow-gray-100/50 transition-all duration-300 hover:scale-105">
                  <div className="absolute top-4 right-4 w-12 h-12 bg-gray-500/10 rounded-xl flex items-center justify-center group-hover:bg-gray-500/20 transition-colors">
                    <Package className="w-6 h-6 text-gray-600" strokeWidth={2.5} />
                  </div>
                  <div className="space-y-2">
                    <span className="text-xs font-bold text-gray-600 uppercase tracking-wide">Stock Actuel</span>
                    <p className="text-3xl font-extrabold text-gray-900">{selectedProduct.current_stock}</p>
                  </div>
                </div>
              </div>

              {/* Liste des mouvements */}
              <div>
                <div className="flex items-center gap-3 mb-6">
                  <div className="w-10 h-10 bg-gradient-to-br from-gray-100 to-gray-200 rounded-xl flex items-center justify-center">
                    <FileText className="w-5 h-5 text-gray-600" strokeWidth={2.5} />
                  </div>
                  <div>
                    <h4 className="text-xl font-bold text-gray-900">Historique des mouvements</h4>
                    <p className="text-sm text-gray-500">{selectedProduct.movements.length} transaction{selectedProduct.movements.length > 1 ? 's' : ''} enregistrée{selectedProduct.movements.length > 1 ? 's' : ''}</p>
                  </div>
                </div>

                <div className="border border-gray-100 rounded-2xl overflow-hidden shadow-sm">
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead className="bg-gradient-to-r from-gray-50 to-gray-100 border-b border-gray-200">
                        <tr>
                          <th className="py-4 px-6 text-left text-xs font-bold text-gray-600 uppercase tracking-wider">N°</th>
                          <th className="py-4 px-6 text-left text-xs font-bold text-gray-600 uppercase tracking-wider">Date</th>
                          <th className="py-4 px-6 text-left text-xs font-bold text-gray-600 uppercase tracking-wider">Type</th>
                          <th className="py-4 px-6 text-left text-xs font-bold text-gray-600 uppercase tracking-wider">Entrepôt</th>
                          <th className="py-4 px-6 text-center text-xs font-bold text-gray-600 uppercase tracking-wider">Quantité</th>
                          <th className="py-4 px-6 text-center text-xs font-bold text-gray-600 uppercase tracking-wider">Stock Après</th>
                          <th className="py-4 px-6 text-left text-xs font-bold text-gray-600 uppercase tracking-wider">Référence</th>
                          <th className="py-4 px-6 text-left text-xs font-bold text-gray-600 uppercase tracking-wider">Notes</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100">
                        {selectedProduct.movements
                          .slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage)
                          .map((movement, index) => (
                            <tr key={movement.id} className="group hover:bg-gradient-to-r hover:from-blue-50/30 hover:to-transparent transition-all duration-200">
                              <td className="py-4 px-6">
                                <div className="w-7 h-7 bg-gradient-to-br from-gray-100 to-gray-200 rounded-lg flex items-center justify-center">
                                  <span className="text-xs font-bold text-gray-700">
                                    {(currentPage - 1) * itemsPerPage + index + 1}
                                  </span>
                                </div>
                              </td>
                              <td className="py-4 px-6">
                                <div className="flex items-center gap-2">
                                  <Calendar className="w-4 h-4 text-gray-400" />
                                  <span className="text-sm font-medium text-gray-700">
                                    {new Date(movement.movement_date).toLocaleDateString('fr-FR', {
                                      day: '2-digit',
                                      month: 'short',
                                      year: 'numeric'
                                    })}
                                  </span>
                                </div>
                              </td>
                              <td className="py-4 px-6">
                                {getMovementTypeBadge(movement.movement_type)}
                              </td>
                              <td className="py-4 px-6">
                                <div className="flex items-center gap-2">
                                  <MapPin className="w-4 h-4 text-gray-400" />
                                  <span className="text-sm font-medium text-gray-700">
                                    {movement.warehouses?.name || '-'}
                                  </span>
                                </div>
                              </td>
                              <td className="py-4 px-6 text-center">
                                <span className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-sm font-bold ${
                                  movement.movement_type === 'out'
                                    ? 'bg-gradient-to-br from-rose-50 to-rose-100 text-rose-700 border border-rose-200' :
                                  movement.movement_type === 'in'
                                    ? 'bg-gradient-to-br from-emerald-50 to-emerald-100 text-emerald-700 border border-emerald-200' :
                                    'bg-gradient-to-br from-blue-50 to-blue-100 text-blue-700 border border-blue-200'
                                }`}>
                                  {movement.movement_type === 'out' ? '-' : '+'}{movement.quantity}
                                </span>
                              </td>
                              <td className="py-4 px-6 text-center">
                                <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-bold bg-gradient-to-br from-gray-100 to-gray-200 text-gray-900 border border-gray-300">
                                  <Package className="w-3 h-3" />
                                  {movement.stock_after !== undefined ? movement.stock_after : '-'}
                                </span>
                              </td>
                              <td className="py-4 px-6">
                                <span className="inline-flex items-center px-3 py-1.5 rounded-lg bg-gradient-to-br from-gray-100 to-gray-200 text-xs font-mono font-bold text-gray-900 border border-gray-300">
                                  {movement.reference_document && !movement.reference_document.includes('-') && movement.reference_document.length < 15
                                    ? movement.reference_document
                                    : generateShortReference(movement.id)}
                                </span>
                              </td>
                              <td className="py-4 px-6">
                                <span className="text-sm text-gray-600 font-medium max-w-xs truncate block">
                                  {movement.notes || <span className="text-gray-400">-</span>}
                                </span>
                              </td>
                            </tr>
                          ))}
                      </tbody>
                    </table>
                  </div>

                  {/* Pagination */}
                  {selectedProduct.movements.length > itemsPerPage && (
                    <div className="bg-gray-50 px-4 py-3 border-t border-gray-200 flex items-center justify-between">
                      <div className="flex-1 flex justify-between sm:hidden">
                        <button
                          onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                          disabled={currentPage === 1}
                          className="relative inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          Précédent
                        </button>
                        <button
                          onClick={() => setCurrentPage(Math.min(Math.ceil(selectedProduct.movements.length / itemsPerPage), currentPage + 1))}
                          disabled={currentPage === Math.ceil(selectedProduct.movements.length / itemsPerPage)}
                          className="ml-3 relative inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          Suivant
                        </button>
                      </div>
                      <div className="hidden sm:flex-1 sm:flex sm:items-center sm:justify-between">
                        <div>
                          <p className="text-sm text-gray-700">
                            Affichage de{' '}
                            <span className="font-medium">{(currentPage - 1) * itemsPerPage + 1}</span>
                            {' '}à{' '}
                            <span className="font-medium">
                              {Math.min(currentPage * itemsPerPage, selectedProduct.movements.length)}
                            </span>
                            {' '}sur{' '}
                            <span className="font-medium">{selectedProduct.movements.length}</span>
                            {' '}résultats
                          </p>
                        </div>
                        <div>
                          <nav className="relative z-0 inline-flex rounded-md shadow-sm -space-x-px" aria-label="Pagination">
                            <button
                              onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                              disabled={currentPage === 1}
                              className="relative inline-flex items-center px-2 py-2 rounded-l-md border border-gray-300 bg-white text-sm font-medium text-gray-500 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                              <span className="sr-only">Précédent</span>
                              <svg className="h-5 w-5" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                                <path fillRule="evenodd" d="M12.707 5.293a1 1 0 010 1.414L9.414 10l3.293 3.293a1 1 0 01-1.414 1.414l-4-4a1 1 0 010-1.414l4-4a1 1 0 011.414 0z" clipRule="evenodd" />
                              </svg>
                            </button>

                            {Array.from({ length: Math.ceil(selectedProduct.movements.length / itemsPerPage) }, (_, i) => i + 1).map((page) => (
                              <button
                                key={page}
                                onClick={() => setCurrentPage(page)}
                                className={`relative inline-flex items-center px-4 py-2 border text-sm font-medium ${
                                  page === currentPage
                                    ? 'z-10 bg-blue-600 border-blue-600 text-white'
                                    : 'bg-white border-gray-300 text-gray-500 hover:bg-gray-50'
                                }`}
                              >
                                {page}
                              </button>
                            ))}

                            <button
                              onClick={() => setCurrentPage(Math.min(Math.ceil(selectedProduct.movements.length / itemsPerPage), currentPage + 1))}
                              disabled={currentPage === Math.ceil(selectedProduct.movements.length / itemsPerPage)}
                              className="relative inline-flex items-center px-2 py-2 rounded-r-md border border-gray-300 bg-white text-sm font-medium text-gray-500 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                              <span className="sr-only">Suivant</span>
                              <svg className="h-5 w-5" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                                <path fillRule="evenodd" d="M7.293 14.707a1 1 0 010-1.414L10.586 10 7.293 6.707a1 1 0 011.414-1.414l4 4a1 1 0 010 1.414l-4 4a1 1 0 01-1.414 0z" clipRule="evenodd" />
                              </svg>
                            </button>
                          </nav>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal Formulaire */}
      {showForm && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-3xl max-w-2xl w-full max-h-[90vh] overflow-hidden shadow-2xl animate-in fade-in duration-200">
            <div className="px-8 py-6 border-b-4" style={{ backgroundColor: '#2362B0', borderBottomColor: '#1a4d8a' }}>
              <div className="flex justify-between items-center">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-white/20 rounded-2xl flex items-center justify-center backdrop-blur-sm">
                    <Plus className="w-7 h-7 text-white" strokeWidth={2.5} />
                  </div>
                  <h3 className="text-2xl font-extrabold text-white tracking-tight">Nouveau mouvement</h3>
                </div>
                <button
                  onClick={() => setShowForm(false)}
                  className="text-white hover:bg-white/20 p-3 rounded-xl transition-all duration-200 hover:scale-110"
                >
                  <X className="w-6 h-6" strokeWidth={2.5} />
                </button>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="p-8 overflow-y-auto max-h-[calc(90vh-110px)]">
              <div className="space-y-6">
                <div>
                  <label className="block text-sm font-bold text-gray-900 mb-3">
                    Type de mouvement
                  </label>
                  <select
                    value={formData.movement_type}
                    onChange={(e) => setFormData({ ...formData, movement_type: e.target.value })}
                    className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-gray-50 focus:bg-white transition-all font-medium"
                    required
                  >
                    <option value="in">✅ Entrée</option>
                    <option value="out">🔻 Sortie</option>
                    <option value="transfer">↔️ Transfert</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-bold text-gray-900 mb-3">
                    Produit
                  </label>
                  <select
                    value={formData.product_id}
                    onChange={(e) => setFormData({ ...formData, product_id: e.target.value })}
                    className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-gray-50 focus:bg-white transition-all font-medium"
                    required
                  >
                    <option value="">Sélectionner un produit</option>
                    {products.map((product) => (
                      <option key={product.id} value={product.id}>
                        {product.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-bold text-gray-900 mb-3">
                    Entrepôt
                  </label>
                  <select
                    value={formData.warehouse_id}
                    onChange={(e) => setFormData({ ...formData, warehouse_id: e.target.value })}
                    className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-gray-50 focus:bg-white transition-all font-medium"
                    required
                  >
                    <option value="">Sélectionner un entrepôt</option>
                    {warehouses.map((warehouse) => (
                      <option key={warehouse.id} value={warehouse.id}>
                        {warehouse.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-bold text-gray-900 mb-3">
                    Quantité
                  </label>
                  <input
                    type="number"
                    value={formData.quantity || ''}
                    onChange={(e) => setFormData({ ...formData, quantity: parseInt(e.target.value) || 0 })}
                    className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-gray-50 focus:bg-white transition-all font-bold text-lg"
                    required
                    min="1"
                    placeholder="0"
                  />
                </div>

                <div>
                  <label className="block text-sm font-bold text-gray-900 mb-3">
                    Document de référence
                  </label>
                  <input
                    type="text"
                    value={formData.reference_document}
                    onChange={(e) => setFormData({ ...formData, reference_document: e.target.value })}
                    className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-gray-50 focus:bg-white transition-all font-medium"
                    placeholder="Ex: BON-2024-001"
                  />
                </div>

                <div>
                  <label className="block text-sm font-bold text-gray-900 mb-3">
                    Notes
                  </label>
                  <textarea
                    value={formData.notes}
                    onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                    rows={3}
                    className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-gray-50 focus:bg-white transition-all font-medium resize-none"
                    placeholder="Notes supplémentaires..."
                  />
                </div>

                <div className="flex gap-4 pt-6 border-t border-gray-100">
                  <button
                    type="button"
                    onClick={() => setShowForm(false)}
                    className="flex-1 px-6 py-3 border-2 border-gray-200 rounded-xl hover:bg-gray-50 transition-all duration-200 font-bold text-gray-700 hover:border-gray-300"
                  >
                    Annuler
                  </button>
                  <button
                    type="submit"
                    className="flex-1 px-6 py-3 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-xl hover:from-blue-700 hover:to-blue-800 transition-all duration-200 shadow-lg shadow-blue-500/30 hover:shadow-xl hover:shadow-blue-500/40 font-bold"
                  >
                    Enregistrer
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
