import { useState, useEffect } from 'react';
import { Search, FileText } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { useCompanyCurrency } from '../../hooks/useCompanyCurrency';
import SupplierInvoiceList from './SupplierInvoiceList';
import SupplierInvoiceForm from './SupplierInvoiceForm';

interface SupplierInvoiceManagerProps {
  initialView?: 'list' | 'form';
}

export default function SupplierInvoiceManager({ initialView = 'list' }: SupplierInvoiceManagerProps = {}) {
  const { user } = useAuth();
  const { currency } = useCompanyCurrency();
  const [invoices, setInvoices] = useState<any[]>([]);
  const [filteredInvoices, setFilteredInvoices] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [showForm, setShowForm] = useState(initialView === 'form');
  const [selectedInvoice, setSelectedInvoice] = useState<any>(null);

  useEffect(() => {
    fetchInvoices();
  }, []);

  useEffect(() => {
    filterInvoices();
  }, [searchTerm, statusFilter, invoices]);

  const fetchInvoices = async () => {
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

      const { data, error } = await supabase
        .from('supplier_invoices')
        .select('*, supplier:supplier_id(id, name, company_name, type, address, city, postal_code, country, nif_code, vat_number, phone, email, website)')
        .eq('company_id', profileData.company_id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setInvoices(data || []);
    } catch (error) {
    } finally {
      setLoading(false);
    }
  };

  const filterInvoices = () => {
    let filtered = [...invoices];

    if (statusFilter !== 'all') {
      filtered = filtered.filter(inv => inv.status === statusFilter);
    }

    if (searchTerm.trim()) {
      const term = searchTerm.toLowerCase();
      filtered = filtered.filter(invoice =>
        invoice.invoice_number?.toLowerCase().includes(term) ||
        invoice.title?.toLowerCase().includes(term) ||
        invoice.supplier?.name?.toLowerCase().includes(term) ||
        invoice.supplier?.company_name?.toLowerCase().includes(term)
      );
    }

    setFilteredInvoices(filtered);
  };

  const handleCreate = () => {
    setSelectedInvoice(null);
    setShowForm(true);
  };

  const handleEdit = async (invoice: any) => {
    try {
            const { data: items, error } = await supabase
        .from('supplier_invoice_items')
        .select('*, product:product_id(name)')
        .eq('supplier_invoice_id', invoice.id)
        .order('created_at', { ascending: true });

      if (error) {
                throw error;
      }

            setSelectedInvoice({
        ...invoice,
        items: items || []
      });
      setShowForm(true);
    } catch (error) {
            setSelectedInvoice(invoice);
      setShowForm(true);
    }
  };

  const handleCloseForm = () => {
    setShowForm(false);
    setSelectedInvoice(null);
  };

  const handleSave = async () => {
    await fetchInvoices();
    handleCloseForm();
  };

  const handleDelete = async (invoiceId: string) => {
    if (!confirm('Êtes-vous sûr de vouloir supprimer cette facture fournisseur ?')) return;

    try {
      const { error } = await supabase
        .from('supplier_invoices')
        .delete()
        .eq('id', invoiceId);

      if (error) throw error;
      await fetchInvoices();
    } catch (error) {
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
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-black text-dark">Factures Fournisseurs</h1>
          <p className="text-sm text-gray-600 mt-1">
            <FileText className="inline-block w-4 h-4 mr-1" />
            Les factures sont créées automatiquement à partir des commandes fournisseur
          </p>
        </div>
      </div>

      {!showForm ? (
        <>
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
                <input
                  type="text"
                  placeholder="Rechercher une facture..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary"
                />
              </div>
            </div>

            <div className="flex gap-2 flex-wrap">
              <button
                onClick={() => setStatusFilter('all')}
                className={`px-4 py-2 rounded-lg font-semibold text-sm transition-all ${
                  statusFilter === 'all'
                    ? 'bg-blue-600 text-white shadow-md'
                    : 'bg-white text-gray-700 border border-gray-300 hover:bg-gray-50'
                }`}
              >
                Toutes
              </button>
              <button
                onClick={() => setStatusFilter('pending')}
                className={`px-4 py-2 rounded-lg font-semibold text-sm transition-all ${
                  statusFilter === 'pending'
                    ? 'bg-orange-600 text-white shadow-md'
                    : 'bg-white text-gray-700 border border-gray-300 hover:bg-gray-50'
                }`}
              >
                En attente
              </button>
              <button
                onClick={() => setStatusFilter('partially_paid')}
                className={`px-4 py-2 rounded-lg font-semibold text-sm transition-all ${
                  statusFilter === 'partially_paid'
                    ? 'bg-blue-600 text-white shadow-md'
                    : 'bg-white text-gray-700 border border-gray-300 hover:bg-gray-50'
                }`}
              >
                Partiellement payées
              </button>
              <button
                onClick={() => setStatusFilter('paid')}
                className={`px-4 py-2 rounded-lg font-semibold text-sm transition-all ${
                  statusFilter === 'paid'
                    ? 'bg-green-600 text-white shadow-md'
                    : 'bg-white text-gray-700 border border-gray-300 hover:bg-gray-50'
                }`}
              >
                Payées
              </button>
              <button
                onClick={() => setStatusFilter('overdue')}
                className={`px-4 py-2 rounded-lg font-semibold text-sm transition-all ${
                  statusFilter === 'overdue'
                    ? 'bg-red-600 text-white shadow-md'
                    : 'bg-white text-gray-700 border border-gray-300 hover:bg-gray-50'
                }`}
              >
                En retard
              </button>
              <button
                onClick={() => setStatusFilter('cancelled')}
                className={`px-4 py-2 rounded-lg font-semibold text-sm transition-all ${
                  statusFilter === 'cancelled'
                    ? 'bg-gray-600 text-white shadow-md'
                    : 'bg-white text-gray-700 border border-gray-300 hover:bg-gray-50'
                }`}
              >
                Annulées
              </button>
            </div>
          </div>

          <div className="bg-white rounded-lg p-4 border border-gray-200">
            <div className="flex items-center justify-between">
              <p className="text-sm text-gray-600">
                <span className="font-semibold text-dark">{filteredInvoices.length}</span> facture(s)
              </p>
              {filteredInvoices.length > 0 && (
                <div className="flex items-center gap-4 text-sm">
                  <div>
                    <span className="text-gray-600">Total: </span>
                    <span className="font-bold text-primary">
                      {filteredInvoices.reduce((sum, inv) => sum + parseFloat(inv.total_amount), 0).toLocaleString()} {currency}
                    </span>
                  </div>
                  <div>
                    <span className="text-gray-600">Payé: </span>
                    <span className="font-bold text-green-600">
                      {filteredInvoices.reduce((sum, inv) => sum + parseFloat(inv.amount_paid), 0).toLocaleString()} {currency}
                    </span>
                  </div>
                  <div>
                    <span className="text-gray-600">Dû: </span>
                    <span className="font-bold text-red-600">
                      {filteredInvoices.reduce((sum, inv) => sum + parseFloat(inv.amount_due), 0).toLocaleString()} {currency}
                    </span>
                  </div>
                </div>
              )}
            </div>
          </div>

          <SupplierInvoiceList
            invoices={filteredInvoices}
            onEdit={handleEdit}
            onDelete={handleDelete}
          />
        </>
      ) : (
        <SupplierInvoiceForm
          invoice={selectedInvoice}
          onClose={handleCloseForm}
          onSave={handleSave}
        />
      )}
    </div>
  );
}
