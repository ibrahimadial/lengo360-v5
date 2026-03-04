import { useEffect, useState } from 'react';
import { Loader2, FileText, Download, AlertCircle, CheckCircle, Calendar, Building, User, Package, Eye } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { formatCurrency } from '../utils/formatCurrency';
import { generateOrderPDF } from '../utils/orderPDFGenerator';
import { blobToBase64 } from '../utils/imageToBase64';

interface Order {
  id: string;
  order_number: string;
  order_date: string;
  delivery_date?: string;
  status: string;
  total_amount: number;
  company_id: string;
  customer_id?: string;
  supplier_id?: string;
  items: any[];
  notes?: string;
  order_type: 'supplier' | 'customer' | 'internal';
  delivery_method?: string;
}

interface Company {
  name: string;
  logo_url?: string;
  address?: string;
  phone?: string;
  email?: string;
  country?: string;
}

interface CompanySettings {
  currency?: string;
  tax_id?: string;
  vat_number?: string;
  website?: string;
  company_name?: string;
}

interface Customer {
  name: string;
  company_name?: string;
  email?: string;
  phone?: string;
  address?: string;
  city?: string;
  country?: string;
}

interface Supplier {
  name: string;
  company_name?: string;
  email?: string;
  phone?: string;
  address?: string;
  city?: string;
  country?: string;
}

