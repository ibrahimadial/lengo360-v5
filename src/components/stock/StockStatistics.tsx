import { useState, useEffect } from 'react';
import { Package, Warehouse, TrendingUp, DollarSign, BarChart3, AlertCircle, ArrowUpRight, ArrowDownRight, RefreshCw } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useCompanyCurrency } from '../../hooks/useCompanyCurrency';

interface StockStats {
  totalProducts: number;
  totalWarehouses: number;
  totalStockValue: number;
  totalMovements: number;
  warehouseStats: Array<{
    name: string;
    productCount: number;
    totalValue: number;
  }>;
  topProducts: Array<{
    name: string;
    quantity: number;
    value: number;
  }>;
  recentMovements: {
    in: number;
    out: number;
    transfer: number;
  };
}

export default function StockStatistics() {
  const { currency } = useCompanyCurrency();
  const [stats, setStats] = useState<StockStats>({
    totalProducts: 0,
    totalWarehouses: 0,
    totalStockValue: 0,
    totalMovements: 0,
    warehouseStats: [],
    topProducts: [],
    recentMovements: { in: 0, out: 0, transfer: 0 }
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchStatistics();
  }, []);

  const fetchStatistics = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data: profile } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user.id)
        .maybeSingle();

      if (!profile?.company_id) return;

      const [stockLevelsRes, warehousesRes, movementsRes, productsRes] = await Promise.all([
        supabase
          .from('stock_levels')
          .select('*, products(name, unit_price), warehouses(name)')
          .eq('company_id', profile.company_id),
        supabase
          .from('warehouses')
          .select('*')
          .eq('company_id', profile.company_id)
          .eq('type', 'warehouse'),
        supabase
          .from('stock_movements')
          .select('movement_type')
          .eq('company_id', profile.company_id)
          .gte('created_at', new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString()),
        supabase
          .from('products')
          .select('*')
          .eq('company_id', profile.company_id)
          .eq('type', 'product')
      ]);

      const stockLevels = stockLevelsRes.data || [];
      const warehouses = warehousesRes.data || [];
      const movements = movementsRes.data || [];
      const products = productsRes.data || [];

      const totalStockValue = stockLevels.reduce((sum, level) => {
        return sum + (level.quantity * (level.products?.unit_price || 0));
      }, 0);

      const warehouseMap = new Map<string, { productCount: number; totalValue: number }>();
      stockLevels.forEach(level => {
        const warehouseName = level.warehouses?.name || 'Sans entrepôt';
        const existing = warehouseMap.get(warehouseName);
        const value = level.quantity * (level.products?.unit_price || 0);

        if (existing) {
          existing.productCount += 1;
          existing.totalValue += value;
        } else {
          warehouseMap.set(warehouseName, { productCount: 1, totalValue: value });
        }
      });

      const warehouseStats = Array.from(warehouseMap.entries())
        .map(([name, stats]) => ({ name, ...stats }))
        .sort((a, b) => b.totalValue - a.totalValue);

      const topProducts = stockLevels
        .map(level => ({
          name: level.products?.name || 'Sans nom',
          quantity: level.quantity,
          value: level.quantity * (level.products?.unit_price || 0)
        }))
        .sort((a, b) => b.value - a.value)
        .slice(0, 5);

      const recentMovements = {
        in: movements.filter(m => m.movement_type === 'in').length,
        out: movements.filter(m => m.movement_type === 'out').length,
        transfer: movements.filter(m => m.movement_type === 'transfer').length
      };

      setStats({
        totalProducts: products.length,
        totalWarehouses: warehouses.length,
        totalStockValue,
        totalMovements: movements.length,
        warehouseStats,
        topProducts,
        recentMovements
      });
    } catch (error) {
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="flex flex-col items-center gap-3">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
          <p className="text-gray-500 font-medium">Chargement des statistiques...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold text-gray-900 tracking-tight">Statistiques de Stock</h2>
          <p className="text-gray-500 mt-2">Analyse complète de votre inventaire en temps réel</p>
        </div>
        <button
          onClick={fetchStatistics}
          className="inline-flex items-center gap-2 px-4 py-2 bg-white border border-gray-200 rounded-lg hover:bg-gray-50 hover:border-gray-300 transition-all duration-200"
        >
          <RefreshCw size={18} className="text-gray-600" />
          <span className="text-sm font-medium text-gray-700">Actualiser</span>
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {/* Produits en Stock */}
        <div className="group relative bg-gradient-to-br from-blue-50 to-white rounded-2xl border border-blue-100 p-6 hover:shadow-xl hover:shadow-blue-100/50 transition-all duration-300 hover:scale-105">
          <div className="absolute top-4 right-4 w-14 h-14 bg-blue-500/10 rounded-xl flex items-center justify-center group-hover:bg-blue-500/20 transition-colors">
            <Package className="text-blue-600" size={28} strokeWidth={2} />
          </div>
          <div className="space-y-3">
            <p className="text-sm font-semibold text-blue-600 uppercase tracking-wide">Produits</p>
            <p className="text-4xl font-extrabold text-gray-900">{stats.totalProducts}</p>
            <p className="text-xs text-gray-500 font-medium">Références actives</p>
          </div>
        </div>

        {/* Entrepôts */}
        <div className="group relative bg-gradient-to-br from-emerald-50 to-white rounded-2xl border border-emerald-100 p-6 hover:shadow-xl hover:shadow-emerald-100/50 transition-all duration-300 hover:scale-105">
          <div className="absolute top-4 right-4 w-14 h-14 bg-emerald-500/10 rounded-xl flex items-center justify-center group-hover:bg-emerald-500/20 transition-colors">
            <Warehouse className="text-emerald-600" size={28} strokeWidth={2} />
          </div>
          <div className="space-y-3">
            <p className="text-sm font-semibold text-emerald-600 uppercase tracking-wide">Entrepôts</p>
            <p className="text-4xl font-extrabold text-gray-900">{stats.totalWarehouses}</p>
            <p className="text-xs text-gray-500 font-medium">Sites de stockage</p>
          </div>
        </div>

        {/* Valeur du Stock */}
        <div className="group relative bg-gradient-to-br from-amber-50 to-white rounded-2xl border border-amber-100 p-6 hover:shadow-xl hover:shadow-amber-100/50 transition-all duration-300 hover:scale-105">
          <div className="absolute top-4 right-4 w-14 h-14 bg-amber-500/10 rounded-xl flex items-center justify-center group-hover:bg-amber-500/20 transition-colors">
            <DollarSign className="text-amber-600" size={28} strokeWidth={2} />
          </div>
          <div className="space-y-3">
            <p className="text-sm font-semibold text-amber-600 uppercase tracking-wide">Valeur Stock</p>
            <p className="text-4xl font-extrabold text-gray-900">
              {(stats.totalStockValue / 1000000).toFixed(1)}M
            </p>
            <p className="text-xs text-gray-500 font-medium">
              {stats.totalStockValue.toLocaleString('fr-FR')} {currency}
            </p>
          </div>
        </div>

        {/* Mouvements */}
        <div className="group relative bg-gradient-to-br from-violet-50 to-white rounded-2xl border border-violet-100 p-6 hover:shadow-xl hover:shadow-violet-100/50 transition-all duration-300 hover:scale-105">
          <div className="absolute top-4 right-4 w-14 h-14 bg-violet-500/10 rounded-xl flex items-center justify-center group-hover:bg-violet-500/20 transition-colors">
            <TrendingUp className="text-violet-600" size={28} strokeWidth={2} />
          </div>
          <div className="space-y-3">
            <p className="text-sm font-semibold text-violet-600 uppercase tracking-wide">Mouvements</p>
            <p className="text-4xl font-extrabold text-gray-900">{stats.totalMovements}</p>
            <p className="text-xs text-gray-500 font-medium">30 derniers jours</p>
          </div>
        </div>
      </div>

      {/* Analytics Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Mouvements Récents */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm hover:shadow-lg transition-shadow duration-300 p-8">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl flex items-center justify-center shadow-lg shadow-blue-500/30">
              <BarChart3 className="text-white" size={20} strokeWidth={2.5} />
            </div>
            <h3 className="text-xl font-bold text-gray-900">Mouvements Récents</h3>
          </div>
          <p className="text-sm text-gray-500 mb-6">Flux des 30 derniers jours</p>

          <div className="space-y-5">
            {/* Entrées */}
            <div className="group">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 bg-gradient-to-br from-emerald-50 to-emerald-100 rounded-xl flex items-center justify-center group-hover:scale-110 transition-transform">
                    <ArrowUpRight className="text-emerald-600" size={22} strokeWidth={2.5} />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-gray-900">Entrées</p>
                    <p className="text-xs text-gray-500">Approvisionnements</p>
                  </div>
                </div>
                <p className="text-3xl font-extrabold text-emerald-600">
                  {stats.recentMovements.in}
                </p>
              </div>
              <div className="ml-[60px]">
                <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-emerald-500 to-emerald-600 rounded-full transition-all duration-500"
                    style={{ width: `${stats.totalMovements > 0 ? (stats.recentMovements.in / stats.totalMovements) * 100 : 0}%` }}
                  />
                </div>
              </div>
            </div>

            {/* Sorties */}
            <div className="group">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 bg-gradient-to-br from-rose-50 to-rose-100 rounded-xl flex items-center justify-center group-hover:scale-110 transition-transform">
                    <ArrowDownRight className="text-rose-600" size={22} strokeWidth={2.5} />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-gray-900">Sorties</p>
                    <p className="text-xs text-gray-500">Ventes et consommations</p>
                  </div>
                </div>
                <p className="text-3xl font-extrabold text-rose-600">
                  {stats.recentMovements.out}
                </p>
              </div>
              <div className="ml-[60px]">
                <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-rose-500 to-rose-600 rounded-full transition-all duration-500"
                    style={{ width: `${stats.totalMovements > 0 ? (stats.recentMovements.out / stats.totalMovements) * 100 : 0}%` }}
                  />
                </div>
              </div>
            </div>

            {/* Transferts */}
            <div className="group">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 bg-gradient-to-br from-blue-50 to-blue-100 rounded-xl flex items-center justify-center group-hover:scale-110 transition-transform">
                    <RefreshCw className="text-blue-600" size={22} strokeWidth={2.5} />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-gray-900">Transferts</p>
                    <p className="text-xs text-gray-500">Entre entrepôts</p>
                  </div>
                </div>
                <p className="text-3xl font-extrabold text-blue-600">
                  {stats.recentMovements.transfer}
                </p>
              </div>
              <div className="ml-[60px]">
                <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-blue-500 to-blue-600 rounded-full transition-all duration-500"
                    style={{ width: `${stats.totalMovements > 0 ? (stats.recentMovements.transfer / stats.totalMovements) * 100 : 0}%` }}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Stock par Entrepôt */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm hover:shadow-lg transition-shadow duration-300 p-8">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 bg-gradient-to-br from-emerald-500 to-emerald-600 rounded-xl flex items-center justify-center shadow-lg shadow-emerald-500/30">
              <Warehouse className="text-white" size={20} strokeWidth={2.5} />
            </div>
            <h3 className="text-xl font-bold text-gray-900">Stock par Entrepôt</h3>
          </div>

          {stats.warehouseStats.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-gray-400">
              <div className="w-20 h-20 bg-gray-100 rounded-2xl flex items-center justify-center mb-4">
                <AlertCircle size={40} />
              </div>
              <p className="text-sm font-medium">Aucun entrepôt configuré</p>
            </div>
          ) : (
            <div className="space-y-4">
              {stats.warehouseStats.map((warehouse, index) => {
                const maxValue = Math.max(...stats.warehouseStats.map(w => w.totalValue));
                const percentage = maxValue > 0 ? (warehouse.totalValue / maxValue) * 100 : 0;

                return (
                  <div key={index} className="group">
                    <div className="flex items-center justify-between mb-2">
                      <div>
                        <p className="font-bold text-gray-900">{warehouse.name}</p>
                        <p className="text-xs text-gray-500">
                          {warehouse.productCount} produit{warehouse.productCount > 1 ? 's' : ''}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-lg font-extrabold text-emerald-600">
                          {(warehouse.totalValue / 1000000).toFixed(2)}M
                        </p>
                        <p className="text-xs text-gray-500">{currency}</p>
                      </div>
                    </div>
                    <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-emerald-500 to-emerald-600 rounded-full transition-all duration-700 group-hover:from-emerald-600 group-hover:to-emerald-700"
                        style={{ width: `${percentage}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Top Produits */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm hover:shadow-lg transition-shadow duration-300 p-8">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 bg-gradient-to-br from-amber-500 to-amber-600 rounded-xl flex items-center justify-center shadow-lg shadow-amber-500/30">
            <Package className="text-white" size={20} strokeWidth={2.5} />
          </div>
          <div>
            <h3 className="text-xl font-bold text-gray-900">Top 5 Produits</h3>
            <p className="text-sm text-gray-500">Classés par valeur en stock</p>
          </div>
        </div>

        {stats.topProducts.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-gray-400">
            <div className="w-20 h-20 bg-gray-100 rounded-2xl flex items-center justify-center mb-4">
              <AlertCircle size={40} />
            </div>
            <p className="text-sm font-medium">Aucun produit en stock</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
            {stats.topProducts.map((product, index) => {
              const maxValue = Math.max(...stats.topProducts.map(p => p.value));
              const heightPercentage = maxValue > 0 ? (product.value / maxValue) * 100 : 0;

              return (
                <div key={index} className="group">
                  <div className="relative bg-gradient-to-br from-gray-50 to-white border border-gray-100 rounded-xl p-4 hover:shadow-xl hover:border-amber-200 transition-all duration-300">
                    <div className="absolute top-3 right-3 w-8 h-8 bg-amber-100 rounded-lg flex items-center justify-center text-xs font-bold text-amber-600">
                      #{index + 1}
                    </div>

                    <div className="mb-4 pt-4">
                      <div className="flex justify-center mb-3">
                        <div className="h-32 w-16 bg-gray-100 rounded-lg overflow-hidden flex items-end">
                          <div
                            className="w-full bg-gradient-to-t from-amber-500 to-amber-400 rounded-t-lg transition-all duration-700 group-hover:from-amber-600 group-hover:to-amber-500"
                            style={{ height: `${heightPercentage}%` }}
                          />
                        </div>
                      </div>

                      <h4 className="font-bold text-gray-900 text-sm line-clamp-2 mb-2 min-h-[40px]">
                        {product.name}
                      </h4>

                      <div className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-gray-500">Quantité</span>
                          <span className="font-bold text-gray-700">{product.quantity}</span>
                        </div>
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-gray-500">Valeur</span>
                          <span className="font-extrabold text-amber-600">
                            {(product.value / 1000000).toFixed(2)}M
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
