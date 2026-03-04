import { useState, useRef, useEffect, Fragment } from 'react';
import { ShoppingCart, Calendar, User, DollarSign, Edit2, Trash2, Package, Truck, CheckCircle, XCircle, Clock, Eye, FileText, Download, MoreVertical, ChevronUp } from 'lucide-react';
import OrderPDFViewer from './OrderPDFViewer';

interface OrderListProps {
  orders: any[];
  onEdit: (order: any) => void;
  onDelete: (id: string) => void;
  onStatusChange: (orderId: string, newStatus: string) => void;
  onPaymentStatusChange?: (orderId: string, newPaymentStatus: string) => void;
}

const statusConfig: Record<string, { label: string; color: string; bgColor: string; icon: any }> = {
  draft: { label: 'Brouillon', color: 'text-gray-700', bgColor: 'bg-gray-100', icon: Package },
  pending: { label: 'En attente', color: 'text-yellow-700', bgColor: 'bg-yellow-100', icon: Clock },
  confirmed: { label: 'Confirmée', color: 'text-blue-700', bgColor: 'bg-blue-100', icon: CheckCircle },
  processing: { label: 'En traitement', color: 'text-purple-700', bgColor: 'bg-purple-100', icon: Package },
  shipped: { label: 'Expédiée', color: 'text-indigo-700', bgColor: 'bg-indigo-100', icon: Truck },
  delivered: { label: 'Livrée', color: 'text-green-700', bgColor: 'bg-green-100', icon: CheckCircle },
  cancelled: { label: 'Annulée', color: 'text-red-700', bgColor: 'bg-red-100', icon: XCircle },
  archived: { label: 'Archivée', color: 'text-gray-600', bgColor: 'bg-gray-100', icon: Package }
};

const paymentStatusConfig: Record<string, { label: string; color: string }> = {
  unpaid: { label: 'Non payé', color: 'bg-red-50 text-red-700 border-red-200' },
  partial: { label: 'Partiellement payé', color: 'bg-orange-50 text-orange-700 border-orange-200' },
  paid: { label: 'Payé', color: 'bg-green-50 text-green-700 border-green-200' }
};

