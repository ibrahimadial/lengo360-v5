import { useState, useEffect } from 'react';
import { X, Save, Plus, Trash2, ShoppingCart, User, Calendar, DollarSign, MapPin, Truck, Upload, FileText, Download, Layers } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { useCompanyCurrency } from '../../hooks/useCompanyCurrency';
import { useCompanyModules } from '../../hooks/useCompanyModules';
import { useNumberInput } from '../../hooks/useNumberInput';

interface OrderItem {
  id?: string;
  item_type: 'product' | 'service';
  name: string;
  description: string;
  quantity: number;
  unit_price: number;
  tax_rate: number;
  discount_rate: number;
  total: number;
  order_index: number;
  is_custom?: boolean;
  product_id?: string;
}

interface OrderFormProps {
  order?: any;
  orderType: 'internal' | 'supplier';
  onClose: () => void;
  onSave: () => void;
}

export default function OrderForm({ order, orderType, onClose, onSave }: OrderFormProps) {
  const { user } = useAuth();
  const { currency: companyCurrency } = useCompanyCurrency();
  const { handleFocus } = useNumberInput();
  const { hasProducts, hasServices } = useCompanyModules();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [customers, setCustomers] = useState<any[]>([]);
  const [products, setProducts] = useState<any[]>([]);
  const [nextOrderNumber, setNextOrderNumber] = useState('');
  const [articleFilter, setArticleFilter] = useState<'simple' | 'composed'>('simple');
  const [uploadingFile, setUploadingFile] = useState(false);
  const [purchaseOrderFile, setPurchaseOrderFile] = useState<string>('');
  const [purchaseOrderFilename, setPurchaseOrderFilename] = useState<string>('');
  const [vatEnabled, setVatEnabled] = useState(true);

  const [formData, setFormData] = useState({
    customer_id: '',
    supplier_id: '',
    title: '',
    description: '',
    status: 'pending',
    order_date: new Date().toISOString().split('T')[0],
    expected_delivery_date: '',
    actual_delivery_date: '',
    currency: companyCurrency || 'GNF',
    payment_method: 'virement',
    payment_status: 'unpaid',
    shipping_address: '',
    shipping_city: '',
    shipping_country: 'Guinée',
    shipping_cost: 0,
    delivery_method: 'physical',
    notes: '',
    internal_notes: '',
    tracking_number: ''
  });

  const [items, setItems] = useState<OrderItem[]>([]);

  // Ne pas initialiser automatiquement un article vide
  // L'utilisateur doit cliquer sur "Ajouter un article" pour commencer

  useEffect(() => {
    if (companyCurrency && !order) {
      setFormData(prev => ({ ...prev, currency: companyCurrency }));
    }
  }, [companyCurrency, order]);

  useEffect(() => {
    fetchCustomers();
    fetchProducts();
    if (!order?.id) {
      generateNextOrderNumber();
      generateTrackingNumber();
    }
    if (order) {
      setFormData({
        customer_id: order.customer_id || '',
        supplier_id: order.supplier_id || '',
        title: order.title || '',
        description: order.description || '',
        status: order.status || 'pending',
        order_date: order.order_date || new Date().toISOString().split('T')[0],
        expected_delivery_date: order.expected_delivery_date || '',
        actual_delivery_date: order.actual_delivery_date || '',
        currency: order.currency || companyCurrency || 'GNF',
        payment_method: order.payment_method || 'virement',
        payment_status: order.payment_status || 'unpaid',
        shipping_address: order.shipping_address || '',
        shipping_city: order.shipping_city || '',
        shipping_country: order.shipping_country || 'Guinée',
        shipping_cost: order.shipping_cost || 0,
        delivery_method: order.delivery_method || 'physical',
        notes: order.notes || '',
        internal_notes: order.internal_notes || '',
        tracking_number: order.tracking_number || ''
      });
      setPurchaseOrderFile(order.purchase_order_file || '');
      setPurchaseOrderFilename(order.purchase_order_filename || '');
      fetchOrderItems(order.id);
    }
  }, [order]);

  const fetchCustomers = async () => {
    try {
      const { data: profileData } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user?.id)
        .maybeSingle();

      if (!profileData?.company_id) return;

      if (orderType === 'supplier') {
        // Pour les commandes fournisseur, récupérer depuis la table suppliers
        const { data, error } = await supabase
          .from('suppliers')
          .select('id, name, company_name, type')
          .eq('company_id', profileData.company_id)
          .order('name');

        if (error) throw error;
        setCustomers(data || []);
      } else {
        // Pour les commandes internes, récupérer depuis la table customers
        const { data, error } = await supabase
          .from('customers')
          .select('id, name, company_name, type, third_party_nature')
          .eq('company_id', profileData.company_id)
          .or('third_party_nature.eq.client,third_party_nature.eq.both,third_party_nature.eq.client_prospect')
          .order('name');

        if (error) throw error;
        setCustomers(data || []);
      }
    } catch (error) {
    }
  };

  const fetchProducts = async () => {
    try {
      
      const { data: profileData } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user?.id)
        .maybeSingle();

      if (!profileData?.company_id) {
        return;
      }

      const { data, error } = await supabase
        .from('products')
        .select('id, type, name, code, description, unit_price, tax_rate, unit, is_composed')
        .eq('company_id', profileData.company_id)
        .eq('is_active', true)
        .order('name');

      if (error) {
        throw error;
      }

      
      setProducts(data || []);
    } catch (error) {
          }
  };

  const fetchOrderItems = async (orderId: string) => {
    try {
      const { data, error } = await supabase
        .from('order_items')
        .select('*')
        .eq('order_id', orderId)
        .order('order_index', { ascending: true });

      if (error) throw error;
      if (data && data.length > 0) {
        setItems(data.map((item, index) => ({
          id: item.id,
          item_type: item.item_type || (item.product_id ? 'product' : 'service'),
          name: item.name || item.description,
          description: item.description || '',
          quantity: Number(item.quantity),
          unit_price: Number(item.unit_price),
          tax_rate: Number(item.tax_rate || 0),
          discount_rate: Number(item.discount_rate || 0),
          total: Number(item.total || item.amount),
          order_index: item.order_index !== undefined ? item.order_index : index,
          is_custom: !item.product_id,
          product_id: item.product_id || ''
        })));
      }
    } catch (error) {
    }
  };

  const generateNextOrderNumber = async () => {
    try {
      const { data: profileData } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user?.id)
        .maybeSingle();

      if (!profileData?.company_id) return;

      const { count } = await supabase
        .from('orders')
        .select('*', { count: 'exact', head: true })
        .eq('company_id', profileData.company_id)
        .eq('order_type', orderType);

      const year = new Date().getFullYear();
      const prefix = orderType === 'internal' ? 'CMD' : 'BCF';
      const number = `${prefix}${year}-${String((count || 0) + 1).padStart(5, '0')}`;
      setNextOrderNumber(number);
    } catch (error) {
    }
  };

  const generateTrackingNumber = () => {
    const timestamp = Date.now();
    const random = Math.floor(Math.random() * 10000).toString().padStart(4, '0');
    const prefix = orderType === 'internal' ? 'TRK' : 'TRKF';
    const trackingNum = `${prefix}-${timestamp}-${random}`;
    setFormData(prev => ({ ...prev, tracking_number: trackingNum }));
  };

  const calculateItemTotal = (item: OrderItem) => {
    const subtotal = item.quantity * item.unit_price;
    const discountAmount = (subtotal * item.discount_rate) / 100;
    const afterDiscount = subtotal - discountAmount;
    const taxAmount = vatEnabled ? (afterDiscount * item.tax_rate) / 100 : 0;
    return afterDiscount + taxAmount;
  };

  const updateItemTotal = (index: number, updatedItem: Partial<OrderItem>) => {
    const newItems = [...items];
    newItems[index] = { ...newItems[index], ...updatedItem };
    newItems[index].total = calculateItemTotal(newItems[index]);
    setItems(newItems);
  };

  const addItem = () => {
    const defaultType = hasServices() && !hasProducts() ? 'service' : 'product';
    setItems([
      ...items,
      {
        item_type: defaultType,
        name: '',
        description: '',
        quantity: 1,
        unit_price: 0,
        tax_rate: 18,
        discount_rate: 0,
        total: 0,
        order_index: items.length,
        is_custom: orderType === 'supplier', // Toujours en saisie libre pour fournisseur
        product_id: ''
      }
    ]);
  };

  const handleProductSelect = async (index: number, productId: string) => {
    const selectedProduct = products.find(p => p.id === productId);
    if (selectedProduct) {
      if (selectedProduct.is_composed) {
        try {
          const { data: serviceItems, error } = await supabase
            .from('service_items')
            .select(`
              id,
              quantity,
              unit_cost,
              product_id,
              products:product_id (
                id,
                name,
                description,
                unit_price,
                tax_rate,
                type
              )
            `)
            .eq('service_id', productId)
            .order('created_at');

          if (error) throw error;

          if (serviceItems && serviceItems.length > 0) {
            const newItems = [...items];
            newItems.splice(index, 1);

            const composedItems = serviceItems.map((serviceItem: any, idx: number) => {
              const product = serviceItem.products;
              const itemQuantity = serviceItem.quantity || 1;
              const itemPrice = product.unit_price || 0;

              return {
                item_type: product.type || selectedProduct.type,
                name: product.name,
                description: product.description || '',
                quantity: itemQuantity,
                unit_price: itemPrice,
                tax_rate: product.tax_rate || 18,
                discount_rate: 0,
                total: 0,
                order_index: index + idx,
                is_custom: false,
                product_id: product.id
              };
            });

            composedItems.forEach(composedItem => {
              composedItem.total = calculateItemTotal(composedItem);
            });

            newItems.splice(index, 0, ...composedItems);

            newItems.forEach((item, idx) => {
              item.order_index = idx;
            });

            setItems(newItems);
          } else {
            updateItemTotal(index, {
              product_id: productId,
              item_type: selectedProduct.type,
              name: selectedProduct.name,
              description: selectedProduct.description || '',
              unit_price: selectedProduct.unit_price || 0,
              tax_rate: selectedProduct.tax_rate || 18
            });
          }
        } catch (error) {
          updateItemTotal(index, {
            product_id: productId,
            item_type: selectedProduct.type,
            name: selectedProduct.name,
            description: selectedProduct.description || '',
            unit_price: selectedProduct.unit_price || 0,
            tax_rate: selectedProduct.tax_rate || 18
          });
        }
      } else {
        updateItemTotal(index, {
          product_id: productId,
          item_type: selectedProduct.type,
          name: selectedProduct.name,
          description: selectedProduct.description || '',
          unit_price: selectedProduct.unit_price || 0,
          tax_rate: selectedProduct.tax_rate || 18
        });
      }
    }
  };


  const removeItem = (index: number) => {
    if (items.length > 1) {
      setItems(items.filter((_, i) => i !== index));
    }
  };

  const calculateTotals = () => {
    const subtotal = items.reduce((sum, item) => {
      return sum + (item.quantity * item.unit_price - (item.quantity * item.unit_price * item.discount_rate / 100));
    }, 0);

    const taxAmount = vatEnabled ? items.reduce((sum, item) => {
      const afterDiscount = item.quantity * item.unit_price - (item.quantity * item.unit_price * item.discount_rate / 100);
      return sum + (afterDiscount * item.tax_rate / 100);
    }, 0) : 0;

    const discountAmount = items.reduce((sum, item) => {
      return sum + (item.quantity * item.unit_price * item.discount_rate / 100);
    }, 0);

    const total = subtotal + taxAmount + parseFloat(formData.shipping_cost.toString());

    return { subtotal, taxAmount, discountAmount, total };
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Vérifier le type de fichier (PDF, images, documents)
    const allowedTypes = ['application/pdf', 'image/jpeg', 'image/jpg', 'image/png', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'];
    if (!allowedTypes.includes(file.type)) {
      alert('Type de fichier non supporté. Veuillez uploader un PDF, une image (JPG, PNG) ou un document Word.');
      return;
    }

    // Vérifier la taille (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      alert('Le fichier est trop volumineux. Taille maximum : 5 MB');
      return;
    }

    setUploadingFile(true);
    try {
      const { data: profileData } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user?.id)
        .maybeSingle();

      if (!profileData?.company_id) {
        throw new Error('Company ID not found');
      }

      // Générer un nom de fichier unique
      const fileExt = file.name.split('.').pop();
      const fileName = `${profileData.company_id}/${Date.now()}-${Math.random().toString(36).substring(7)}.${fileExt}`;

      // Upload vers le bucket company-assets
      const { error: uploadError, data } = await supabase.storage
        .from('company-assets')
        .upload(fileName, file, {
          cacheControl: '3600',
          upsert: false
        });

      if (uploadError) throw uploadError;

      // Obtenir l'URL publique
      const { data: { publicUrl } } = supabase.storage
        .from('company-assets')
        .getPublicUrl(fileName);

      setPurchaseOrderFile(publicUrl);
      setPurchaseOrderFilename(file.name);

    } catch (error: any) {
      alert('Erreur lors de l\'upload du fichier : ' + error.message);
    } finally {
      setUploadingFile(false);
    }
  };

  const handleRemoveFile = async () => {
    if (!purchaseOrderFile) return;

    try {
      // Extraire le chemin du fichier de l'URL
      const url = new URL(purchaseOrderFile);
      const pathParts = url.pathname.split('/company-assets/');
      if (pathParts.length > 1) {
        const filePath = pathParts[1];

        // Supprimer le fichier du storage
        await supabase.storage
          .from('company-assets')
          .remove([filePath]);
      }

      setPurchaseOrderFile('');
      setPurchaseOrderFilename('');
    } catch (error) {
          }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      // Validation : vérifier qu'il y a au moins un item avec des données valides
      const validItems = items.filter(item =>
        item.name.trim() !== '' && item.quantity > 0 && item.unit_price >= 0
      );

      if (validItems.length === 0) {
        throw new Error('Veuillez ajouter au moins un article à la commande');
      }

      const { data: profileData } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user?.id)
        .maybeSingle();

      if (!profileData?.company_id) {
        throw new Error('Company ID not found');
      }

      const totals = calculateTotals();

      const orderData: any = {
        expected_delivery_date: formData.expected_delivery_date || null,
        actual_delivery_date: formData.actual_delivery_date || null,
        company_id: profileData.company_id,
        order_type: orderType,
        order_number: order?.order_number || nextOrderNumber,
        title: formData.title,
        description: formData.description,
        status: formData.status,
        order_date: formData.order_date,
        currency: formData.currency,
        payment_method: formData.payment_method,
        payment_status: formData.payment_status,
        shipping_address: formData.shipping_address,
        shipping_city: formData.shipping_city,
        shipping_country: formData.shipping_country,
        shipping_cost: formData.shipping_cost,
        delivery_method: formData.delivery_method,
        notes: formData.notes,
        internal_notes: formData.internal_notes,
        tracking_number: formData.tracking_number,
        subtotal: totals.subtotal,
        tax_amount: totals.taxAmount,
        discount_amount: totals.discountAmount,
        total_amount: totals.total,
        purchase_order_file: orderType === 'internal' ? (purchaseOrderFile || null) : null,
        purchase_order_filename: orderType === 'internal' ? (purchaseOrderFilename || null) : null,
        created_by: user?.id
      };

      // Ajouter customer_id ou supplier_id selon le type de commande
      if (orderType === 'internal') {
        orderData.customer_id = formData.customer_id || null;
      } else {
        orderData.supplier_id = formData.supplier_id || null;
      }

      let orderId = order?.id;

      if (order?.id) {
        const { error: updateError } = await supabase
          .from('orders')
          .update(orderData)
          .eq('id', order.id);

        if (updateError) throw updateError;

        await supabase
          .from('order_items')
          .delete()
          .eq('order_id', order.id);
      } else {
        const { data: newOrder, error: insertError } = await supabase
          .from('orders')
          .insert([orderData])
          .select()
          .single();

        if (insertError) throw insertError;
        orderId = newOrder.id;
      }

      const itemsToInsert = items.map((item, index) => ({
        order_id: orderId,
        item_type: item.item_type || 'product',
        name: item.name,
        product_id: item.product_id || null,
        description: item.description || '',
        quantity: item.quantity,
        unit_price: item.unit_price,
        tax_rate: item.tax_rate || 0,
        discount_rate: item.discount_rate || 0,
        amount: item.total,
        total: item.total,
        order_index: index
      }));

      const { error: itemsError } = await supabase
        .from('order_items')
        .insert(itemsToInsert);

      if (itemsError) throw itemsError;

      await onSave();
    } catch (err: any) {
      setError(err.message || 'Une erreur est survenue');
    } finally {
      setLoading(false);
    }
  };

  const totals = calculateTotals();

  return (
    <div className="bg-white rounded-2xl shadow-lg border border-gray-200">
      <div className="flex items-center justify-between p-6 border-b border-gray-200">
        <h2 className="text-2xl font-bold text-dark">
          {order ? 'Modifier la Commande' : orderType === 'internal' ? 'Nouvelle Commande Client' : 'Nouveau Bon de Commande Fournisseur'}
        </h2>
        <button
          onClick={onClose}
          className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
        >
          <X size={24} className="text-gray-600" />
        </button>
      </div>

      <form onSubmit={handleSubmit} className="p-6 space-y-8">
        {error && (
          <div className="p-4 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
            {error}
          </div>
        )}

        <div className="grid md:grid-cols-2 gap-6">
          <div>
            <h3 className="text-lg font-bold text-dark mb-4 flex items-center gap-2">
              <ShoppingCart size={20} className="text-primary" />
              Informations de la Commande
            </h3>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Numéro de commande
                </label>
                <input
                  type="text"
                  value={order?.order_number || nextOrderNumber}
                  disabled
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-lg bg-gray-50 text-gray-500"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  {orderType === 'internal' ? 'Client *' : 'Fournisseur *'}
                </label>
                <select
                  required
                  value={orderType === 'internal' ? formData.customer_id : formData.supplier_id}
                  onChange={(e) => setFormData({
                    ...formData,
                    [orderType === 'internal' ? 'customer_id' : 'supplier_id']: e.target.value
                  })}
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary"
                >
                  <option value="">Sélectionner</option>
                  {customers.map((customer) => (
                    <option key={customer.id} value={customer.id}>
                      {customer.type === 'company' ? customer.company_name : customer.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Titre *
                </label>
                <input
                  type="text"
                  required
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary"
                  placeholder="Titre de la commande"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Description
                </label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  rows={3}
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary resize-none"
                  placeholder="Description de la commande"
                />
              </div>

              {/* Bon de commande client - uniquement pour les commandes internes (client) */}
              {orderType === 'internal' && (
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Bon de commande client
                  </label>
                  {!purchaseOrderFile ? (
                    <div className="relative">
                      <input
                        type="file"
                        id="purchase-order-file"
                        accept=".pdf,.jpg,.jpeg,.png,.doc,.docx"
                        onChange={handleFileUpload}
                        disabled={uploadingFile}
                        className="hidden"
                      />
                      <label
                        htmlFor="purchase-order-file"
                        className={`flex items-center justify-center gap-2 w-full px-4 py-3 border-2 border-dashed border-gray-300 rounded-lg cursor-pointer hover:border-primary hover:bg-blue-50 transition-colors ${
                          uploadingFile ? 'opacity-50 cursor-not-allowed' : ''
                        }`}
                      >
                        {uploadingFile ? (
                          <>
                            <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-primary"></div>
                            <span className="text-sm text-gray-600">Upload en cours...</span>
                          </>
                        ) : (
                          <>
                            <Upload size={20} className="text-gray-500" />
                            <span className="text-sm text-gray-600">Cliquer pour uploader (PDF, Image, Word)</span>
                          </>
                        )}
                      </label>
                      <p className="text-xs text-gray-500 mt-1">Max 5 MB</p>
                    </div>
                  ) : (
                    <div className="flex items-center justify-between p-3 bg-blue-50 border border-blue-200 rounded-lg">
                      <div className="flex items-center gap-2 flex-1 min-w-0">
                        <FileText size={18} className="text-blue-600 flex-shrink-0" />
                        <span className="text-sm text-gray-700 truncate">{purchaseOrderFilename}</span>
                      </div>
                      <div className="flex items-center gap-2 ml-2">
                        <a
                          href={purchaseOrderFile}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="p-1.5 hover:bg-blue-100 rounded transition-colors"
                          title="Télécharger"
                        >
                          <Download size={16} className="text-blue-600" />
                        </a>
                        <button
                          type="button"
                          onClick={handleRemoveFile}
                          className="p-1.5 hover:bg-red-100 rounded transition-colors"
                          title="Supprimer"
                        >
                          <X size={16} className="text-red-600" />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          <div>
            <h3 className="text-lg font-bold text-dark mb-4 flex items-center gap-2">
              <Calendar size={20} className="text-primary" />
              Dates et Paiement
            </h3>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Date de commande *
                </label>
                <input
                  type="date"
                  required
                  value={formData.order_date}
                  onChange={(e) => setFormData({ ...formData, order_date: e.target.value })}
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Date de livraison prévue
                </label>
                <input
                  type="date"
                  value={formData.expected_delivery_date}
                  onChange={(e) => setFormData({ ...formData, expected_delivery_date: e.target.value })}
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Devise
                </label>
                <select
                  value={formData.currency}
                  onChange={(e) => setFormData({ ...formData, currency: e.target.value })}
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary"
                >
                  <option value="GNF">Franc Guinéen (GNF)</option>
                  <option value="MAD">Dirham Marocain (MAD)</option>
                  <option value="XOF">Franc CFA (XOF)</option>
                  <option value="EUR">Euro (EUR)</option>
                  <option value="USD">Dollar (USD)</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Méthode de paiement
                </label>
                <select
                  value={formData.payment_method}
                  onChange={(e) => setFormData({ ...formData, payment_method: e.target.value })}
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary"
                >
                  <option value="virement">Virement bancaire</option>
                  <option value="cheque">Chèque</option>
                  <option value="cash">Espèces</option>
                  <option value="mobile">Lengo Pay</option>
                  <option value="carte">Carte bancaire</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Statut de paiement
                </label>
                <select
                  value={formData.payment_status}
                  onChange={(e) => setFormData({ ...formData, payment_status: e.target.value })}
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary"
                >
                  <option value="unpaid">Non payé</option>
                  <option value="partial">Partiellement payé</option>
                  <option value="paid">Payé</option>
                </select>
              </div>
            </div>
          </div>
        </div>

        <div>
          <h3 className="text-lg font-bold text-dark mb-4 flex items-center gap-2">
            <MapPin size={20} className="text-primary" />
            Adresse de Livraison
          </h3>
          <div className="grid md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Pays
              </label>
              <input
                type="text"
                value={formData.shipping_country}
                onChange={(e) => setFormData({ ...formData, shipping_country: e.target.value })}
                className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary"
                placeholder="Pays"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Ville
              </label>
              <input
                type="text"
                value={formData.shipping_city}
                onChange={(e) => setFormData({ ...formData, shipping_city: e.target.value })}
                className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary"
                placeholder="Ville"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Adresse
              </label>
              <input
                type="text"
                value={formData.shipping_address}
                onChange={(e) => setFormData({ ...formData, shipping_address: e.target.value })}
                className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary"
                placeholder="Adresse de livraison"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                <Truck className="inline mr-1" size={16} />
                Méthode de livraison
              </label>
              <select
                value={formData.delivery_method}
                onChange={(e) => setFormData({ ...formData, delivery_method: e.target.value })}
                className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary"
              >
                <option value="physical">Livraison physique</option>
                <option value="digital">Livraison numerique</option>
                <option value="mixed">Mixte (physique + numerique)</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                <Truck className="inline mr-1" size={16} />
                Numéro de suivi
              </label>
              <input
                type="text"
                value={formData.tracking_number}
                readOnly
                className="w-full px-4 py-2.5 border border-gray-300 rounded-lg bg-gray-50 text-gray-600 cursor-not-allowed"
                placeholder="Auto-généré automatiquement"
              />
            </div>
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-bold text-dark flex items-center gap-2">
              <DollarSign size={20} className="text-primary" />
              Articles de la Commande
            </h3>
            <button
              type="button"
              onClick={addItem}
              className="flex items-center gap-2 px-4 py-2 bg-primary/10 text-primary rounded-lg hover:bg-primary/20 transition-colors font-semibold"
            >
              <Plus size={18} />
              Ajouter un article
            </button>
          </div>

          <div className="flex items-center gap-3 p-3 bg-blue-50 border border-blue-200 rounded-lg mb-4">
            {orderType === 'internal' && (
              <>
                <span className="text-sm font-semibold text-gray-700">
                  Type d'articles :
                </span>
                <div className="flex gap-1 bg-white p-1 rounded-lg shadow-sm">
                  <button
                    type="button"
                    onClick={() => setArticleFilter('simple')}
                    className={`px-4 py-2 text-sm font-medium rounded transition-all ${
                      articleFilter === 'simple'
                        ? 'bg-blue-600 text-white shadow-md'
                        : 'text-gray-600 hover:text-gray-800 hover:bg-gray-50'
                    }`}
                  >
                    Produits & Services
                  </button>
                  <button
                    type="button"
                    onClick={() => setArticleFilter('composed')}
                    className={`px-4 py-2 text-sm font-medium rounded transition-all flex items-center gap-2 ${
                      articleFilter === 'composed'
                        ? 'bg-blue-600 text-white shadow-md'
                        : 'text-gray-600 hover:text-gray-800 hover:bg-gray-50'
                    }`}
                  >
                    <Layers size={16} />
                    Packs & Forfaits
                  </button>
                </div>
              </>
            )}

            {/* Toggle TVA */}
            <div className={`flex items-center gap-3 ${orderType === 'internal' ? 'ml-auto' : ''} bg-white px-4 py-2 rounded-lg shadow-sm border-2 border-gray-200`}>
              <span className="text-sm font-semibold text-gray-700">TVA :</span>
              <button
                type="button"
                onClick={() => {
                  const newVatEnabled = !vatEnabled;
                  setVatEnabled(newVatEnabled);
                  // Mettre à jour les tax_rate et recalculer les totaux
                  setItems(items.map(item => {
                    const updatedItem = {
                      ...item,
                      tax_rate: newVatEnabled ? (item.tax_rate === 0 ? 18 : item.tax_rate) : 0
                    };
                    // Calculer le total avec le nouveau état de TVA
                    const subtotal = updatedItem.quantity * updatedItem.unit_price;
                    const discountAmount = (subtotal * updatedItem.discount_rate) / 100;
                    const afterDiscount = subtotal - discountAmount;
                    const taxAmount = newVatEnabled ? (afterDiscount * updatedItem.tax_rate) / 100 : 0;
                    return {
                      ...updatedItem,
                      total: afterDiscount + taxAmount
                    };
                  }));
                }}
                className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors ${
                  vatEnabled ? 'bg-green-600' : 'bg-gray-300'
                }`}
              >
                <span
                  className={`inline-block h-3 w-3 transform rounded-full bg-white transition-transform ${
                    vatEnabled ? 'translate-x-5' : 'translate-x-1'
                  }`}
                />
              </button>
              <span className={`text-sm font-bold ${vatEnabled ? 'text-green-600' : 'text-gray-500'}`}>
                {vatEnabled ? 'Activée' : 'Désactivée'}
              </span>
            </div>
          </div>

          {/* Tableau de bon de commande professionnel */}
          <div className="overflow-x-auto border border-gray-300 rounded-lg">
            <table className="w-full" style={{ tableLayout: 'fixed' }}>
              <thead>
                <tr className="bg-gray-100 border-b border-gray-300" style={{ height: '40px' }}>
                  <th style={{ width: '50px', verticalAlign: 'middle' }} className="text-center text-xs font-bold text-gray-700 border-r border-gray-300 px-3">
                    N°
                  </th>
                  <th style={{ width: '150px', verticalAlign: 'middle' }} className="text-center text-xs font-bold text-gray-700 border-r border-gray-300 px-2">
                    Description
                  </th>
                  <th style={{ width: '80px', verticalAlign: 'middle' }} className="text-center text-xs font-bold text-gray-700 border-r border-gray-300 px-2">
                    Qté
                  </th>
                  <th style={{ width: '110px', verticalAlign: 'middle' }} className="text-center text-xs font-bold text-gray-700 border-r border-gray-300 px-2">
                    P.U.
                  </th>
                  <th style={{ width: '80px', verticalAlign: 'middle' }} className="text-center text-xs font-bold text-gray-700 border-r border-gray-300 px-2">
                    TVA % {!vatEnabled && <span className="text-red-600">(Off)</span>}
                  </th>
                  <th style={{ width: '120px', verticalAlign: 'middle' }} className="text-center text-xs font-bold text-gray-700 border-r border-gray-300 px-2">
                    Total
                  </th>
                  <th style={{ width: '50px', verticalAlign: 'middle' }} className="text-center text-xs font-bold text-gray-700 px-2">

                  </th>
                </tr>
              </thead>
              <tbody>
                {items.map((item, index) => (
                  <tr key={index} className="border-b border-gray-200 hover:bg-gray-50" style={{ minHeight: '40px' }}>
                    <td className="text-center text-xs font-semibold text-gray-700 border-r border-gray-200 px-2 py-2" style={{ verticalAlign: 'middle', width: '50px' }}>
                      {index + 1}
                    </td>
                    <td className="border-r border-gray-200 px-2 py-2" style={{ verticalAlign: 'middle', width: '150px' }}>
                      {orderType === 'supplier' ? (
                        <input
                          type="text"
                          required
                          value={item.name}
                          onChange={(e) => updateItemTotal(index, {
                            name: e.target.value,
                            product_id: '',
                            is_custom: true
                          })}
                          className="w-full px-2 py-1.5 text-xs border border-gray-300 focus:ring-1 focus:ring-primary/30 focus:border-primary rounded"
                          placeholder="Nom du produit/service"
                        />
                      ) : (
                        <select
                          required
                          value={item.product_id || ''}
                          onChange={(e) => handleProductSelect(index, e.target.value)}
                          className={`w-full px-2 py-1.5 text-xs border focus:ring-1 focus:ring-primary/30 focus:border-primary rounded ${
                            articleFilter === 'composed'
                              ? 'bg-blue-50 border-blue-300 font-semibold'
                              : 'bg-white border-gray-300'
                          }`}
                          style={{ minHeight: '34px' }}
                        >
                          <option value="">Sélectionner...</option>
                          {products
                            .filter(p => p.type === item.item_type && (articleFilter === 'composed' ? p.is_composed : !p.is_composed))
                            .map((product) => (
                              <option key={product.id} value={product.id}>
                                {product.code ? `[${product.code}] ` : ''}{product.name}{articleFilter === 'composed' ? ' [FORFAIT]' : ''}
                              </option>
                            ))}
                        </select>
                      )}
                    </td>
                    <td className="border-r border-gray-200 px-2 py-2" style={{ verticalAlign: 'middle', width: '80px' }}>
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        value={item.quantity}
                        onFocus={handleFocus}
                        onChange={(e) => updateItemTotal(index, { quantity: parseFloat(e.target.value) || 0 })}
                        className="w-full px-2 py-1.5 text-xs text-center border border-gray-300 focus:ring-1 focus:ring-primary/30 focus:border-primary rounded"
                        style={{ minHeight: '34px' }}
                      />
                    </td>
                    <td className="border-r border-gray-200 px-2 py-2" style={{ verticalAlign: 'middle', width: '110px' }}>
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        value={item.unit_price}
                        onFocus={handleFocus}
                        onChange={(e) => updateItemTotal(index, { unit_price: parseFloat(e.target.value) || 0 })}
                        disabled={articleFilter === 'composed'}
                        className={`w-full px-2 py-1.5 text-xs text-right border focus:ring-1 focus:ring-primary/30 focus:border-primary rounded ${
                          articleFilter === 'composed'
                            ? 'bg-gray-100 border-gray-300 text-gray-700 cursor-not-allowed font-semibold'
                            : 'border-gray-300'
                        }`}
                        style={{ minHeight: '34px' }}
                      />
                    </td>
                    <td className="border-r border-gray-200 px-2 py-2" style={{ verticalAlign: 'middle', width: '80px' }}>
                      <input
                        type="number"
                        min="0"
                        max="100"
                        step="0.01"
                        value={item.tax_rate}
                        onFocus={handleFocus}
                        onChange={(e) => updateItemTotal(index, { tax_rate: parseFloat(e.target.value) || 0 })}
                        disabled={!vatEnabled}
                        className={`w-full px-2 py-1.5 text-xs text-center border border-gray-300 focus:ring-1 focus:ring-primary/30 focus:border-primary rounded ${
                          !vatEnabled ? 'bg-gray-100 cursor-not-allowed opacity-50' : ''
                        }`}
                        style={{ minHeight: '34px' }}
                      />
                    </td>
                    <td className="border-r border-gray-200 px-2 py-2" style={{ verticalAlign: 'middle', width: '120px' }}>
                      <div className="text-xs font-bold text-right text-gray-900">
                        {item.total.toFixed(2)}
                      </div>
                    </td>
                    <td className="px-1 py-2 text-center" style={{ verticalAlign: 'middle', width: '50px' }}>
                      <button
                        type="button"
                        onClick={() => removeItem(index)}
                        className="p-1 hover:bg-red-50 rounded transition-colors inline-flex items-center justify-center"
                        title="Supprimer"
                        disabled={items.length === 1}
                      >
                        <Trash2 size={14} className={items.length === 1 ? 'text-gray-300' : 'text-red-600'} />
                      </button>
                    </td>
                  </tr>
                ))}
                {/* Ligne de total */}
                <tr className="bg-gray-50 border-t-2 border-gray-400" style={{ height: '40px' }}>
                  <td colSpan={5} className="text-right text-xs font-bold text-gray-900 px-2 py-2" style={{ verticalAlign: 'middle' }}>
                    Total HT:
                  </td>
                  <td className="border-l border-gray-300 px-2 py-2" style={{ verticalAlign: 'middle', width: '120px' }}>
                    <div className="text-xs font-bold text-right text-primary">
                      {totals.subtotal.toFixed(2)} {formData.currency}
                    </div>
                  </td>
                  <td style={{ width: '50px' }}></td>
                </tr>
              </tbody>
            </table>
          </div>

          <div className="mt-6 bg-gradient-to-br from-primary/5 to-secondary/5 rounded-xl p-6">
            <div className="space-y-3 max-w-md ml-auto">
              <div className="flex justify-between text-gray-700">
                <span>Sous-total HT:</span>
                <span className="font-semibold">{totals.subtotal.toFixed(2)} {formData.currency}</span>
              </div>
              <div className="flex justify-between text-gray-700">
                <span>Remise:</span>
                <span className="font-semibold text-orange-600">-{totals.discountAmount.toFixed(2)} {formData.currency}</span>
              </div>
              <div className="flex justify-between text-gray-700">
                <span>
                  TVA: {!vatEnabled && <span className="text-xs text-red-600">(Désactivée)</span>}
                </span>
                <span className={`font-semibold ${vatEnabled ? '' : 'text-gray-400 line-through'}`}>
                  {totals.taxAmount.toFixed(2)} {formData.currency}
                </span>
              </div>
              <div className="flex justify-between text-gray-700">
                <div>
                  <label className="text-sm mr-2">Frais de livraison:</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={formData.shipping_cost}
                    onChange={(e) => setFormData({ ...formData, shipping_cost: parseFloat(e.target.value) || 0 })}
                    className="w-32 px-2 py-1 border border-gray-300 rounded text-sm"
                  />
                </div>
                <span className="font-semibold">{parseFloat(formData.shipping_cost.toString()).toFixed(2)} {formData.currency}</span>
              </div>
              <div className="flex justify-between text-xl font-bold text-dark pt-3 border-t-2 border-gray-300">
                <span>Total TTC:</span>
                <span className="text-primary">{totals.total.toFixed(2)} {formData.currency}</span>
              </div>
            </div>
          </div>
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Notes
            </label>
            <textarea
              value={formData.notes}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              rows={4}
              className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary resize-none"
              placeholder="Notes pour le client/fournisseur"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Notes internes
            </label>
            <textarea
              value={formData.internal_notes}
              onChange={(e) => setFormData({ ...formData, internal_notes: e.target.value })}
              rows={4}
              className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary resize-none"
              placeholder="Notes internes (non visibles par le client/fournisseur)"
            />
          </div>
        </div>

        <div className="flex gap-4 pt-6 border-t border-gray-200">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 px-6 py-3 border-2 border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors font-semibold"
          >
            Annuler
          </button>
          <button
            type="submit"
            disabled={loading}
            className="flex-1 px-6 py-3 bg-primary text-white rounded-lg hover:bg-primary/90 transition-colors font-semibold disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            <Save size={20} />
            {loading ? 'Enregistrement...' : order ? 'Mettre à jour' : 'Créer la commande'}
          </button>
        </div>
      </form>
    </div>
  );
}
