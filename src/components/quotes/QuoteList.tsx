import { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { FileText, Calendar, User, DollarSign, Edit2, Trash2, Eye, CheckCircle, XCircle, Clock, Send, Receipt, ChevronLeft, ChevronRight, CheckCheck, Mail, MessageSquare, MoreVertical } from 'lucide-react';
import { formatCurrency } from '../../utils/formatCurrency';

interface QuoteListProps {
  quotes: any[];
  onEdit: (quote: any) => void;
  onDelete: (id: string) => void;
  onView?: (quote: any) => void;
  onConvertToInvoice?: (quote: any) => void;
  onSendQuote?: (quote: any) => void;
  onMarkAsSigned?: (quote: any) => void;
  onMarkAsRejected?: (quote: any) => void;
  onSendByEmail?: (quote: any) => void;
  onSendBySMS?: (quote: any) => void;
}

const statusConfig = {
  draft: {
    label: 'Brouillon',
    color: 'bg-gray-100 text-gray-700',
    icon: FileText
  },
  sent: {
    label: 'En attente',
    color: 'bg-orange-100 text-orange-700',
    icon: Clock
  },
  signed: {
    label: 'Signé',
    color: 'bg-green-100 text-green-700',
    icon: CheckCircle
  },
  rejected: {
    label: 'Refusé',
    color: 'bg-red-100 text-red-700',
    icon: XCircle
  },
  invoiced: {
    label: 'Facturé',
    color: 'bg-purple-100 text-purple-700',
    icon: DollarSign
  },
  closed: {
    label: 'Fermé',
    color: 'bg-gray-100 text-gray-600',
    icon: XCircle
  }
};

export default function QuoteList({ quotes, onEdit, onDelete, onView, onConvertToInvoice, onSendQuote, onMarkAsSigned, onMarkAsRejected, onSendByEmail, onSendBySMS }: QuoteListProps) {
  const [currentPage, setCurrentPage] = useState(1);
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [menuPosition, setMenuPosition] = useState<{ top: number; left: number } | null>(null);
  const buttonRefs = useRef<{ [key: string]: HTMLButtonElement | null }>({});
  const itemsPerPage = 10;

  if (quotes.length === 0) {
    return (
      <div className="bg-white rounded-2xl shadow-lg border border-gray-200 p-12 text-center">
        <FileText size={64} className="mx-auto text-gray-300 mb-4" />
        <h3 className="text-xl font-bold text-gray-700 mb-2">Aucun devis</h3>
        <p className="text-gray-500">Commencez par créer votre premier devis</p>
      </div>
    );
  }

  const totalPages = Math.ceil(quotes.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const currentQuotes = quotes.slice(startIndex, endIndex);

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl shadow-lg border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto" style={{ overflowY: 'visible' }}>
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">N° Devis</th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Client</th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Date</th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Validité</th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Statut</th>
                <th className="px-6 py-4 text-right text-xs font-semibold text-gray-600 uppercase tracking-wider">Montant TTC</th>
                <th className="px-6 py-4 text-center text-xs font-semibold text-gray-600 uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {currentQuotes.map((quote) => {
                const status = statusConfig[quote.status as keyof typeof statusConfig] || statusConfig.draft;
                const StatusIcon = status.icon;
                const isExpired = quote.valid_until && new Date(quote.valid_until) < new Date() && quote.status !== 'signed' && quote.status !== 'invoiced';

                return (
                  <tr key={quote.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-6 py-4">
                      <div>
                        <p className="text-sm font-semibold text-gray-900">{quote.quote_number}</p>
                        <p className="text-xs text-gray-500 truncate max-w-xs">{quote.title}</p>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        <User size={16} className="text-gray-400" />
                        <span className="text-sm text-gray-900">
                          {quote.customer?.company_name || quote.customer?.name || 'N/A'}
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        <Calendar size={16} className="text-gray-400" />
                        <span className="text-sm text-gray-900">
                          {new Date(quote.issue_date).toLocaleDateString('fr-FR')}
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        <Clock size={16} className="text-gray-400" />
                        <span className="text-sm text-gray-900">
                          {quote.valid_until ? new Date(quote.valid_until).toLocaleDateString('fr-FR') : 'N/A'}
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex flex-col gap-1">
                        <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold w-fit ${status.color}`}>
                          <StatusIcon size={12} />
                          {status.label}
                        </span>
                        {isExpired && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-orange-100 text-orange-700 rounded-full text-xs font-semibold w-fit">
                            <Clock size={12} />
                            Expiré
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <p className="text-sm font-bold text-primary">
                        {formatCurrency(quote.total_amount, quote.currency)}
                      </p>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex justify-center">
                        <button
                          ref={(el) => { buttonRefs.current[quote.id] = el; }}
                          onClick={(e) => {
                            if (openMenuId === quote.id) {
                              setOpenMenuId(null);
                              setMenuPosition(null);
                            } else {
                              const rect = e.currentTarget.getBoundingClientRect();
                              setMenuPosition({
                                top: rect.bottom + window.scrollY + 5,
                                left: rect.left + window.scrollX - 150
                              });
                              setOpenMenuId(quote.id);
                            }
                          }}
                          className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                          title="Actions"
                        >
                          <MoreVertical size={18} className="text-gray-600" />
                        </button>

                        {openMenuId === quote.id && menuPosition && createPortal(
                          <>
                            <div
                              className="fixed inset-0 z-[9998]"
                              onClick={() => {
                                setOpenMenuId(null);
                                setMenuPosition(null);
                              }}
                            />
                            <div
                              className="fixed z-[9999] bg-white rounded-lg shadow-xl border border-gray-200 py-1 min-w-[180px]"
                              style={{
                                top: `${menuPosition.top}px`,
                                left: `${menuPosition.left}px`
                              }}
                            >
                              {onView && (
                                <button
                                  onClick={() => {
                                    onView(quote);
                                    setOpenMenuId(null);
                                    setMenuPosition(null);
                                  }}
                                  className="w-full px-4 py-2 text-left text-sm hover:bg-gray-50 flex items-center gap-2"
                                >
                                  <Eye size={16} className="text-gray-400" />
                                  <span>Voir</span>
                                </button>
                              )}

                              {onSendByEmail && quote.status !== 'invoiced' && quote.status !== 'rejected' && quote.customer?.email && (
                                <button
                                  onClick={() => {
                                    onSendByEmail(quote);
                                    setOpenMenuId(null);
                                    setMenuPosition(null);
                                  }}
                                  className="w-full px-4 py-2 text-left text-sm hover:bg-gray-50 flex items-center gap-2"
                                >
                                  <Mail size={16} className="text-blue-600" />
                                  <span>Envoyer par email</span>
                                </button>
                              )}

                              {onSendBySMS && quote.status !== 'invoiced' && quote.status !== 'rejected' && (quote.customer?.phone || quote.customer?.mobile) && (
                                <button
                                  onClick={() => {
                                    onSendBySMS(quote);
                                    setOpenMenuId(null);
                                    setMenuPosition(null);
                                  }}
                                  className="w-full px-4 py-2 text-left text-sm hover:bg-gray-50 flex items-center gap-2"
                                >
                                  <MessageSquare size={16} className="text-green-600" />
                                  <span>Envoyer par SMS</span>
                                </button>
                              )}

                              {onSendQuote && quote.status === 'draft' && (
                                <button
                                  onClick={() => {
                                    onSendQuote(quote);
                                    setOpenMenuId(null);
                                    setMenuPosition(null);
                                  }}
                                  className="w-full px-4 py-2 text-left text-sm hover:bg-gray-50 flex items-center gap-2"
                                >
                                  <Send size={16} className="text-blue-600" />
                                  <span>Envoyer le devis</span>
                                </button>
                              )}

                              {onMarkAsSigned && quote.status === 'sent' && (
                                <button
                                  onClick={() => {
                                    onMarkAsSigned(quote);
                                    setOpenMenuId(null);
                                    setMenuPosition(null);
                                  }}
                                  className="w-full px-4 py-2 text-left text-sm hover:bg-gray-50 flex items-center gap-2"
                                >
                                  <CheckCircle size={16} className="text-green-600" />
                                  <span>Marquer comme signé</span>
                                </button>
                              )}

                              {onMarkAsRejected && (quote.status === 'draft' || quote.status === 'sent') && (
                                <button
                                  onClick={() => {
                                    onMarkAsRejected(quote);
                                    setOpenMenuId(null);
                                    setMenuPosition(null);
                                  }}
                                  className="w-full px-4 py-2 text-left text-sm hover:bg-gray-50 flex items-center gap-2"
                                >
                                  <XCircle size={16} className="text-red-600" />
                                  <span>Marquer comme refusé</span>
                                </button>
                              )}

                              {onConvertToInvoice && quote.status === 'signed' && quote.status !== 'invoiced' && (
                                <button
                                  onClick={() => {
                                    onConvertToInvoice(quote);
                                    setOpenMenuId(null);
                                    setMenuPosition(null);
                                  }}
                                  className="w-full px-4 py-2 text-left text-sm hover:bg-gray-50 flex items-center gap-2"
                                >
                                  <Receipt size={16} className="text-purple-600" />
                                  <span>Créer la facture</span>
                                </button>
                              )}

                              {quote.status !== 'invoiced' && (
                                <>
                                  <div className="h-px bg-gray-200 my-1" />
                                  <button
                                    onClick={() => {
                                      onEdit(quote);
                                      setOpenMenuId(null);
                                    setMenuPosition(null);
                                    }}
                                    className="w-full px-4 py-2 text-left text-sm hover:bg-gray-50 flex items-center gap-2"
                                  >
                                    <Edit2 size={16} className="text-blue-600" />
                                    <span>Modifier</span>
                                  </button>
                                  <button
                                    onClick={() => {
                                      if (confirm('Êtes-vous sûr de vouloir supprimer ce devis ?')) {
                                        onDelete(quote.id);
                                        setOpenMenuId(null);
                                    setMenuPosition(null);
                                      }
                                    }}
                                    className="w-full px-4 py-2 text-left text-sm hover:bg-gray-50 flex items-center gap-2"
                                  >
                                    <Trash2 size={16} className="text-red-600" />
                                    <span>Supprimer</span>
                                  </button>
                                </>
                              )}
                            </div>
                          </>,
                          document.body
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-between bg-white rounded-xl shadow-lg border border-gray-200 px-6 py-4">
          <div className="text-sm text-gray-600">
            Affichage de <span className="font-semibold">{startIndex + 1}</span> à <span className="font-semibold">{Math.min(endIndex, quotes.length)}</span> sur <span className="font-semibold">{quotes.length}</span> devis
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
              disabled={currentPage === 1}
              className="p-2 rounded-lg border border-gray-300 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              <ChevronLeft size={20} className="text-gray-600" />
            </button>
            <div className="flex gap-1">
              {Array.from({ length: totalPages }, (_, i) => i + 1).map(page => (
                <button
                  key={page}
                  onClick={() => setCurrentPage(page)}
                  className={`px-4 py-2 rounded-lg font-semibold transition-colors ${
                    page === currentPage
                      ? 'bg-primary text-white'
                      : 'border border-gray-300 text-gray-700 hover:bg-gray-50'
                  }`}
                >
                  {page}
                </button>
              ))}
            </div>
            <button
              onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
              disabled={currentPage === totalPages}
              className="p-2 rounded-lg border border-gray-300 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              <ChevronRight size={20} className="text-gray-600" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
