import { useState, useEffect } from 'react';
import { Plus, Package, Briefcase, TrendingUp, Layers } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useCompanyCurrency } from '../../hooks/useCompanyCurrency';
import ProductForm from './ProductForm';
import ProductList from './ProductList';

interface Product {
  id: string;
  type: 'product' | 'service';
  name: string;
  code: string | null;
  description: string;
  unit: string;
  cost_price: number;
  unit_price: number;
  margin_amount: number;
  margin_percentage: number;
  tax_rate: number;
  is_active: boolean;
  is_composed?: boolean;
  calculated_cost_price?: number;
  calculated_unit_price?: number;
}

interface ProductManagerProps {
  view: 'products' | 'services';
}

export default function ProductManager({ view }: ProductManagerProps) {
  const { currency } = useCompanyCurrency();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [composedFilter, setComposedFilter] = useState<'simple' | 'composed'>('simple');
  const [stats, setStats] = useState({
    totalProducts: 0,
    averageMargin: 0,
    totalValue: 0
  });

  useEffect(() => {
    fetchProducts();
  }, []);

  const fetchProducts = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data: profile } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user.id)
        .maybeSingle();

      if (!profile?.company_id) return;

      const { data } = await supabase
        .from('products')
        .select('*')
        .eq('company_id', profile.company_id)
        .order('created_at', { ascending: false });

      if (data) {
        const productsWithMargins = await Promise.all(data.map(async product => {
          let finalCostPrice = product.cost_price;
          let finalUnitPrice = product.unit_price;

          if (product.is_composed) {
            const { data: components } = await supabase
              .from('service_items')
              .select(`
                quantity,
                products!service_items_product_id_fkey(cost_price, unit_price)
              `)
              .eq('service_id', product.id);

            if (components && components.length > 0) {
              finalCostPrice = components.reduce((sum, item) => {
                const componentProduct = item.products as any;
                return sum + (item.quantity * (componentProduct?.cost_price || 0));
              }, 0);

              finalUnitPrice = components.reduce((sum, item) => {
                const componentProduct = item.products as any;
                return sum + (item.quantity * (componentProduct?.unit_price || 0));
              }, 0);
            }
          }

          const margin_amount = finalUnitPrice - finalCostPrice;
          const margin_percentage = finalCostPrice > 0
            ? (margin_amount / finalCostPrice) * 100
            : 0;

          return {
            ...product,
            calculated_cost_price: product.is_composed ? finalCostPrice : undefined,
            calculated_unit_price: product.is_composed ? finalUnitPrice : undefined,
            margin_amount,
            margin_percentage
          };
        }));
        setProducts(productsWithMargins);
        calculateStats(productsWithMargins);
      }
    } catch (error) {
    } finally {
      setLoading(false);
    }
  };

  const calculateStats = (data: Product[]) => {
    const filtered = data.filter(p =>
      p.type === view.slice(0, -1) as 'product' | 'service' &&
      p.is_active &&
      (composedFilter === 'composed' ? p.is_composed : !p.is_composed)
    );
    const totalProducts = filtered.length;
    const averageMargin = totalProducts > 0
      ? filtered.reduce((sum, p) => sum + p.margin_percentage, 0) / totalProducts
      : 0;
    const totalValue = filtered.reduce((sum, p) => sum + p.unit_price, 0);

    setStats({ totalProducts, averageMargin, totalValue });
  };

  useEffect(() => {
    if (products.length > 0) {
      calculateStats(products);
    }
  }, [view, products, composedFilter]);

  const handleEdit = (product: Product) => {
    setEditingProduct(product);
    setShowForm(true);
  };

  const handleToggleStatus = async (product: Product) => {
    const newStatus = !product.is_active;
    const type = product.type;

    if (!confirm(`Voulez-vous ${newStatus ? 'activer' : 'désactiver'} ce ${type === 'product' ? 'produit' : 'service'} ?`)) {
      return;
    }

    try {
      const { error } = await supabase
        .from('products')
        .update({ is_active: newStatus })
        .eq('id', product.id);

      if (error) throw error;

      alert(`${type === 'product' ? 'Produit' : 'Service'} ${newStatus ? 'activé' : 'désactivé'} avec succès`);
      await fetchProducts();
    } catch (error) {
      alert('Erreur lors de la mise à jour du statut');
    }
  };

  const handleDelete = async (product: Product) => {
    if (!confirm(`Êtes-vous sûr de vouloir supprimer "${product.name}" ?\n\nCette action est irréversible.`)) {
      return;
    }

    try {
      const { error } = await supabase
        .from('products')
        .delete()
        .eq('id', product.id);

      if (error) throw error;

      alert(`${product.type === 'product' ? 'Produit' : 'Service'} supprimé avec succès`);
      await fetchProducts();
    } catch (error) {
      alert('Erreur lors de la suppression');
    }
  };

  const handleCloseForm = () => {
    setShowForm(false);
    setEditingProduct(null);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-gray-500">Chargement...</div>
      </div>
    );
  }

  const isProducts = view === 'products';
  const type = isProducts ? 'product' : 'service';
  const Icon = isProducts ? Package : Briefcase;
  const label = isProducts ? 'Produits' : 'Services';

  return (
    <div className="space-y-8">
      <div className="bg-gradient-to-br from-blue-600 to-blue-700 rounded-2xl shadow-xl p-8 text-white">
        <div className="flex justify-between items-start">
          <div className="flex-1">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-14 h-14 rounded-xl bg-white/20 backdrop-blur-sm flex items-center justify-center">
                <Icon size={28} />
              </div>
              <div>
                <h2 className="text-3xl font-bold">{label}</h2>
                <p className="text-blue-100 mt-1">
                  Gestion des {label.toLowerCase()} avec calcul automatique des marges
                </p>
              </div>
            </div>
          </div>
          <button
            onClick={() => setShowForm(true)}
            className="bg-white text-blue-600 px-6 py-3 rounded-xl hover:bg-blue-50 transition-all duration-200 flex items-center gap-2 shadow-lg hover:shadow-xl font-semibold"
          >
            <Plus size={20} />
            {isProducts ? 'Nouveau produit' : 'Nouveau service'}
          </button>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-md overflow-hidden">
        <div className="flex border-b border-gray-200">
          <button
            onClick={() => setComposedFilter('simple')}
            className={`flex-1 px-6 py-4 font-medium transition-all duration-200 flex items-center justify-center gap-2 ${
              composedFilter === 'simple'
                ? 'bg-blue-600 text-white border-b-2 border-blue-700'
                : 'text-gray-600 hover:bg-gray-50'
            }`}
          >
            <Icon size={20} />
            {label} simples
          </button>
          <button
            onClick={() => setComposedFilter('composed')}
            className={`flex-1 px-6 py-4 font-medium transition-all duration-200 flex items-center justify-center gap-2 ${
              composedFilter === 'composed'
                ? 'bg-blue-600 text-white border-b-2 border-blue-700'
                : 'text-gray-600 hover:bg-gray-50'
            }`}
          >
            <Layers size={20} />
            {label} composés
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-gradient-to-br from-blue-500 to-blue-600 rounded-2xl shadow-lg p-6 text-white relative overflow-hidden group hover:shadow-xl transition-shadow duration-300">
          <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -mr-16 -mt-16 group-hover:scale-110 transition-transform duration-500"></div>
          <div className="relative">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 rounded-xl bg-white/20 backdrop-blur-sm flex items-center justify-center">
                <Icon size={24} />
              </div>
            </div>
            <h3 className="text-4xl font-bold mb-2">{stats.totalProducts}</h3>
            <p className="text-blue-100 font-medium">
              {label} actifs
            </p>
          </div>
        </div>

        <div className="bg-gradient-to-br from-emerald-500 to-green-600 rounded-2xl shadow-lg p-6 text-white relative overflow-hidden group hover:shadow-xl transition-shadow duration-300">
          <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -mr-16 -mt-16 group-hover:scale-110 transition-transform duration-500"></div>
          <div className="relative">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 rounded-xl bg-white/20 backdrop-blur-sm flex items-center justify-center">
                <TrendingUp size={24} />
              </div>
            </div>
            <h3 className="text-4xl font-bold mb-2">
              {stats.averageMargin.toFixed(1)}%
            </h3>
            <p className="text-green-100 font-medium">Marge moyenne</p>
          </div>
        </div>

        <div className="bg-gradient-to-br from-amber-500 to-orange-600 rounded-2xl shadow-lg p-6 text-white relative overflow-hidden group hover:shadow-xl transition-shadow duration-300">
          <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -mr-16 -mt-16 group-hover:scale-110 transition-transform duration-500"></div>
          <div className="relative">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 rounded-xl bg-white/20 backdrop-blur-sm flex items-center justify-center">
                <span className="text-2xl font-bold">{currency}</span>
              </div>
            </div>
            <h3 className="text-4xl font-bold mb-2">
              {stats.totalValue.toLocaleString('fr-FR', {
                minimumFractionDigits: 0,
                maximumFractionDigits: 0
              })}
            </h3>
            <p className="text-orange-100 font-medium">Valeur totale</p>
          </div>
        </div>
      </div>

      <ProductList
        products={products.filter(p =>
          composedFilter === 'composed' ? p.is_composed : !p.is_composed
        )}
        type={type}
        onView={handleEdit}
        onEdit={handleEdit}
        onToggleStatus={handleToggleStatus}
        onDelete={handleDelete}
      />

      {showForm && (
        <ProductForm
          type={type}
          product={editingProduct}
          onClose={handleCloseForm}
          onSuccess={fetchProducts}
        />
      )}
    </div>
  );
}
