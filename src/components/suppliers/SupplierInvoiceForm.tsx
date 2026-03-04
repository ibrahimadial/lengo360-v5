import { useState, useEffect } from 'react';
import { ArrowLeft, FileText, Calendar, DollarSign, Package, Save, AlertCircle, Eye, Upload, X, Trash2 } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { useCompanyCurrency } from '../../hooks/useCompanyCurrency';

interface SupplierInvoiceFormProps {
  invoice: any | null;
  onClose: () => void;
  onSave: () => void;
}

export default function SupplierInvoiceForm({ invoice, onClose, onSave }: SupplierInvoiceFormProps) {
  const { user } = useAuth();
  const { currency } = useCompanyCurrency();
  const [loading, setLoading] = useState(false);
  const [items, setItems] = useState<any[]>([]);
  const [documentUrl, setDocumentUrl] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [showPDFModal, setShowPDFModal] = useState(false);

  const [formData, setFormData] = useState({
    status: invoice?.status || 'pending',
    payment_status: invoice?.payment_status || 'unpaid',
    amount_paid: invoice?.amount_paid || '0',
    notes: invoice?.notes || ''
  });

  useEffect(() => {
    if (invoice?.items && invoice.items.length > 0) {
      setItems(invoice.items);
    } else if (invoice?.id) {
      fetchInvoiceItems();
    }

    if (invoice?.document_url) {
      setDocumentUrl(invoice.document_url);
    }
  }, [invoice?.id, invoice?.items, invoice?.document_url]);

  const fetchInvoiceItems = async () => {
    try {
      const { data, error } = await supabase
        .from('supplier_invoice_items')
        .select('*, product:product_id(name)')
        .eq('supplier_invoice_id', invoice.id)
        .order('created_at', { ascending: true });

      if (error) throw error;
      setItems(data || []);
    } catch (error) {
          }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.type !== 'application/pdf') {
      alert('Veuillez sélectionner un fichier PDF');
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      alert('Le fichier ne doit pas dépasser 10 MB');
      return;
    }

    try {
      setUploading(true);

      const { data: profileData } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user?.id)
        .maybeSingle();

      if (!profileData?.company_id) {
        alert('Erreur: Entreprise non trouvée');
        return;
      }

      const fileExt = file.name.split('.').pop();
      const fileName = `${invoice.id}-${Date.now()}.${fileExt}`;
      const filePath = `${profileData.company_id}/supplier-invoices/${fileName}`;

      const { error: uploadError } = await supabase.storage
        .from('company-assets')
        .upload(filePath, file, {
          cacheControl: '3600',
          upsert: false
        });

      if (uploadError) throw uploadError;

      const { data: urlData } = supabase.storage
        .from('company-assets')
        .getPublicUrl(filePath);

      const { error: updateError } = await supabase
        .from('supplier_invoices')
        .update({ document_url: urlData.publicUrl })
        .eq('id', invoice.id);

      if (updateError) throw updateError;

      setDocumentUrl(urlData.publicUrl);
      alert('Document uploadé avec succès');
    } catch (error) {
            alert('Erreur lors de l\'upload du document');
    } finally {
      setUploading(false);
    }
  };

  const openDocument = () => {
    if (documentUrl) {
      setShowPDFModal(true);
    }
  };

  const handleDeleteDocument = async () => {
    if (!documentUrl || !window.confirm('Voulez-vous vraiment supprimer ce document ?')) {
      return;
    }

    try {
      setUploading(true);

      const { data: profileData } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user?.id)
        .maybeSingle();

      if (!profileData?.company_id) {
        alert('Erreur: Entreprise non trouvée');
        return;
      }

      const urlParts = documentUrl.split('/');
      const fileName = urlParts[urlParts.length - 1];
      const filePath = `${profileData.company_id}/supplier-invoices/${fileName}`;

      const { error: deleteError } = await supabase.storage
        .from('company-assets')
        .remove([filePath]);

      if (deleteError) throw deleteError;

      const { error: updateError } = await supabase
        .from('supplier_invoices')
        .update({ document_url: null })
        .eq('id', invoice.id);

      if (updateError) throw updateError;

      setDocumentUrl(null);
      alert('Document supprimé avec succès');
    } catch (error) {
            alert('Erreur lors de la suppression du document');
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const { data: profileData } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user?.id)
        .maybeSingle();

      if (!profileData?.company_id) {
        alert('Erreur: Entreprise non trouvée');
        return;
      }

      const amountPaid = parseFloat(formData.amount_paid);
      const totalAmount = parseFloat(invoice.total_amount);
      const amountDue = totalAmount - amountPaid;

      let paymentStatus = 'unpaid';
      if (amountPaid >= totalAmount) {
        paymentStatus = 'paid';
      } else if (amountPaid > 0) {
        paymentStatus = 'partially_paid';
      }

      const { error } = await supabase
        .from('supplier_invoices')
        .update({
          status: formData.status,
          payment_status: paymentStatus,
          amount_paid: amountPaid,
          amount_due: amountDue,
          notes: formData.notes,
          updated_at: new Date().toISOString()
        })
        .eq('id', invoice.id);

      if (error) throw error;

      onSave();
    } catch (error) {
            alert('Erreur lors de la mise à jour de la facture');
    } finally {
      setLoading(false);
    }
  };

  const getStatusBadge = (status: string) => {
    const badges = {
      pending: { color: 'bg-orange-100 text-orange-700', label: 'En attente' },
      partially_paid: { color: 'bg-yellow-100 text-yellow-700', label: 'Partiellement payée' },
      paid: { color: 'bg-green-100 text-green-700', label: 'Payée' },
      overdue: { color: 'bg-red-100 text-red-700', label: 'En retard' },
      cancelled: { color: 'bg-gray-100 text-gray-700', label: 'Annulée' }
    };

    const badge = badges[status as keyof typeof badges] || badges.pending;

    return (
      <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold ${badge.color}`}>
        {badge.label}
      </span>
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <ArrowLeft size={20} />
          </button>
          <div>
            <h2 className="text-2xl font-bold text-dark">Facture Fournisseur</h2>
            <p className="text-sm text-gray-600 mt-1">
              {invoice?.invoice_number || 'Nouvelle facture'}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          {invoice?.id && (
            <>
              {documentUrl ? (
                <>
                  <button
                    onClick={openDocument}
                    className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-semibold"
                  >
                    <Eye size={18} />
                    Voir le document
                  </button>
                  <button
                    onClick={handleDeleteDocument}
                    disabled={uploading}
                    className="flex items-center gap-2 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors font-semibold disabled:opacity-50"
                  >
                    <Trash2 size={18} />
                    Supprimer
                  </button>
                </>
              ) : (
                <label className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors font-semibold cursor-pointer">
                  <Upload size={18} />
                  {uploading ? 'Upload...' : 'Upload PDF'}
                  <input
                    type="file"
                    accept="application/pdf"
                    onChange={handleFileUpload}
                    disabled={uploading}
                    className="hidden"
                  />
                </label>
              )}
            </>
          )}
          {getStatusBadge(formData.status)}
        </div>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white rounded-xl border border-gray-200 p-6">
            <h3 className="text-lg font-semibold text-dark mb-4 flex items-center gap-2">
              <FileText size={20} className="text-blue-600" />
              Informations Générales
            </h3>

            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Fournisseur
                </label>
                <p className="text-dark font-medium">
                  {invoice?.supplier?.company_name || invoice?.supplier?.name || 'Non spécifié'}
                </p>
                {invoice?.supplier?.email && (
                  <p className="text-sm text-gray-500 mt-1">{invoice.supplier.email}</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  <Calendar size={16} className="inline mr-1" />
                  Date de facture
                </label>
                <p className="text-dark">
                  {invoice?.invoice_date ? new Date(invoice.invoice_date).toLocaleDateString('fr-FR') : '-'}
                </p>
                {invoice?.due_date && (
                  <p className="text-sm text-gray-500 mt-1">
                    Échéance: {new Date(invoice.due_date).toLocaleDateString('fr-FR')}
                  </p>
                )}
              </div>

              <div className="md:col-span-2">
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Titre
                </label>
                <p className="text-dark">{invoice?.title || '-'}</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl border border-gray-200 p-6">
            <h3 className="text-lg font-semibold text-dark mb-4 flex items-center gap-2">
              <Package size={20} className="text-green-600" />
              Articles ({items.length})
            </h3>

            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-bold text-gray-700 uppercase">Article</th>
                    <th className="px-4 py-3 text-right text-xs font-bold text-gray-700 uppercase">Qté</th>
                    <th className="px-4 py-3 text-right text-xs font-bold text-gray-700 uppercase">Prix Unit.</th>
                    <th className="px-4 py-3 text-right text-xs font-bold text-gray-700 uppercase">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {items.map((item) => (
                    <tr key={item.id}>
                      <td className="px-4 py-3">
                        <p className="font-medium text-dark">{item.product?.name || item.description}</p>
                      </td>
                      <td className="px-4 py-3 text-right text-dark">{parseFloat(item.quantity).toLocaleString()}</td>
                      <td className="px-4 py-3 text-right text-dark">
                        {parseFloat(item.unit_price).toLocaleString()} {currency}
                      </td>
                      <td className="px-4 py-3 text-right font-semibold text-dark">
                        {parseFloat(item.total_amount || (item.quantity * item.unit_price)).toLocaleString()} {currency}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <div className="space-y-6">
          <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-xl border border-blue-200 p-6">
            <h3 className="text-lg font-semibold text-blue-900 mb-4 flex items-center gap-2">
              <DollarSign size={20} />
              Montants
            </h3>

            <div className="space-y-3">
              <div className="flex justify-between items-center pb-3 border-b border-blue-200">
                <span className="text-blue-700">Sous-total</span>
                <span className="font-semibold text-blue-900">
                  {parseFloat(invoice?.subtotal || 0).toLocaleString()} {currency}
                </span>
              </div>

              {invoice?.tax_amount > 0 && (
                <div className="flex justify-between items-center pb-3 border-b border-blue-200">
                  <span className="text-blue-700">Taxes</span>
                  <span className="font-semibold text-blue-900">
                    {parseFloat(invoice.tax_amount).toLocaleString()} {currency}
                  </span>
                </div>
              )}

              <div className="flex justify-between items-center pt-2">
                <span className="text-lg font-bold text-blue-900">Total</span>
                <span className="text-2xl font-bold text-blue-900">
                  {parseFloat(invoice?.total_amount || 0).toLocaleString()} {currency}
                </span>
              </div>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="bg-white rounded-xl border border-gray-200 p-6 space-y-4">
            <h3 className="text-lg font-semibold text-dark mb-4">Gestion du Paiement</h3>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Statut
              </label>
              <select
                value={formData.status}
                onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary"
              >
                <option value="pending">En attente</option>
                <option value="paid">Payée</option>
                <option value="overdue">En retard</option>
                <option value="cancelled">Annulée</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Montant Payé ({currency})
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                max={invoice?.total_amount}
                value={formData.amount_paid}
                onChange={(e) => setFormData({ ...formData, amount_paid: e.target.value })}
                className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary"
              />
              <p className="text-xs text-gray-500 mt-1">
                Montant dû: {(parseFloat(invoice?.total_amount || 0) - parseFloat(formData.amount_paid)).toLocaleString()} {currency}
              </p>
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Notes
              </label>
              <textarea
                value={formData.notes}
                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                rows={4}
                className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary resize-none"
                placeholder="Notes internes sur cette facture..."
              />
            </div>

            <div className="flex gap-3 pt-4">
              <button
                type="submit"
                disabled={loading}
                className="flex-1 flex items-center justify-center gap-2 px-6 py-3 bg-primary text-white rounded-lg hover:bg-primary/90 transition-colors font-semibold disabled:opacity-50"
              >
                {loading ? (
                  <div className="animate-spin rounded-full h-5 w-5 border-2 border-white border-t-transparent" />
                ) : (
                  <>
                    <Save size={20} />
                    Enregistrer
                  </>
                )}
              </button>
            </div>
          </form>

          <div className="bg-blue-50 rounded-xl border border-blue-200 p-4">
            <div className="flex items-start gap-3">
              <FileText className="text-blue-600 flex-shrink-0 mt-0.5" size={20} />
              <div className="w-full">
                <p className="text-sm font-semibold text-blue-900 mb-1">
                  Document fournisseur
                </p>
                {documentUrl ? (
                  <div className="space-y-2">
                    <p className="text-xs text-blue-700 mb-2">
                      Un document PDF a été uploadé pour cette facture
                    </p>
                    <div className="flex flex-wrap gap-2">
                      <button
                        onClick={openDocument}
                        className="inline-flex items-center gap-2 px-3 py-1.5 bg-blue-600 text-white text-xs rounded-lg hover:bg-blue-700 transition-colors font-semibold"
                      >
                        <Eye size={14} />
                        Voir le PDF
                      </button>
                      <label className="inline-flex items-center gap-2 px-3 py-1.5 bg-green-600 text-white text-xs rounded-lg hover:bg-green-700 transition-colors cursor-pointer font-semibold">
                        <Upload size={14} />
                        Remplacer
                        <input
                          type="file"
                          accept="application/pdf"
                          onChange={handleFileUpload}
                          disabled={uploading}
                          className="hidden"
                        />
                      </label>
                      <button
                        onClick={handleDeleteDocument}
                        disabled={uploading}
                        className="inline-flex items-center gap-2 px-3 py-1.5 bg-red-600 text-white text-xs rounded-lg hover:bg-red-700 transition-colors font-semibold disabled:opacity-50"
                      >
                        <Trash2 size={14} />
                        Supprimer
                      </button>
                    </div>
                  </div>
                ) : (
                  <p className="text-xs text-blue-700">
                    Uploadez le PDF de la facture reçue du fournisseur
                  </p>
                )}
              </div>
            </div>
          </div>

          {invoice?.order_id && (
            <div className="bg-orange-50 rounded-xl border border-orange-200 p-4">
              <div className="flex items-start gap-3">
                <AlertCircle className="text-orange-600 flex-shrink-0 mt-0.5" size={20} />
                <div>
                  <p className="text-sm font-semibold text-orange-900 mb-1">
                    Facture générée automatiquement
                  </p>
                  <p className="text-xs text-orange-700">
                    Cette facture a été créée à partir d'une commande fournisseur
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {showPDFModal && documentUrl && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-6xl h-[90vh] flex flex-col">
            <div className="flex items-center justify-between p-4 border-b border-gray-200">
              <h3 className="text-lg font-bold text-dark flex items-center gap-2">
                <FileText size={20} className="text-blue-600" />
                Document de la facture {invoice?.invoice_number}
              </h3>
              <button
                onClick={() => setShowPDFModal(false)}
                className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
              >
                <X size={20} />
              </button>
            </div>

            <div className="flex-1 overflow-hidden">
              <iframe
                src={documentUrl}
                className="w-full h-full border-0"
                title="Aperçu du document"
              />
            </div>

            <div className="p-4 border-t border-gray-200 flex justify-between items-center bg-gray-50">
              <p className="text-sm text-gray-600">
                Document de la facture fournisseur
              </p>
              <div className="flex gap-3">
                <a
                  href={documentUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-semibold text-sm"
                >
                  Ouvrir dans un nouvel onglet
                </a>
                <button
                  onClick={() => setShowPDFModal(false)}
                  className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-100 transition-colors font-semibold text-sm"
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