export default function OrderList({ orders, onEdit, onDelete, onStatusChange, onPaymentStatusChange }: OrderListProps) {
  const [expandedRow, setExpandedRow] = useState<string | null>(null);
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [menuPosition, setMenuPosition] = useState<{ top: number; left: number } | null>(null);
  const [openStatusMenuId, setOpenStatusMenuId] = useState<string | null>(null);
  const [statusMenuPosition, setStatusMenuPosition] = useState<{ top: number; left: number } | null>(null);
  const [openPaymentMenuId, setOpenPaymentMenuId] = useState<string | null>(null);
  const [paymentMenuPosition, setPaymentMenuPosition] = useState<{ top: number; left: number } | null>(null);
  const [selectedOrderForPDF, setSelectedOrderForPDF] = useState<any | null>(null);
  const [purchaseOrderPreview, setPurchaseOrderPreview] = useState<{ url: string; filename: string } | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const statusMenuRef = useRef<HTMLDivElement>(null);
  const paymentMenuRef = useRef<HTMLDivElement>(null);
  const buttonRefs = useRef<{ [key: string]: HTMLButtonElement | null }>({});
  const statusButtonRefs = useRef<{ [key: string]: HTMLSpanElement | null }>({});
  const paymentButtonRefs = useRef<{ [key: string]: HTMLSpanElement | null }>({});

  // Calculer la position du menu
  const handleMenuOpen = (orderId: string) => {
    const button = buttonRefs.current[orderId];
    if (button) {
      const rect = button.getBoundingClientRect();
      const menuWidth = 240; // Largeur du menu
      const menuHeight = 280; // Hauteur approximative du menu

      // Position par défaut : en dessous et aligné à droite du bouton
      let top = rect.bottom + window.scrollY + 4;
      let left = rect.right + window.scrollX - menuWidth;

      // Vérifier si le menu dépasse à droite de l'écran
      if (left < 10) {
        left = rect.left + window.scrollX;
      }

      // Vérifier si le menu dépasse à droite de l'écran
      if (left + menuWidth > window.innerWidth - 10) {
        left = window.innerWidth - menuWidth - 10;
      }

      // Vérifier si le menu dépasse en bas de l'écran
      if (rect.bottom + menuHeight > window.innerHeight) {
        // Afficher au-dessus du bouton
        top = rect.top + window.scrollY - menuHeight - 4;
      }

      setMenuPosition({ top, left });
      setOpenMenuId(orderId);
    }
  };

  // Calculer la position du menu statut
  const handleStatusMenuOpen = (orderId: string) => {
    const button = statusButtonRefs.current[orderId];
    if (button) {
      const rect = button.getBoundingClientRect();
      const menuHeight = 480; // Hauteur approximative du menu (8 statuts + titre)
      const menuWidth = 280;

      // Position par défaut : en haut au-dessus du bouton
      let top = rect.top + window.scrollY - menuHeight - 4;
      let left = rect.left + window.scrollX;

      // Si le menu dépasse en haut, l'afficher en dessous
      if (top < 10) {
        top = rect.bottom + window.scrollY + 4;
      }

      // Vérifier si le menu dépasse à gauche de l'écran
      if (left < 10) {
        left = 10;
      }

      // Vérifier si le menu dépasse à droite de l'écran
      if (left + menuWidth > window.innerWidth - 10) {
        left = window.innerWidth - menuWidth - 10;
      }

      setStatusMenuPosition({ top, left });
      setOpenStatusMenuId(orderId);
    }
  };

  // Calculer la position du menu statut de paiement
  const handlePaymentMenuOpen = (orderId: string) => {
    const button = paymentButtonRefs.current[orderId];
    if (button) {
      const rect = button.getBoundingClientRect();
      const menuHeight = 240; // Hauteur approximative du menu (3 statuts + titre)
      const menuWidth = 280;

      // Position par défaut : en haut au-dessus du bouton
      let top = rect.top + window.scrollY - menuHeight - 4;
      let left = rect.left + window.scrollX;

      // Si le menu dépasse en haut, l'afficher en dessous
      if (top < 10) {
        top = rect.bottom + window.scrollY + 4;
      }

      // Vérifier si le menu dépasse à gauche de l'écran
      if (left < 10) {
        left = 10;
      }

      // Vérifier si le menu dépasse à droite de l'écran
      if (left + menuWidth > window.innerWidth - 10) {
        left = window.innerWidth - menuWidth - 10;
      }

      setPaymentMenuPosition({ top, left });
      setOpenPaymentMenuId(orderId);
    }
  };

  // Fermer les menus quand on clique à l'extérieur
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      // Gérer le menu principal
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        const clickedButton = Object.values(buttonRefs.current).some(
          (button) => button && button.contains(event.target as Node)
        );
        if (!clickedButton) {
          setOpenMenuId(null);
          setMenuPosition(null);
        }
      }

      // Gérer le menu de statut
      if (statusMenuRef.current && !statusMenuRef.current.contains(event.target as Node)) {
        const clickedStatusButton = Object.values(statusButtonRefs.current).some(
          (button) => button && button.contains(event.target as Node)
        );
        if (!clickedStatusButton) {
          setOpenStatusMenuId(null);
          setStatusMenuPosition(null);
        }
      }

      // Gérer le menu de statut de paiement
      if (paymentMenuRef.current && !paymentMenuRef.current.contains(event.target as Node)) {
        const clickedPaymentButton = Object.values(paymentButtonRefs.current).some(
          (button) => button && button.contains(event.target as Node)
        );
        if (!clickedPaymentButton) {
          setOpenPaymentMenuId(null);
          setPaymentMenuPosition(null);
        }
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  if (orders.length === 0) {
    return (
      <div className="relative bg-gradient-to-br from-white via-gray-50 to-white rounded-3xl shadow-lg border border-gray-200 p-20 text-center overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_120%,rgba(120,119,198,0.05),rgba(255,255,255,0))]"></div>
        <div className="relative max-w-md mx-auto">
          <div className="relative mb-8">
            <div className="w-28 h-28 bg-gradient-to-br from-blue-100 to-blue-50 rounded-full flex items-center justify-center mx-auto shadow-xl">
              <ShoppingCart size={48} className="text-blue-400" />
            </div>
            <div className="absolute -top-2 -right-2 w-20 h-20 bg-blue-200/30 rounded-full blur-2xl"></div>
            <div className="absolute -bottom-2 -left-2 w-24 h-24 bg-blue-300/20 rounded-full blur-3xl"></div>
          </div>
          <h3 className="text-3xl font-black text-gray-800 mb-3" style={{ fontFamily: 'system-ui, -apple-system, sans-serif' }}>
            Aucune commande trouvée
          </h3>
          <p className="text-gray-600 text-lg" style={{ fontFamily: 'system-ui, -apple-system, sans-serif' }}>
            Commencez par créer votre première commande pour voir vos données ici
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl shadow-lg border border-gray-200 overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full" style={{ fontFamily: 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif' }}>
          <thead>
            <tr className="bg-[#2362B0] border-b-4 border-[#1d4e8f]">
              <th className="px-4 py-5 text-left text-xs font-bold text-white uppercase tracking-wider w-44">
                <span>N° Commande</span>
              </th>
              <th className="px-6 py-5 text-left text-xs font-bold text-white uppercase tracking-wider">
                <div className="flex items-center gap-2">
                  <User size={16} className="opacity-80" />
                  <span>Client</span>
                </div>
              </th>
              <th className="px-6 py-5 text-left text-xs font-bold text-white uppercase tracking-wider">
                <div className="flex items-center gap-2">
                  <Calendar size={16} className="opacity-80" />
                  <span>Date</span>
                </div>
              </th>
              <th className="px-6 py-5 text-left text-xs font-bold text-white uppercase tracking-wider">
                Statut
              </th>
              <th className="px-6 py-5 text-left text-xs font-bold text-white uppercase tracking-wider">
                <div className="flex items-center gap-2">
                  <DollarSign size={16} className="opacity-80" />
                  <span>Paiement</span>
                </div>
              </th>
              <th className="px-6 py-5 text-right text-xs font-bold text-white uppercase tracking-wider">
                Montant TTC
              </th>
              <th className="px-6 py-5 text-center text-xs font-bold text-white uppercase tracking-wider">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {orders.map((order, index) => {
              const status = statusConfig[order.status] || statusConfig.draft;
              const paymentStatus = paymentStatusConfig[order.payment_status] || paymentStatusConfig.unpaid;
              const StatusIcon = status.icon;
              const isExpanded = expandedRow === order.id;

              return (
                <Fragment key={order.id}>
                  <tr className={`${index % 2 === 0 ? 'bg-white' : 'bg-gray-50/50'} hover:bg-blue-50/40 transition-all duration-200 hover:shadow-md`}>
                    <td className="px-4 py-5">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-sm text-gray-900">
                            {order.order_number}
                          </span>
                          {order.purchase_order_file && (
                            <button
                              onClick={() => setPurchaseOrderPreview({ url: order.purchase_order_file, filename: order.purchase_order_filename || 'Bon de commande' })}
                              className="inline-flex items-center gap-1 px-2 py-1 bg-gradient-to-r from-blue-100 to-blue-50 text-blue-700 rounded-lg text-xs font-semibold shadow-sm hover:from-blue-200 hover:to-blue-100 hover:shadow-md transition-all duration-200 cursor-pointer"
                              title="Cliquer pour voir l'aperçu du bon de commande"
                            >
                              <FileText size={12} />
                            </button>
                          )}
                        </div>
                        <div className="text-xs text-gray-600 font-medium mt-0.5">
                          {order.order_type === 'internal' ? '🛒 Client' : '📦 Fournisseur'}
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-5">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-gray-100 to-gray-50 flex items-center justify-center flex-shrink-0">
                          <User size={16} className="text-gray-600" />
                        </div>
                        <div className="min-w-0">
                          <div className="text-sm font-bold text-gray-900 truncate">
                            {order.customer?.company_name || order.customer?.name || order.supplier?.company_name || order.supplier?.name || 'N/A'}
                          </div>
                          {order.title && (
                            <div className="text-xs text-gray-600 truncate mt-0.5">
                              {order.title}
                            </div>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-5">
                      <div className="inline-flex items-center gap-2 px-3 py-2 bg-gray-100 rounded-lg">
                        <Calendar size={16} className="text-gray-600" />
                        <span className="text-sm font-semibold text-gray-900">
                          {new Date(order.order_date).toLocaleDateString('fr-FR')}
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-5">
                      <span
                        ref={(el) => (statusButtonRefs.current[order.id] = el)}
                        onClick={() => handleStatusMenuOpen(order.id)}
                        className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold border-2 ${status.bgColor} ${status.color} border-transparent cursor-pointer hover:shadow-lg hover:scale-105 hover:-translate-y-0.5 transition-all duration-200`}
                        title="Cliquez pour changer le statut"
                      >
                        <StatusIcon size={14} />
                        <span>{status.label}</span>
                        <ChevronUp size={13} className="opacity-70" />
                      </span>
                    </td>
                    <td className="px-6 py-5">
                      <span
                        ref={(el) => (paymentButtonRefs.current[order.id] = el)}
                        onClick={() => onPaymentStatusChange && handlePaymentMenuOpen(order.id)}
                        className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold border-2 ${paymentStatus.color} shadow-sm ${
                          onPaymentStatusChange ? 'cursor-pointer hover:shadow-lg hover:scale-105 hover:-translate-y-0.5 transition-all duration-200' : ''
                        }`}
                        title={onPaymentStatusChange ? "Cliquez pour changer le statut de paiement" : ""}
                      >
                        <DollarSign size={13} />
                        {paymentStatus.label}
                        {onPaymentStatusChange && <ChevronUp size={13} className="opacity-70" />}
                      </span>
                    </td>
                    <td className="px-6 py-5 text-right">
                      <div className="text-sm font-bold text-gray-900">
                        {parseFloat(order.total_amount).toLocaleString()} {order.currency}
                      </div>
                    </td>
                    <td className="px-6 py-5">
                      <div className="flex items-center justify-center">
                        <button
                          ref={(el) => (buttonRefs.current[order.id] = el)}
                          onClick={() => handleMenuOpen(order.id)}
                          className="p-2.5 hover:bg-blue-100 rounded-xl transition-all duration-200 hover:shadow-md hover:scale-110 group"
                          title="Actions"
                        >
                          <MoreVertical size={20} className="text-gray-600 group-hover:text-blue-600 transition-colors" />
                        </button>
                      </div>
                    </td>
                  </tr>
                  {isExpanded && (
                    <tr className="bg-gradient-to-br from-blue-50/30 via-white to-blue-50/30">
                      <td colSpan={7} className="px-6 py-6">
                        <div className="space-y-5 animate-in fade-in duration-300">
                          {order.description && (
                            <div className="bg-white rounded-xl p-4 border border-gray-200 shadow-sm">
                              <h4 className="text-xs font-bold text-gray-700 mb-2 uppercase tracking-wider flex items-center gap-2">
                                <div className="w-1 h-4 bg-blue-600 rounded-full"></div>
                                Description
                              </h4>
                              <p className="text-sm text-gray-700 leading-relaxed">{order.description}</p>
                            </div>
                          )}

                          {order.purchase_order_file && (
                            <div className="bg-gradient-to-r from-blue-50 to-blue-100/50 border-2 border-blue-300 rounded-xl p-4 shadow-md">
                              <div className="flex items-center justify-between">
                                <div className="flex items-center gap-3">
                                  <div className="w-12 h-12 bg-blue-600 rounded-xl flex items-center justify-center shadow-lg shadow-blue-600/30">
                                    <FileText size={22} className="text-white" />
                                  </div>
                                  <div>
                                    <h4 className="text-xs font-bold text-blue-900 uppercase tracking-wider">Bon de commande client</h4>
                                    <p className="text-sm text-blue-700 mt-1 font-semibold">{order.purchase_order_filename}</p>
                                  </div>
                                </div>
                                <div className="flex items-center gap-2">
                                  <button
                                    onClick={() => setPurchaseOrderPreview({ url: order.purchase_order_file, filename: order.purchase_order_filename || 'Bon de commande' })}
                                    className="flex items-center gap-2 px-5 py-2.5 bg-white text-blue-600 border-2 border-blue-600 rounded-xl hover:bg-blue-50 transition-all duration-200 text-sm font-bold shadow-lg hover:shadow-xl hover:-translate-y-0.5"
                                  >
                                    <Eye size={16} />
                                    <span>Aperçu</span>
                                  </button>
                                  <a
                                    href={order.purchase_order_file}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="flex items-center gap-2 px-5 py-2.5 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition-all duration-200 text-sm font-bold shadow-lg shadow-blue-600/40 hover:shadow-xl hover:-translate-y-0.5"
                                  >
                                    <Download size={16} />
                                    <span>Télécharger</span>
                                  </a>
                                </div>
                              </div>
                            </div>
                          )}

                          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            {order.expected_delivery_date && (
                              <div className="bg-white rounded-xl p-4 border-2 border-gray-200 shadow-sm hover:shadow-md transition-all duration-200 hover:border-blue-300">
                                <div className="flex items-center gap-2 mb-2">
                                  <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center">
                                    <Truck size={16} className="text-blue-600" />
                                  </div>
                                  <span className="text-xs font-bold text-gray-700 uppercase tracking-wider">Livraison prévue</span>
                                </div>
                                <div className="text-sm font-bold text-gray-900">
                                  {new Date(order.expected_delivery_date).toLocaleDateString('fr-FR')}
                                </div>
                              </div>
                            )}

                            {order.tracking_number && (
                              <div className="bg-white rounded-xl p-4 border-2 border-gray-200 shadow-sm hover:shadow-md transition-all duration-200 hover:border-blue-300">
                                <div className="flex items-center gap-2 mb-2">
                                  <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center">
                                    <Package size={16} className="text-blue-600" />
                                  </div>
                                  <span className="text-xs font-bold text-gray-700 uppercase tracking-wider">Numéro de suivi</span>
                                </div>
                                <div className="text-sm font-bold text-blue-600">
                                  {order.tracking_number}
                                </div>
                              </div>
                            )}

                            {parseFloat(order.shipping_cost) > 0 && (
                              <div className="bg-white rounded-xl p-4 border-2 border-gray-200 shadow-sm hover:shadow-md transition-all duration-200 hover:border-blue-300">
                                <div className="flex items-center gap-2 mb-2">
                                  <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center">
                                    <Truck size={16} className="text-blue-600" />
                                  </div>
                                  <span className="text-xs font-bold text-gray-700 uppercase tracking-wider">Frais de livraison</span>
                                </div>
                                <div className="text-sm font-bold text-gray-900">
                                  {parseFloat(order.shipping_cost).toLocaleString()} {order.currency}
                                </div>
                              </div>
                            )}

                            <div className="bg-white rounded-xl p-4 border-2 border-gray-200 shadow-sm hover:shadow-md transition-all duration-200 hover:border-blue-300">
                              <div className="flex items-center gap-2 mb-2">
                                <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center">
                                  <DollarSign size={16} className="text-blue-600" />
                                </div>
                                <span className="text-xs font-bold text-gray-700 uppercase tracking-wider">TVA</span>
                              </div>
                              <div className="text-sm font-bold text-gray-900">
                                {parseFloat(order.tax_amount).toLocaleString()} {order.currency}
                              </div>
                            </div>
                          </div>
                        </div>
                      </td>
                    </tr>
                  )}
                </Fragment>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Menu dropdown en position fixed */}
      {openMenuId && menuPosition && (
        <div
          ref={menuRef}
          className="fixed bg-white rounded-xl shadow-2xl border-2 border-gray-200 py-2 max-h-[400px] overflow-y-auto animate-in fade-in zoom-in duration-200"
          style={{
            top: `${menuPosition.top}px`,
            left: `${menuPosition.left}px`,
            width: '240px',
            zIndex: 9999
          }}
        >
          {(() => {
            const order = orders.find(o => o.id === openMenuId);
            const isExpanded = expandedRow === openMenuId;
            return order ? (
              <>
                <button
                  onClick={() => {
                    setExpandedRow(isExpanded ? null : order.id);
                    setOpenMenuId(null);
                    setMenuPosition(null);
                  }}
                  className="w-full px-4 py-3 text-left text-sm text-gray-700 hover:bg-gradient-to-r hover:from-gray-50 hover:to-gray-100 flex items-center gap-3 transition-all duration-200 rounded-lg mx-1 font-medium group"
                >
                  <Eye size={18} className="text-gray-500 group-hover:text-gray-700" />
                  <span>{isExpanded ? 'Masquer détails' : 'Voir détails'}</span>
                </button>
                <button
                  onClick={() => {
                    setSelectedOrderForPDF(order);
                    setOpenMenuId(null);
                    setMenuPosition(null);
                  }}
                  className="w-full px-4 py-3 text-left text-sm text-gray-700 hover:bg-gradient-to-r hover:from-green-50 hover:to-green-100 flex items-center gap-3 transition-all duration-200 rounded-lg mx-1 font-medium group"
                >
                  <FileText size={18} className="text-green-600 group-hover:text-green-700" />
                  <span className="group-hover:text-green-700">Voir le PDF</span>
                </button>
                <div className="border-t border-gray-200 my-2"></div>
                <button
                  onClick={() => {
                    onEdit(order);
                    setOpenMenuId(null);
                    setMenuPosition(null);
                  }}
                  className="w-full px-4 py-3 text-left text-sm text-gray-700 hover:bg-gradient-to-r hover:from-blue-50 hover:to-blue-100 flex items-center gap-3 transition-all duration-200 rounded-lg mx-1 font-medium group"
                >
                  <Edit2 size={18} className="text-blue-600 group-hover:text-blue-700" />
                  <span className="group-hover:text-blue-700">Modifier</span>
                </button>
                <div className="border-t border-gray-200 my-2"></div>
                <button
                  onClick={() => {
                    if (confirm('Êtes-vous sûr de vouloir supprimer cette commande ?')) {
                      onDelete(order.id);
                      setOpenMenuId(null);
                      setMenuPosition(null);
                    }
                  }}
                  className="w-full px-4 py-3 text-left text-sm text-red-600 hover:bg-gradient-to-r hover:from-red-50 hover:to-red-100 flex items-center gap-3 transition-all duration-200 rounded-lg mx-1 font-bold group"
                >
                  <Trash2 size={18} className="group-hover:text-red-700" />
                  <span className="group-hover:text-red-700">Supprimer</span>
                </button>
              </>
            ) : null;
          })()}
        </div>
      )}

      {/* Menu dropdown de statut en position fixed */}
      {openStatusMenuId && statusMenuPosition && (
        <div
          ref={statusMenuRef}
          className="fixed bg-white rounded-xl shadow-2xl border-2 border-gray-200 py-2 max-h-[450px] overflow-y-auto animate-in fade-in zoom-in duration-200"
          style={{
            top: `${statusMenuPosition.top}px`,
            left: `${statusMenuPosition.left}px`,
            minWidth: '230px',
            maxWidth: '280px',
            zIndex: 9999
          }}
        >
          {(() => {
            const order = orders.find(o => o.id === openStatusMenuId);
            return order ? (
              <>
                <div className="px-4 py-3 mb-2">
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 bg-blue-600 rounded-full animate-pulse"></div>
                    <h3 className="text-xs font-black text-gray-700 uppercase tracking-wider">Changer le statut</h3>
                  </div>
                </div>
                <div className="px-2 space-y-1">
                  {Object.entries(statusConfig).map(([statusKey, config]) => {
                    const StatusIcon = config.icon;
                    const isCurrent = order.status === statusKey;

                    return (
                      <button
                        key={statusKey}
                        onClick={() => {
                          if (!isCurrent) {
                            onStatusChange(order.id, statusKey);
                            setOpenStatusMenuId(null);
                            setStatusMenuPosition(null);
                          }
                        }}
                        disabled={isCurrent}
                        className={`w-full px-4 py-3 text-left text-sm flex items-center gap-3 transition-all duration-200 rounded-lg font-medium ${
                          isCurrent
                            ? 'bg-gradient-to-r from-gray-100 to-gray-50 text-gray-500 cursor-not-allowed'
                            : `text-gray-700 hover:${config.bgColor} hover:${config.color} cursor-pointer hover:shadow-md hover:scale-105 hover:-translate-y-0.5`
                        }`}
                      >
                        <StatusIcon size={18} className={isCurrent ? 'text-gray-400' : config.color.replace('text-', 'text-')} />
                        <span className={isCurrent ? 'font-bold' : 'font-semibold'}>{config.label}</span>
                        {isCurrent && (
                          <CheckCircle size={16} className="ml-auto text-green-600 animate-pulse" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </>
            ) : null;
          })()}
        </div>
      )}

      {/* Menu dropdown de statut de paiement en position fixed */}
      {openPaymentMenuId && paymentMenuPosition && onPaymentStatusChange && (
        <div
          ref={paymentMenuRef}
          className="fixed bg-white rounded-xl shadow-2xl border-2 border-gray-200 py-2 max-h-[300px] overflow-y-auto animate-in fade-in zoom-in duration-200"
          style={{
            top: `${paymentMenuPosition.top}px`,
            left: `${paymentMenuPosition.left}px`,
            minWidth: '260px',
            maxWidth: '280px',
            zIndex: 9999
          }}
        >
          {(() => {
            const order = orders.find(o => o.id === openPaymentMenuId);
            return order ? (
              <>
                <div className="px-4 py-3 mb-2">
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 bg-green-600 rounded-full animate-pulse"></div>
                    <h3 className="text-xs font-black text-gray-700 uppercase tracking-wider">Statut de paiement</h3>
                  </div>
                </div>
                <div className="px-2 space-y-1">
                  {Object.entries(paymentStatusConfig).map(([statusKey, config]) => {
                    const isCurrent = order.payment_status === statusKey;

                    return (
                      <button
                        key={statusKey}
                        onClick={() => {
                          if (!isCurrent) {
                            onPaymentStatusChange(order.id, statusKey);
                            setOpenPaymentMenuId(null);
                            setPaymentMenuPosition(null);
                          }
                        }}
                        disabled={isCurrent}
                        className={`w-full px-4 py-3 text-left text-sm flex items-center gap-3 transition-all duration-200 rounded-lg font-medium ${
                          isCurrent
                            ? 'bg-gradient-to-r from-gray-100 to-gray-50 text-gray-500 cursor-not-allowed'
                            : `text-gray-700 hover:bg-gradient-to-r ${
                                statusKey === 'paid' ? 'hover:from-green-50 hover:to-green-100 hover:text-green-700' :
                                statusKey === 'partial' ? 'hover:from-orange-50 hover:to-orange-100 hover:text-orange-700' :
                                'hover:from-red-50 hover:to-red-100 hover:text-red-700'
                              } cursor-pointer hover:shadow-md hover:scale-105 hover:-translate-y-0.5`
                        }`}
                      >
                        <DollarSign size={18} className={
                          isCurrent ? 'text-gray-400' :
                          statusKey === 'paid' ? 'text-green-600' :
                          statusKey === 'partial' ? 'text-orange-600' :
                          'text-red-600'
                        } />
                        <span className={isCurrent ? 'font-bold' : 'font-semibold'}>{config.label}</span>
                        {isCurrent && (
                          <CheckCircle size={16} className="ml-auto text-green-600 animate-pulse" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </>
            ) : null;
          })()}
        </div>
      )}

      {selectedOrderForPDF && (
        <OrderPDFViewer
          order={selectedOrderForPDF}
          onClose={() => setSelectedOrderForPDF(null)}
        />
      )}

      {purchaseOrderPreview && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-6xl h-[90vh] flex flex-col overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 bg-gradient-to-r from-blue-50 to-blue-100">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center shadow-lg">
                  <FileText size={20} className="text-white" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-gray-900">Aperçu du bon de commande</h3>
                  <p className="text-sm text-gray-600">{purchaseOrderPreview.filename}</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <a
                  href={purchaseOrderPreview.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-all duration-200 text-sm font-semibold shadow-lg hover:shadow-xl hover:-translate-y-0.5"
                >
                  <Download size={16} />
                  <span>Télécharger</span>
                </a>
                <button
                  onClick={() => setPurchaseOrderPreview(null)}
                  className="flex items-center gap-2 px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition-all duration-200 text-sm font-semibold"
                >
                  <XCircle size={16} />
                  <span>Fermer</span>
                </button>
              </div>
            </div>
            <div className="flex-1 overflow-hidden bg-gray-50">
              <iframe
                src={purchaseOrderPreview.url}
                className="w-full h-full border-0"
                title="Aperçu du bon de commande"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
