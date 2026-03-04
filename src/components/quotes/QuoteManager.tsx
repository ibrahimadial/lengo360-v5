import { useState, useEffect } from 'react';
import { Plus, Search, Filter } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import QuoteForm from './QuoteForm';
import QuoteList from './QuoteList';
import QuotePDFViewer from './QuotePDFViewer';
import SendQuoteModal from './SendQuoteModal';
import { useCompanyCurrency } from '../../hooks/useCompanyCurrency';

interface QuoteManagerProps {
  statusFilter?: string;
}

export default function QuoteManager({ statusFilter }: QuoteManagerProps) {
  const { currency } = useCompanyCurrency();
  const { user } = useAuth();
  const [quotes, setQuotes] = useState<any[]>([]);
  const [filteredQuotes, setFilteredQuotes] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [selectedQuote, setSelectedQuote] = useState<any>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [currentStatusFilter, setCurrentStatusFilter] = useState(statusFilter || 'all');
  const [viewingQuote, setViewingQuote] = useState<any>(null);
  const [sendingQuote, setSendingQuote] = useState<any>(null);
  const [companyName, setCompanyName] = useState('');
  const [companyEmail, setCompanyEmail] = useState('');

  useEffect(() => {
    fetchQuotes();
    fetchCompanyName();
  }, []);

  const fetchCompanyName = async () => {
    try {
      const { data: profileData } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user?.id)
        .maybeSingle();

      if (profileData?.company_id) {
        const { data: companyData } = await supabase
          .from('companies')
          .select('name, email')
          .eq('id', profileData.company_id)
          .maybeSingle();

        if (companyData) {
          setCompanyName(companyData.name);
          setCompanyEmail(companyData.email);
        }
      }
    } catch (error) {
      // Silent error
    }
  };

  useEffect(() => {
    setCurrentStatusFilter(statusFilter || 'all');
  }, [statusFilter]);

  useEffect(() => {
    filterQuotes();
  }, [searchTerm, currentStatusFilter, quotes]);

  const fetchQuotes = async () => {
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
        .from('quotes')
        .select(`
          *,
          customer:customers(id, name, company_name, type, email, phone, mobile)
        `)
        .eq('company_id', profileData.company_id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setQuotes(data || []);
    } catch (error) {
    } finally {
      setLoading(false);
    }
  };

  const filterQuotes = () => {
    let filtered = [...quotes];

    if (currentStatusFilter !== 'all') {
      if (currentStatusFilter === 'unsigned_closed') {
        filtered = filtered.filter(q => q.status === 'draft' || q.status === 'closed' || q.status === 'rejected');
      } else if (currentStatusFilter === 'signed_to_invoice') {
        filtered = filtered.filter(q => q.status === 'signed');
      } else if (currentStatusFilter === 'in_progress') {
        filtered = filtered.filter(q => q.status === 'signed' || q.status === 'sent');
      } else {
        filtered = filtered.filter(q => q.status === currentStatusFilter);
      }
    }

    if (searchTerm.trim()) {
      const term = searchTerm.toLowerCase();
      filtered = filtered.filter(quote =>
        quote.quote_number?.toLowerCase().includes(term) ||
        quote.title?.toLowerCase().includes(term) ||
        quote.customer?.name?.toLowerCase().includes(term) ||
        quote.customer?.company_name?.toLowerCase().includes(term)
      );
    }

    setFilteredQuotes(filtered);
  };

  const handleEdit = (quote: any) => {
    setSelectedQuote(quote);
    setShowForm(true);
  };

  const handleDelete = async (id: string) => {
    try {
      const { error } = await supabase
        .from('quotes')
        .delete()
        .eq('id', id);

      if (error) throw error;
      fetchQuotes();
    } catch (error) {
    }
  };

  const handleSendQuote = async (quote: any) => {
    try {
      const { error } = await supabase
        .from('quotes')
        .update({ status: 'sent' })
        .eq('id', quote.id);

      if (error) throw error;
      fetchQuotes();
    } catch (error: any) {
      alert(`Erreur lors de l'envoi du devis: ${error.message || 'Erreur inconnue'}`);
    }
  };

  const handleMarkAsSigned = async (quote: any) => {
    try {
      const { error } = await supabase
        .from('quotes')
        .update({
          status: 'signed',
          signed_date: new Date().toISOString().split('T')[0]
        })
        .eq('id', quote.id);

      if (error) throw error;
      fetchQuotes();
    } catch (error: any) {
      alert(`Erreur lors du marquage comme signé: ${error.message || 'Erreur inconnue'}`);
    }
  };

  const handleMarkAsRejected = async (quote: any) => {
    if (!confirm('Êtes-vous sûr de vouloir marquer ce devis comme refusé ?')) {
      return;
    }

    try {
      const { error } = await supabase
        .from('quotes')
        .update({ status: 'rejected' })
        .eq('id', quote.id);

      if (error) throw error;
      fetchQuotes();
    } catch (error: any) {
      alert(`Erreur lors du marquage comme refusé: ${error.message || 'Erreur inconnue'}`);
    }
  };

  const handleCloseForm = () => {
    setShowForm(false);
    setSelectedQuote(null);
  };

  const handleSave = () => {
    fetchQuotes();
    handleCloseForm();
  };

  const handleConvertToInvoice = async (quote: any) => {
    // Vérifier que le devis est bien signé
    if (quote.status !== 'signed') {
      alert('Le devis doit être signé avant d\'être transformé en facture.');
      return;
    }

    if (!confirm('Voulez-vous transformer ce devis en facture ?')) {
      return;
    }

    try {
      // Appeler la fonction RPC pour créer la facture
      const { data, error } = await supabase
        .rpc('convert_quote_to_invoice', { p_quote_id: quote.id });

      if (error) throw error;

      alert('Facture créée avec succès!');
      fetchQuotes();
    } catch (error: any) {
      alert('Erreur lors de la conversion en facture: ' + error.message);
    }
  };

  const handleSendByEmail = async (quote: any) => {
    if (!quote.customer?.email) {
      alert('Le client n\'a pas d\'adresse email.');
      return;
    }

    setSendingQuote(quote);
  };

  const handleActualSend = async (sendData: {
    to: string;
    cc: string[];
    bcc: string[];
    message: string;
    attachments: Array<{ filename: string; content: string; contentType: string }>;
  }) => {
    if (!sendingQuote) return;

    try {
      const { data: profileData } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user?.id)
        .maybeSingle();

      if (!profileData?.company_id) throw new Error('Entreprise non trouvée');

      const { data: { session } } = await supabase.auth.getSession();
      if (!session) throw new Error('Session non trouvée');

      const customerName = sendingQuote.customer.company_name || sendingQuote.customer.name || 'Cher client';

      const htmlContent = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
</head>
<body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Arial, sans-serif; background-color: #f5f5f5;">
  <table width="100%" cellpadding="0" cellspacing="0" style="max-width: 600px; margin: 40px auto; background-color: #ffffff; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 6px rgba(0,0,0,0.1);">
    <tr>
      <td style="background-color: #2362B0; padding: 40px 30px; text-align: center;">
        <h1 style="margin: 0; color: #ffffff; font-size: 28px; font-weight: 700;">Nouveau Devis</h1>
        <p style="margin: 10px 0 0 0; color: #ffffff; font-size: 16px; opacity: 0.9;">${companyName}</p>
      </td>
    </tr>
    <tr>
      <td style="padding: 40px 30px;">
        <div style="font-size: 16px; color: #555; line-height: 1.6; margin: 0 0 20px 0;">
          ${sendData.message}
        </div>

        <table width="100%" cellpadding="0" cellspacing="0" style="margin: 30px 0; border: 1px solid #e0e0e0; border-radius: 8px; overflow: hidden;">
          <tr style="background-color: #f9f9f9;">
            <td style="padding: 15px 20px; border-bottom: 1px solid #e0e0e0;">
              <strong style="color: #333; font-size: 14px;">Montant Total</strong>
            </td>
            <td style="padding: 15px 20px; text-align: right; border-bottom: 1px solid #e0e0e0;">
              <span style="font-size: 20px; font-weight: 700; color: #2362B0;">${formatCurrency(sendingQuote.total_amount, sendingQuote.currency)}</span>
            </td>
          </tr>
          <tr>
            <td style="padding: 15px 20px;">
              <strong style="color: #333; font-size: 14px;">Validité</strong>
            </td>
            <td style="padding: 15px 20px; text-align: right;">
              <span style="font-size: 16px; color: #555;">${new Date(sendingQuote.valid_until).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}</span>
            </td>
          </tr>
        </table>

        <div style="text-align: center; margin: 40px 0 20px 0;">
          <a href="${import.meta.env.VITE_PUBLIC_URL || window.location.origin}/quote/${sendingQuote.id}" style="display: inline-block; padding: 14px 40px; background-color: #2362B0; color: #ffffff; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 16px; box-shadow: 0 4px 6px rgba(35, 98, 176, 0.3);">
            Consulter le devis
          </a>
        </div>

        <p style="margin: 30px 0 0 0; font-size: 14px; color: #888; line-height: 1.6;">
          Cordialement,<br>
          <strong style="color: #333;">${companyName}</strong>
        </p>
      </td>
    </tr>
    <tr>
      <td style="padding: 20px 30px; background-color: #f9f9f9; text-align: center; border-top: 1px solid #e0e0e0;">
        <p style="margin: 0; font-size: 12px; color: #555; line-height: 1.6;">
          Simplifiez la gestion de votre activité : créez, vous aussi, gratuitement votre compte entreprise sur <a href="${import.meta.env.VITE_PUBLIC_URL || window.location.origin}" style="color: #2362B0; text-decoration: none; font-weight: 600;">Lengo360</a>
        </p>
      </td>
    </tr>
  </table>
</body>
</html>`;

      // Préparer les destinataires
      const allRecipients = [sendData.to, ...sendData.cc, ...sendData.bcc].join(', ');

      const response = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/send-email`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          companyId: profileData.company_id,
          to: sendData.to,
          cc: sendData.cc,
          bcc: sendData.bcc,
          subject: `Devis ${sendingQuote.quote_number} - ${companyName}`,
          content: sendData.message,
          html: htmlContent,
          replyTo: companyEmail,
          source: 'manual',
          attachments: sendData.attachments.map(att => ({
            filename: att.filename,
            content: att.content,
            contentType: att.contentType,
            encoding: 'base64',
          }))
        }),
      });

      const result = await response.json();

      if (result.success) {
        alert('Devis envoyé par email avec succès !');
        await handleSendQuote(sendingQuote);
        setSendingQuote(null);
      } else {
        throw new Error(result.error || 'Erreur lors de l\'envoi');
      }
    } catch (error: any) {
      throw new Error(error.message || 'Erreur lors de l\'envoi de l\'email');
    }
  };

  const handleSendBySMS = async (quote: any) => {
    const phone = quote.customer?.mobile || quote.customer?.phone;

    if (!phone) {
      alert('Le client n\'a pas de numéro de téléphone.');
      return;
    }

    if (!confirm(`Envoyer le devis ${quote.quote_number} par SMS au ${phone} ?`)) {
      return;
    }

    try {
      const { data: profileData } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user?.id)
        .maybeSingle();

      if (!profileData?.company_id) throw new Error('Entreprise non trouvée');

      const { data: companyData } = await supabase
        .from('companies')
        .select('name')
        .eq('id', profileData.company_id)
        .maybeSingle();

      const { data: { session } } = await supabase.auth.getSession();
      if (!session) throw new Error('Session non trouvée');

      const customerName = quote.customer.company_name || quote.customer.name || 'Client';
      const quoteLink = `${window.location.origin}/quote/${quote.id}`;
      const message = `Bonjour ${customerName},\nVotre devis n° ${quote.quote_number} est disponible via ce lien : ${quoteLink}`;

      const response = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/send-quick-sms`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          phone: phone,
          message: message,
          company_id: profileData.company_id
        }),
      });

      const result = await response.json();

      if (result.success) {
        alert('Devis envoyé par SMS avec succès !');
        await handleSendQuote(quote);
      } else {
        throw new Error(result.error || 'Erreur lors de l\'envoi');
      }
    } catch (error: any) {
      alert('Erreur lors de l\'envoi du SMS: ' + error.message);
    }
  };

  const formatCurrency = (amount: any, currencyCode?: string) => {
    const numAmount = parseFloat(amount) || 0;
    return `${numAmount.toLocaleString()} ${currencyCode || currency}`;
  };

  const getPageTitle = () => {
    switch (currentStatusFilter) {
      case 'all':
        return 'Tous les Devis';
      case 'unsigned_closed':
        return 'Non signés (Fermé)';
      case 'in_progress':
        return 'En cours';
      case 'signed_to_invoice':
        return 'Signé (à facturer)';
      default:
        return 'Mes Devis';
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
      {!showForm ? (
        <>
          <div className="flex items-center justify-between">
            <h1 className="text-3xl font-black text-dark">{getPageTitle()}</h1>
            <button
              onClick={() => setShowForm(true)}
              className="flex items-center gap-2 px-6 py-2.5 bg-primary text-white rounded-lg hover:bg-primary/90 transition-colors font-semibold"
            >
              <Plus size={20} />
              Nouveau Devis
            </button>
          </div>

          <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
                <input
                  type="text"
                  placeholder="Rechercher un devis..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary"
                />
              </div>
            </div>

            <div className="sm:w-64">
              <div className="relative">
                <Filter className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
                <select
                  value={currentStatusFilter}
                  onChange={(e) => setCurrentStatusFilter(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary appearance-none bg-white"
                >
                  <option value="all">Tous les devis</option>
                  <option value="unsigned_closed">Non signés (Fermé)</option>
                  <option value="in_progress">En cours</option>
                  <option value="signed_to_invoice">Signé (à facturer)</option>
                  <option value="invoiced">Facturés</option>
                </select>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg p-4 border border-gray-200">
            <div className="flex items-center justify-between">
              <p className="text-sm text-gray-600">
                <span className="font-semibold text-dark">{filteredQuotes.length}</span> devis
                {searchTerm && ` trouvé(s) pour "${searchTerm}"`}
              </p>
              {filteredQuotes.length > 0 && (
                <div className="flex items-center gap-4 text-sm">
                  <div>
                    <span className="text-gray-600">Total: </span>
                    <span className="font-bold text-primary">
                      {filteredQuotes.reduce((sum, q) => sum + parseFloat(q.total_amount), 0).toLocaleString()} {currency}
                    </span>
                  </div>
                </div>
              )}
            </div>
          </div>

          <QuoteList
            quotes={filteredQuotes}
            onEdit={handleEdit}
            onDelete={handleDelete}
            onView={(quote) => setViewingQuote(quote)}
            onConvertToInvoice={handleConvertToInvoice}
            onSendQuote={handleSendQuote}
            onMarkAsSigned={handleMarkAsSigned}
            onMarkAsRejected={handleMarkAsRejected}
            onSendByEmail={handleSendByEmail}
            onSendBySMS={handleSendBySMS}
          />

          {viewingQuote && (
            <QuotePDFViewer
              quote={viewingQuote}
              onClose={() => setViewingQuote(null)}
              onAccept={() => handleConvertToInvoice(viewingQuote)}
            />
          )}

          {sendingQuote && (
            <SendQuoteModal
              quote={sendingQuote}
              companyName={companyName}
              onClose={() => setSendingQuote(null)}
              onSend={handleActualSend}
            />
          )}
        </>
      ) : (
        <QuoteForm
          quote={selectedQuote}
          onClose={handleCloseForm}
          onSave={handleSave}
        />
      )}
    </div>
  );
}
