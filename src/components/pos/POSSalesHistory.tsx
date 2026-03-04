import { useState, useEffect } from 'react';
import { Receipt, Eye, Printer, Calendar, DollarSign, User, Store, TrendingUp, Download } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { formatCurrency } from '../../utils/formatCurrency';
import InvoicePDFViewer from '../invoices/InvoicePDFViewer';

interface POSSale {
  id: string;
  invoice_number: string;
  customer: {
    name: string;
    email?: string;
    phone?: string;
  };
  total_amount: number;
  payment_method: string;
  created_at: string;
  notes?: string;
  items: Array<{
    description: string;
    quantity: number;
    unit_price: number;
    amount: number;
  }>;
}

export default function POSSalesHistory() {
  const { user } = useAuth();
  const [sales, setSales] = useState<POSSale[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedSale, setSelectedSale] = useState<POSSale | null>(null);
  const [showPDFViewer, setShowPDFViewer] = useState(false);
  const [currency, setCurrency] = useState('GNF');
  const [dateFilter, setDateFilter] = useState('today');
  const [storeFilter, setStoreFilter] = useState('all');
  const [stores, setStores] = useState<Array<{ id: string; name: string }>>([]);
  const [stats, setStats] = useState({
    totalSales: 0,
    totalTransactions: 0,
    cashSales: 0,
    cardSales: 0,
    mobileSales: 0
  });

  useEffect(() => {
    loadCurrency();
    loadStores();
    loadSales();
  }, [user, dateFilter, storeFilter]);

  const loadCurrency = async () => {
    try {
      const { data: profile } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user?.id)
        .maybeSingle();

      if (profile?.company_id) {
        const { data: company } = await supabase
          .from('companies')
          .select('currency')
          .eq('id', profile.company_id)
          .maybeSingle();

        if (company?.currency) {
          setCurrency(company.currency);
        }
      }
    } catch (error) {
          }
  };

  const loadStores = async () => {
    try {
      const { data: profile } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user?.id)
        .maybeSingle();

      if (profile?.company_id) {
        const { data } = await supabase
          .from('pos_stores')
          .select('id, name')
          .eq('company_id', profile.company_id)
          .eq('is_active', true)
          .order('name');

        setStores(data || []);
      }
    } catch (error) {
          }
  };

  const loadSales = async () => {
    try {
      setLoading(true);
      const { data: profile } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user?.id)
        .maybeSingle();

      if (!profile?.company_id) {
        setLoading(false);
        return;
      }

      let query = supabase
        .from('invoices')
        .select(`
          id,
          invoice_number,
          total_amount,
          payment_method,
          created_at,
          notes,
          customer:customer_id(name, email, phone)
        `)
        .eq('company_id', profile.company_id)
        .like('invoice_number', 'POS-%')
        .order('created_at', { ascending: false });

      if (dateFilter === 'today') {
        const today = new Date().toISOString().split('T')[0];
        query = query.gte('created_at', today);
      } else if (dateFilter === 'week') {
        const weekAgo = new Date();
        weekAgo.setDate(weekAgo.getDate() - 7);
        query = query.gte('created_at', weekAgo.toISOString());
      } else if (dateFilter === 'month') {
        const monthAgo = new Date();
        monthAgo.setMonth(monthAgo.getMonth() - 1);
        query = query.gte('created_at', monthAgo.toISOString());
      }

      const { data: invoices, error } = await query;

      if (error) throw error;

      const salesWithItems = await Promise.all((invoices || []).map(async (invoice) => {
        const { data: items } = await supabase
          .from('invoice_items')
          .select('description, quantity, unit_price, amount')
          .eq('invoice_id', invoice.id);

        let storeName = 'Non spécifiée';
        if (invoice.notes) {
          const storeMatch = invoice.notes.match(/Boutique: (.+)/);
          if (storeMatch) storeName = storeMatch[1];
        }

        return {
          ...invoice,
          items: items || [],
          store: storeName
        };
      }));

      let filteredSales = salesWithItems;
      if (storeFilter !== 'all') {
        filteredSales = salesWithItems.filter(sale => sale.store === storeFilter);
      }

      setSales(filteredSales);

      const totalSales = filteredSales.reduce((sum, sale) => sum + parseFloat(sale.total_amount), 0);
      const totalTransactions = filteredSales.length;
      const cashSales = filteredSales
        .filter(s => s.payment_method === 'cash')
        .reduce((sum, sale) => sum + parseFloat(sale.total_amount), 0);
      const cardSales = filteredSales
        .filter(s => s.payment_method === 'card')
        .reduce((sum, sale) => sum + parseFloat(sale.total_amount), 0);
      const mobileSales = filteredSales
        .filter(s => s.payment_method === 'mobile')
        .reduce((sum, sale) => sum + parseFloat(sale.total_amount), 0);

      setStats({
        totalSales,
        totalTransactions,
        cashSales,
        cardSales,
        mobileSales
      });
    } catch (error) {
          } finally {
      setLoading(false);
    }
  };

  const viewSaleDetails = (sale: POSSale) => {
    setSelectedSale(sale);
    setShowPDFViewer(true);
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleString('fr-FR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getPaymentMethodLabel = (method: string) => {
    const labels: Record<string, string> = {
      cash: 'Espèces',
      card: 'Carte bancaire',
      mobile: 'Paiement mobile'
    };
    return labels[method] || method;
  };

  if (showPDFViewer && selectedSale) {
    return (
      <InvoicePDFViewer
        invoice={selectedSale}
        onClose={() => {
          setShowPDFViewer(false);
          setSelectedSale(null);
        }}
      />
    );
  }

  return (
    <div className="space-y-6">
      <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
        <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
          <Receipt className="h-5 w-5 text-indigo-600" />
          Historique des Ventes POS
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
          <div className="bg-gradient-to-br from-green-50 to-green-100 p-4 rounded-lg border border-green-200">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-green-600 font-medium">Ventes Totales</p>
                <p className="text-2xl font-bold text-green-700 mt-1">
                  {formatCurrency(stats.totalSales, currency)}
                </p>
              </div>
              <TrendingUp className="h-8 w-8 text-green-600 opacity-50" />
            </div>
          </div>

          <div className="bg-gradient-to-br from-blue-50 to-blue-100 p-4 rounded-lg border border-blue-200">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-blue-600 font-medium">Transactions</p>
                <p className="text-2xl font-bold text-blue-700 mt-1">{stats.totalTransactions}</p>
              </div>
              <Receipt className="h-8 w-8 text-blue-600 opacity-50" />
            </div>
          </div>

          <div className="bg-gradient-to-br from-purple-50 to-purple-100 p-4 rounded-lg border border-purple-200">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-purple-600 font-medium">Espèces</p>
                <p className="text-lg font-bold text-purple-700 mt-1">
                  {formatCurrency(stats.cashSales, currency)}
                </p>
              </div>
              <DollarSign className="h-8 w-8 text-purple-600 opacity-50" />
            </div>
          </div>

          <div className="bg-gradient-to-br from-orange-50 to-orange-100 p-4 rounded-lg border border-orange-200">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-orange-600 font-medium">Carte/Mobile</p>
                <p className="text-lg font-bold text-orange-700 mt-1">
                  {formatCurrency(stats.cardSales + stats.mobileSales, currency)}
                </p>
              </div>
              <Printer className="h-8 w-8 text-orange-600 opacity-50" />
            </div>
          </div>
        </div>

        <div className="flex flex-wrap gap-4 mb-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Période
            </label>
            <select
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              className="border border-gray-300 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="today">Aujourd'hui</option>
              <option value="week">Cette semaine</option>
              <option value="month">Ce mois</option>
              <option value="all">Tout</option>
            </select>
          </div>

          {stores.length > 0 && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Boutique
              </label>
              <select
                value={storeFilter}
                onChange={(e) => setStoreFilter(e.target.value)}
                className="border border-gray-300 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value="all">Toutes les boutiques</option>
                {stores.map(store => (
                  <option key={store.id} value={store.name}>{store.name}</option>
                ))}
              </select>
            </div>
          )}
        </div>
      </div>

      <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-gray-500">
            Chargement des ventes...
          </div>
        ) : sales.length === 0 ? (
          <div className="p-8 text-center text-gray-500">
            <Receipt className="h-12 w-12 mx-auto mb-3 text-gray-400" />
            <p>Aucune vente trouvée pour cette période</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    N° Ticket
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Date/Heure
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Client
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Articles
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Paiement
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Montant
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {sales.map((sale) => (
                  <tr key={sale.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                      {sale.invoice_number}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {formatDate(sale.created_at)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {sale.customer?.name || 'Client de passage'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {sale.items.length} article(s)
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                        {getPaymentMethodLabel(sale.payment_method)}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-semibold text-green-600">
                      {formatCurrency(parseFloat(sale.total_amount), currency)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      <button
                        onClick={() => viewSaleDetails(sale)}
                        className="text-indigo-600 hover:text-indigo-900 flex items-center gap-1"
                      >
                        <Eye className="h-4 w-4" />
                        Voir
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