export default function PublicOrder() {
  const [order, setOrder] = useState<Order | null>(null);
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [supplier, setSupplier] = useState<Supplier | null>(null);
  const [company, setCompany] = useState<Company | null>(null);
  const [companySettings, setCompanySettings] = useState<CompanySettings | null>(null);
  const [linkInfo, setLinkInfo] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [logoUrl, setLogoUrl] = useState<string>('');
  const [logoDimensions, setLogoDimensions] = useState<{ width: number; height: number } | undefined>();
  const [stampUrl, setStampUrl] = useState<string>('');
  const [stampDimensions, setStampDimensions] = useState<{ width: number; height: number } | undefined>();

  const accessToken = window.location.pathname.split('/').pop();

  useEffect(() => {
    loadOrderData();
  }, [accessToken]);

  const loadOrderData = async () => {
    try {
      setLoading(true);
      setError(null);

      if (!accessToken) {
        setError('Lien invalide');
        return;
      }

      // Récupérer les informations du lien d'accès
      const { data: linkData, error: linkError } = await supabase
        .from('order_access_links')
        .select('*')
        .eq('access_token', accessToken)
        .maybeSingle();

      if (linkError || !linkData) {
        setError('Lien invalide ou introuvable');
        return;
      }

      // Vérifier si le lien est expiré
      if (new Date(linkData.expires_at) < new Date()) {
        setError('Ce lien a expiré. Veuillez contacter l\'émetteur pour obtenir un nouveau lien.');
        return;
      }

      setLinkInfo(linkData);

      // Incrémenter le compteur de vues
      await supabase.rpc('increment_order_link_views', { token: accessToken });

      // Charger les données de la commande
      const { data: orderData, error: orderError } = await supabase
        .from('orders')
        .select(`
          *,
          items:order_items(
            id,
            name,
            description,
            quantity,
            unit_price,
            tax_rate,
            discount_rate,
            total,
            order_index
          )
        `)
        .eq('id', linkData.order_id)
        .order('order_index', { foreignTable: 'order_items', ascending: true })
        .maybeSingle();

      if (orderError || !orderData) {
        setError('Commande introuvable');
        return;
      }

      setOrder(orderData);

      // Charger les informations de l'entreprise
      const [
        { data: companyData },
        { data: settingsData }
      ] = await Promise.all([
        supabase
          .from('companies')
          .select('*')
          .eq('id', orderData.company_id)
          .maybeSingle(),
        supabase
          .from('company_settings')
          .select('*')
          .eq('company_id', orderData.company_id)
          .maybeSingle()
      ]);

      setCompany(companyData);
      setCompanySettings(settingsData);

      // Charger client ou fournisseur selon le type
      if (orderData.order_type === 'customer' && orderData.customer_id) {
        const { data: customerData } = await supabase
          .from('customers')
          .select('*')
          .eq('id', orderData.customer_id)
          .maybeSingle();
        setCustomer(customerData);
      } else if (orderData.order_type === 'supplier' && orderData.supplier_id) {
        const { data: supplierData } = await supabase
          .from('suppliers')
          .select('*')
          .eq('id', orderData.supplier_id)
          .maybeSingle();
        setSupplier(supplierData);
      }

      // Charger le logo depuis le storage Supabase
      if (settingsData?.logo_path) {
                try {
          const { data: logoData, error: logoError } = await supabase
            .storage
            .from('company-assets')
            .download(settingsData.logo_path);

          if (logoData && !logoError) {
            const base64Logo = await blobToBase64(logoData);
            const img = new Image();
            img.onload = () => {
                            setLogoUrl(base64Logo);
              setLogoDimensions({ width: img.width, height: img.height });
            };
            img.src = base64Logo;
          } else {
                      }
        } catch (error) {
                  }
      } else if (companyData?.logo_url) {
                try {
          const img = new Image();
          img.crossOrigin = 'anonymous';
          img.onload = () => {
            const canvas = document.createElement('canvas');
            canvas.width = img.width;
            canvas.height = img.height;
            const ctx = canvas.getContext('2d');
            if (ctx) {
              ctx.drawImage(img, 0, 0);
              setLogoUrl(canvas.toDataURL('image/png'));
              setLogoDimensions({ width: img.width, height: img.height });
            }
          };
          img.src = companyData.logo_url;
        } catch (error) {
                  }
      }

      // Charger le cachet depuis le storage Supabase
      if (settingsData?.stamp_path) {
                try {
          const { data: stampData, error: stampError } = await supabase
            .storage
            .from('company-assets')
            .download(settingsData.stamp_path);

          if (stampData && !stampError) {
            const base64Stamp = await blobToBase64(stampData);
            const img = new Image();
            img.onload = () => {
                            setStampUrl(base64Stamp);
              setStampDimensions({ width: img.width, height: img.height });
            };
            img.onerror = (error) => {
                          };
            img.src = base64Stamp;
          } else {
                      }
        } catch (error) {
                  }
      } else if (settingsData?.stamp_url) {
                try {
          const img = new Image();
          img.crossOrigin = 'anonymous';
          img.onload = () => {
                        const canvas = document.createElement('canvas');
            canvas.width = img.width;
            canvas.height = img.height;
            const ctx = canvas.getContext('2d');
            if (ctx) {
              ctx.drawImage(img, 0, 0);
              const dataUrl = canvas.toDataURL('image/png');
                            setStampUrl(dataUrl);
              setStampDimensions({ width: img.width, height: img.height });
            }
          };
          img.onerror = (error) => {
                      };
          img.src = settingsData.stamp_url;
        } catch (error) {
                  }
      } else {
              }
    } catch (err) {
      setError('Erreur lors du chargement de la commande');
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadPDF = async () => {
    if (!order || !company) return;

    setDownloading(true);
    try {
      
      const doc = generateOrderPDF({
        order,
        companyInfo: company,
        companySettings,
        entityInfo: order.order_type === 'supplier' ? supplier : customer,
        orderItems: order.items || [],
        logoUrl,
        logoDimensions,
        stampUrl,
        stampDimensions
      });

      doc.save(`Bon-Commande-${order.order_number}.pdf`);
    } catch (err) {
            alert('Erreur lors de la génération du PDF');
    } finally {
      setDownloading(false);
    }
  };

  const getStatusText = (status: string) => {
    const statusMap: Record<string, string> = {
      draft: 'Brouillon',
      pending: 'En attente',
      confirmed: 'Confirmée',
      processing: 'En traitement',
      shipped: 'Expédiée',
      delivered: 'Livrée',
      cancelled: 'Annulée',
      archived: 'Archivée'
    };
    return statusMap[status] || status;
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-12 h-12 text-blue-600 animate-spin mx-auto mb-4" />
          <p className="text-gray-600">Chargement du bon de commande...</p>
        </div>
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center p-4">
        <div className="bg-white rounded-lg shadow-lg p-8 max-w-md w-full text-center">
          <AlertCircle className="w-16 h-16 text-red-500 mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Erreur</h2>
          <p className="text-gray-600 mb-6">{error || 'Bon de commande introuvable'}</p>
          <a
            href="/"
            className="inline-block px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            Retour à l'accueil
          </a>
        </div>
      </div>
    );
  }

  const expiresAt = linkInfo ? new Date(linkInfo.expires_at) : null;
  const daysRemaining = expiresAt ? Math.ceil((expiresAt.getTime() - Date.now()) / (1000 * 60 * 60 * 24)) : 0;

  return (
    <div className="min-h-screen bg-gray-100">
      <div className="max-w-7xl mx-auto px-4 py-8">
        {/* En-tête avec info d'expiration */}
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Eye className="w-5 h-5 text-blue-600" />
            <div>
              <p className="text-sm font-semibold text-blue-900">
                Lien d'accès sécurisé
              </p>
              <p className="text-xs text-blue-700">
                {daysRemaining > 0 ? (
                  <>Expire dans {daysRemaining} jour{daysRemaining > 1 ? 's' : ''}</>
                ) : (
                  <>Expire aujourd'hui</>
                )}
                {linkInfo && (
                  <> • {linkInfo.views_count || 0} vue{linkInfo.views_count > 1 ? 's' : ''}</>
                )}
              </p>
            </div>
          </div>
          <button
            onClick={handleDownloadPDF}
            disabled={downloading}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors disabled:opacity-50"
          >
            <Download className="w-4 h-4" />
            {downloading ? 'Téléchargement...' : 'Télécharger PDF'}
          </button>
        </div>

        {/* Contenu de la commande */}
        <div className="bg-white rounded-lg shadow-lg overflow-hidden">
          <div className="bg-[#2362B0] px-8 py-6 flex items-center justify-between text-white">
            <div>
              <h1 className="text-3xl font-bold mb-1">Bon de Commande</h1>
              <p className="text-blue-100">N° {order.order_number}</p>
            </div>
            <FileText className="w-12 h-12 text-white opacity-80" />
          </div>

          <div className="p-8">
            <div className="grid lg:grid-cols-3 gap-8 mb-8">
              <div className="lg:col-span-2">
                {/* Informations entreprise et destinataire */}
                <div className="grid md:grid-cols-2 gap-6 mb-8">
                  <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-xl p-6 border-2 border-blue-200">
                    <h3 className="text-xs font-bold text-blue-800 uppercase tracking-wider mb-4">
                      {order.order_type === 'customer' ? 'VENDEUR' : 'ACHETEUR'}
                    </h3>
                    <div className="space-y-2">
                      <p className="font-bold text-gray-900 text-lg">
                        {companySettings?.company_name || company?.name}
                      </p>
                      {(companySettings?.address || company?.address) && (
                        <p className="text-gray-700 text-sm">
                          <span className="font-semibold">Adresse:</span> {companySettings?.address || company?.address}
                        </p>
                      )}
                      {companySettings?.tax_id && (
                        <p className="text-gray-700 text-sm">
                          <span className="font-semibold">NIF:</span> {companySettings.tax_id}
                        </p>
                      )}
                      {(companySettings?.phone || company?.phone) && (
                        <p className="text-gray-700 text-sm">
                          <span className="font-semibold">Téléphone:</span> {companySettings?.phone || company?.phone}
                        </p>
                      )}
                      {(companySettings?.email || company?.email) && (
                        <p className="text-gray-700 text-sm">
                          <span className="font-semibold">Email:</span> {companySettings?.email || company?.email}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="bg-gradient-to-br from-gray-50 to-gray-100 rounded-xl p-6 border-2 border-gray-200">
                    <h3 className="text-xs font-bold text-gray-700 uppercase tracking-wider mb-4">
                      {order.order_type === 'customer' ? 'CLIENT' : 'FOURNISSEUR'}
                    </h3>
                    <div className="space-y-2">
                      {customer && (
                        <>
                          <p className="font-bold text-gray-900 text-lg">
                            {customer.company_name || customer.name}
                          </p>
                          {customer.address && (
                            <p className="text-gray-700 text-sm">
                              <span className="font-semibold">Adresse:</span> {customer.address}
                            </p>
                          )}
                          {customer.email && (
                            <p className="text-gray-700 text-sm">
                              <span className="font-semibold">Email:</span> {customer.email}
                            </p>
                          )}
                          {customer.phone && (
                            <p className="text-gray-700 text-sm">
                              <span className="font-semibold">Téléphone:</span> {customer.phone}
                            </p>
                          )}
                        </>
                      )}
                      {supplier && (
                        <>
                          <p className="font-bold text-gray-900 text-lg">
                            {supplier.company_name || supplier.name}
                          </p>
                          {supplier.address && (
                            <p className="text-gray-700 text-sm">
                              <span className="font-semibold">Adresse:</span> {supplier.address}
                            </p>
                          )}
                          {supplier.email && (
                            <p className="text-gray-700 text-sm">
                              <span className="font-semibold">Email:</span> {supplier.email}
                            </p>
                          )}
                          {supplier.phone && (
                            <p className="text-gray-700 text-sm">
                              <span className="font-semibold">Téléphone:</span> {supplier.phone}
                            </p>
                          )}
                        </>
                      )}
                    </div>
                  </div>
                </div>

                {/* Articles */}
                <div className="mb-8">
                  <h3 className="text-lg font-bold text-gray-900 mb-4">Articles</h3>
                  <div className="overflow-hidden rounded-lg border border-gray-200">
                    <table className="w-full">
                      <thead>
                        <tr className="bg-[#2362B0] text-white">
                          <th className="px-4 py-3 text-left font-semibold">Description</th>
                          <th className="px-4 py-3 text-center font-semibold">Qté</th>
                          <th className="px-4 py-3 text-right font-semibold">P.U.</th>
                          <th className="px-4 py-3 text-right font-semibold">Total</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-200 bg-white">
                        {order.items && order.items.length > 0 ? (
                          order.items.map((item: any, index: number) => (
                            <tr key={index} className="hover:bg-gray-50">
                              <td className="px-4 py-4 text-sm text-gray-900">
                                <div className="font-semibold">{item.name}</div>
                                {item.description && (
                                  <div className="text-xs text-gray-500 mt-1">{item.description}</div>
                                )}
                              </td>
                              <td className="px-4 py-4 text-sm text-gray-600 text-center">
                                {item.quantity}
                              </td>
                              <td className="px-4 py-4 text-sm text-gray-600 text-right">
                                {formatCurrency(item.unit_price)}
                              </td>
                              <td className="px-4 py-4 text-sm font-semibold text-gray-900 text-right">
                                {formatCurrency(item.total)}
                              </td>
                            </tr>
                          ))
                        ) : (
                          <tr>
                            <td colSpan={4} className="px-4 py-8 text-center text-gray-500">
                              Aucun article dans cette commande
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Informations supplémentaires */}
                <div className="flex items-center justify-between text-sm text-gray-600">
                  <div>
                    <p className="mb-1">
                      <span className="font-semibold">Date de commande:</span>{' '}
                      {new Date(order.order_date).toLocaleDateString('fr-FR')}
                    </p>
                    {order.delivery_date && (
                      <p>
                        <span className="font-semibold">Date de livraison:</span>{' '}
                        {new Date(order.delivery_date).toLocaleDateString('fr-FR')}
                      </p>
                    )}
                  </div>
                </div>
              </div>

              {/* Récapitulatif */}
              <div className="space-y-4">
                {/* Carte Total - Mise en avant */}
                <div className="bg-gradient-to-br from-blue-600 to-blue-700 rounded-2xl p-6 shadow-xl border border-blue-500">
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex-1 pr-3">
                      <p className="text-blue-100 text-xs font-semibold uppercase tracking-wider mb-2">
                        Montant Total
                      </p>
                      <div className="flex items-baseline">
                        <span className="text-2xl md:text-3xl font-bold text-white whitespace-nowrap">
                          {formatCurrency(order.total_amount)}
                        </span>
                      </div>
                    </div>
                    <div className="bg-blue-500 bg-opacity-40 p-3 rounded-xl flex-shrink-0">
                      <Package className="w-6 h-6 text-white" />
                    </div>
                  </div>
                  <div className="h-px bg-blue-400 bg-opacity-30 my-3"></div>
                  <p className="text-blue-100 text-xs">
                    Commande N° <span className="font-semibold">{order.order_number}</span>
                  </p>
                </div>

                {/* Carte Statut */}
                <div className="bg-white rounded-xl p-5 shadow-md border border-gray-200 hover:shadow-lg transition-shadow">
                  <div className="flex items-center gap-3 mb-3">
                    <div className="bg-gradient-to-br from-green-100 to-green-200 p-2.5 rounded-lg">
                      <CheckCircle className="w-5 h-5 text-green-700" />
                    </div>
                    <h4 className="text-xs font-bold text-gray-500 uppercase tracking-wider">
                      Statut de la commande
                    </h4>
                  </div>
                  <p className="text-lg font-bold text-gray-900 ml-11">
                    {getStatusText(order.status)}
                  </p>
                </div>

                {/* Carte Date de livraison */}
                {order.delivery_date && (
                  <div className="bg-white rounded-xl p-5 shadow-md border border-gray-200 hover:shadow-lg transition-shadow">
                    <div className="flex items-center gap-3 mb-3">
                      <div className="bg-gradient-to-br from-orange-100 to-orange-200 p-2.5 rounded-lg">
                        <Calendar className="w-5 h-5 text-orange-700" />
                      </div>
                      <h4 className="text-xs font-bold text-gray-500 uppercase tracking-wider">
                        Date de livraison
                      </h4>
                    </div>
                    <p className="text-lg font-bold text-gray-900 ml-11">
                      {new Date(order.delivery_date).toLocaleDateString('fr-FR', {
                        day: 'numeric',
                        month: 'long',
                        year: 'numeric'
                      })}
                    </p>
                  </div>
                )}

                {/* Carte Mode de livraison */}
                {order.delivery_method && (
                  <div className="bg-white rounded-xl p-5 shadow-md border border-gray-200 hover:shadow-lg transition-shadow">
                    <div className="flex items-center gap-3 mb-3">
                      <div className="bg-gradient-to-br from-purple-100 to-purple-200 p-2.5 rounded-lg">
                        <Package className="w-5 h-5 text-purple-700" />
                      </div>
                      <h4 className="text-xs font-bold text-gray-500 uppercase tracking-wider">
                        Mode de livraison
                      </h4>
                    </div>
                    <p className="text-lg font-bold text-gray-900 ml-11">
                      {order.delivery_method}
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        <div className="text-center mt-6 text-sm text-gray-600">
          Propulsé par{' '}
          <a href="/" className="text-blue-600 hover:text-blue-700 font-semibold">
            Lengo360
          </a>
        </div>
      </div>
    </div>
  );
}
