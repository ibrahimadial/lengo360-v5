import { Package, TrendingUp, Edit2, Power, Trash2, Layers, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, Eye } from 'lucide-react';
import { useState } from 'react';
import { useCompanyCurrency } from '../../hooks/useCompanyCurrency';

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

interface ProductListProps {
  products: Product[];
  type: 'product' | 'service';
  onView: (product: Product) => void;
  onEdit: (product: Product) => void;
  onToggleStatus: (product: Product) => void;
  onDelete: (product: Product) => void;
}

const ITEMS_PER_PAGE = 10;

export default function ProductList({ products, type, onView, onEdit, onToggleStatus, onDelete }: ProductListProps) {
  const { currency } = useCompanyCurrency();
  const [currentPage, setCurrentPage] = useState(1);

  const formatAmount = (amount: number) => {
    return new Intl.NumberFormat('fr-FR', {
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(amount);
  };

  const filteredProducts = products.filter(p => p.type === type);

  const totalPages = Math.ceil(filteredProducts.length / ITEMS_PER_PAGE);
  const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
  const endIndex = startIndex + ITEMS_PER_PAGE;
  const paginatedProducts = filteredProducts.slice(startIndex, endIndex);

  const goToPage = (page: number) => {
    setCurrentPage(Math.max(1, Math.min(page, totalPages)));
  };

  if (filteredProducts.length === 0) {
    return (
      <div className="bg-gradient-to-br from-gray-50 to-gray-100 rounded-2xl border-2 border-dashed border-gray-300 p-12 text-center">
        <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-white shadow-lg mb-6">
          <Package className="text-gray-400" size={40} />
        </div>
        <h3 className="text-2xl font-bold text-gray-900 mb-3">
          Aucun {type === 'product' ? 'produit' : 'service'} enregistré
        </h3>
        <p className="text-gray-600 text-lg">
          Commencez par ajouter votre premier {type === 'product' ? 'produit' : 'service'}
        </p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl border border-gray-200 shadow-lg overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="bg-gradient-to-r from-gray-50 to-gray-100 border-b border-gray-200">
              <th className="text-left py-4 px-6 text-xs font-bold text-gray-700 uppercase tracking-wider">
                Référence
              </th>
              <th className="text-left py-4 px-6 text-xs font-bold text-gray-700 uppercase tracking-wider">
                Nom du {type === 'product' ? 'produit' : 'service'}
              </th>
              <th className="text-center py-4 px-6 text-xs font-bold text-gray-700 uppercase tracking-wider">
                Unité
              </th>
              <th className="text-right py-4 px-6 text-xs font-bold text-gray-700 uppercase tracking-wider">
                Prix d'achat
              </th>
              <th className="text-right py-4 px-6 text-xs font-bold text-gray-700 uppercase tracking-wider">
                Prix de vente
              </th>
              <th className="text-right py-4 px-6 text-xs font-bold text-gray-700 uppercase tracking-wider">
                Marge
              </th>
              <th className="text-right py-4 px-6 text-xs font-bold text-gray-700 uppercase tracking-wider">
                Taux
              </th>
              <th className="text-center py-4 px-6 text-xs font-bold text-gray-700 uppercase tracking-wider">
                Statut
              </th>
              <th className="text-center py-4 px-6 text-xs font-bold text-gray-700 uppercase tracking-wider">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {paginatedProducts.map((product) => {
              const finalCostPrice = product.calculated_cost_price !== undefined ? product.calculated_cost_price : product.cost_price;
              const finalUnitPrice = product.calculated_unit_price !== undefined ? product.calculated_unit_price : product.unit_price;
              const isPositiveMargin = product.margin_amount >= 0;

              return (
                <tr
                  key={product.id}
                  className="hover:bg-blue-50/50 transition-colors duration-150 group"
                >
                  <td className="py-4 px-6">
                    <div className="flex items-center gap-2">
                      {product.code ? (
                        <span className="font-mono text-sm font-semibold text-gray-900 bg-gray-100 px-3 py-1 rounded-lg">
                          {product.code}
                        </span>
                      ) : (
                        <span className="text-sm text-gray-400">-</span>
                      )}
                      {product.is_composed && (
                        <span className="inline-flex items-center gap-1 px-2 py-1 bg-gradient-to-r from-amber-500 to-orange-500 text-white text-xs font-semibold rounded-full">
                          <Layers size={10} />
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="py-4 px-6">
                    <div>
                      <p className="text-sm font-semibold text-gray-900">
                        {product.name}
                      </p>
                      {product.description && (
                        <p className="text-xs text-gray-500 mt-1 line-clamp-1">
                          {product.description}
                        </p>
                      )}
                    </div>
                  </td>
                  <td className="py-4 px-6 text-center">
                    <span className="inline-flex items-center px-2.5 py-1 bg-gray-100 text-gray-700 text-xs font-medium rounded-lg">
                      {product.unit}
                    </span>
                  </td>
                  <td className="py-4 px-6 text-right">
                    <span className="text-sm font-semibold text-gray-900">
                      {formatAmount(finalCostPrice)}
                    </span>
                    <span className="text-xs text-gray-500 ml-1">{currency}</span>
                  </td>
                  <td className="py-4 px-6 text-right">
                    <span className="text-sm font-bold text-blue-600">
                      {formatAmount(finalUnitPrice)}
                    </span>
                    <span className="text-xs text-blue-500 ml-1">{currency}</span>
                  </td>
                  <td className="py-4 px-6 text-right">
                    <div className="flex items-center justify-end gap-1.5">
                      <TrendingUp
                        size={14}
                        className={isPositiveMargin ? 'text-green-600' : 'text-red-600'}
                      />
                      <span
                        className={`text-sm font-bold ${
                          isPositiveMargin ? 'text-green-600' : 'text-red-600'
                        }`}
                      >
                        {formatAmount(product.margin_amount)}
                      </span>
                      <span className={`text-xs ${
                        isPositiveMargin ? 'text-green-500' : 'text-red-500'
                      }`}>
                        {currency}
                      </span>
                    </div>
                  </td>
                  <td className="py-4 px-6 text-right">
                    <span
                      className={`inline-flex items-center px-3 py-1.5 rounded-lg text-sm font-bold ${
                        isPositiveMargin
                          ? 'bg-gradient-to-r from-green-500 to-emerald-500 text-white shadow-sm'
                          : 'bg-gradient-to-r from-red-500 to-rose-500 text-white shadow-sm'
                      }`}
                    >
                      {product.margin_percentage.toFixed(1)}%
                    </span>
                  </td>
                  <td className="py-4 px-6 text-center">
                    <span
                      className={`inline-flex items-center px-3 py-1.5 rounded-lg text-xs font-semibold shadow-sm ${
                        product.is_active
                          ? 'bg-gradient-to-r from-green-500 to-emerald-500 text-white'
                          : 'bg-gray-200 text-gray-700'
                      }`}
                    >
                      {product.is_active ? 'Actif' : 'Inactif'}
                    </span>
                  </td>
                  <td className="py-4 px-6">
                    <div className="flex items-center justify-center gap-2">
                      <button
                        onClick={() => onView(product)}
                        className="p-2 text-indigo-600 bg-indigo-50 hover:bg-indigo-100 rounded-lg transition-all duration-200 hover:shadow-md group/btn"
                        title="Voir"
                      >
                        <Eye size={16} className="group-hover/btn:scale-110 transition-transform" />
                      </button>
                      <button
                        onClick={() => onEdit(product)}
                        className="p-2 text-blue-600 bg-blue-50 hover:bg-blue-100 rounded-lg transition-all duration-200 hover:shadow-md group/btn"
                        title="Modifier"
                      >
                        <Edit2 size={16} className="group-hover/btn:scale-110 transition-transform" />
                      </button>
                      <button
                        onClick={() => onToggleStatus(product)}
                        className={`p-2 rounded-lg transition-all duration-200 hover:shadow-md group/btn ${
                          product.is_active
                            ? 'text-orange-600 bg-orange-50 hover:bg-orange-100'
                            : 'text-green-600 bg-green-50 hover:bg-green-100'
                        }`}
                        title={product.is_active ? 'Désactiver' : 'Activer'}
                      >
                        <Power size={16} className="group-hover/btn:scale-110 transition-transform" />
                      </button>
                      <button
                        onClick={() => onDelete(product)}
                        className="p-2 text-red-600 bg-red-50 hover:bg-red-100 rounded-lg transition-all duration-200 hover:shadow-md group/btn"
                        title="Supprimer"
                      >
                        <Trash2 size={16} className="group-hover/btn:scale-110 transition-transform" />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {totalPages > 1 && (
        <div className="border-t border-gray-200 bg-gradient-to-r from-gray-50 to-gray-100 px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="text-sm text-gray-600">
              Affichage de <span className="font-semibold text-gray-900">{startIndex + 1}</span> à{' '}
              <span className="font-semibold text-gray-900">{Math.min(endIndex, filteredProducts.length)}</span> sur{' '}
              <span className="font-semibold text-gray-900">{filteredProducts.length}</span> {type === 'product' ? 'produits' : 'services'}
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
                  } else if (
                    page === currentPage - 2 ||
                    page === currentPage + 2
                  ) {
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
  );
}
