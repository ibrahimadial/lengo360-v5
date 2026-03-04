import { useState, useEffect } from 'react';
import { ShoppingCart, Plus, Minus, Trash2, DollarSign, User, X, Search, Package, Grid, List, CreditCard, Wallet, Smartphone, CheckCircle2, Printer, TrendingUp, BarChart3, Clock, Tag, Delete, Phone, QrCode, Store, History, LogOut, AlertCircle, Shield } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { formatCurrency } from '../../utils/formatCurrency';
import QRCodeLib from 'qrcode';
import POSSalesHistory from './POSSalesHistory';

interface StoreInfo {
  id: string;
  name: string;
  code: string;
  city: string;
}

interface RegisterInfo {
  id: string;
  name: string;
  register_number: string;
  opening_balance: number;
  current_balance: number;
}

interface Product {
  id: string;
  name: string;
  unit_price: number;
  quantity_in_stock: number;
  sku?: string;
  category?: string;
  type?: string;
  track_stock?: boolean;
}

interface Customer {
  id: string;
  name: string;
  email?: string;
  phone?: string;
}

interface CartItem {
  product: Product;
  quantity: number;
  subtotal: number;
}

type PaymentMethod = 'cash' | 'card' | 'mobile';

interface POSManagerProps {
  onClose?: () => void;
}

export default function POSManager({ onClose }: POSManagerProps = {}) {
  const { user } = useAuth();

  const [companyId, setCompanyId] = useState<string>('');
  const [currency, setCurrency] = useState<string>('GNF');
  const [stores, setStores] = useState<StoreInfo[]>([]);
  const [selectedStore, setSelectedStore] = useState<string>('');
  const [registers, setRegisters] = useState<RegisterInfo[]>([]);
  const [selectedRegister, setSelectedRegister] = useState<string>('');
  const [products, setProducts] = useState<Product[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [loading, setLoading] = useState(false);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cash');
  const [amountPaid, setAmountPaid] = useState('');
  const [processing, setProcessing] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [showNumpad, setShowNumpad] = useState(false);
  const [todaySales, setTodaySales] = useState(0);
  const [todayTransactions, setTodayTransactions] = useState(0);
  const [mobilePaymentType, setMobilePaymentType] = useState<'phone' | 'qrcode' | null>(null);
  const [customerPhone, setCustomerPhone] = useState('');
  const [qrCodeUrl, setQrCodeUrl] = useState<string>('');
  const [activeTab, setActiveTab] = useState<'cashier' | 'history'>('cashier');
  const [isWalkInCustomer, setIsWalkInCustomer] = useState(true);
  const [customerSearchQuery, setCustomerSearchQuery] = useState('');
  const [showCloseCashModal, setShowCloseCashModal] = useState(false);
  const [employeeId, setEmployeeId] = useState<string>('');
  const [currentSessionId, setCurrentSessionId] = useState<string>('');
  const [sessionStartTime, setSessionStartTime] = useState<Date>(new Date());
  const [sessionNumber, setSessionNumber] = useState<string>('');
  const [closePassword, setClosePassword] = useState('');
  const [shouldRedirectAfterClose, setShouldRedirectAfterClose] = useState(false);

  const currentStore = stores.find(s => s.id === selectedStore);
  const storeCode = currentStore?.code || '1';

  useEffect(() => {
    loadCompanyId();
  }, [user]);

  useEffect(() => {
    if (companyId) {
      loadStores();
      loadCustomers();
    }
  }, [companyId]);

  useEffect(() => {
    if (companyId && selectedStore) {
      loadProducts();
      loadRegisters();
    }
  }, [companyId, selectedStore]);

  useEffect(() => {
    if (companyId && selectedStore && selectedRegister && employeeId && user) {
      loadOrCreateSession();
    }
  }, [companyId, selectedStore, selectedRegister, employeeId, user]);

  useEffect(() => {
    if (mobilePaymentType === 'qrcode' && cart.length > 0) {
      generateQRCode();
    }
  }, [mobilePaymentType, cart]);

  const loadCompanyId = async () => {
    if (!user) return;
    const { data } = await supabase
      .from('profiles')
      .select('company_id')
      .eq('id', user.id)
      .single();
    if (data?.company_id) {
      setCompanyId(data.company_id);

      const { data: companyData } = await supabase
        .from('companies')
        .select('currency')
        .eq('id', data.company_id)
        .single();

      if (companyData?.currency) {
        setCurrency(companyData.currency);
      }

      const { data: empData } = await supabase
        .from('employees')
        .select('id')
        .eq('user_id', user.id)
        .eq('company_id', data.company_id)
        .single();

      if (empData?.id) {
        setEmployeeId(empData.id);
      }
    }
  };

  const loadStores = async () => {
    try {
      const { data, error } = await supabase
        .from('warehouses')
        .select('id, name, code, city')
        .eq('company_id', companyId)
        .eq('type', 'store')
        .eq('pos_enabled', true)
        .eq('is_active', true)
        .order('name');

      if (error) throw error;
      setStores(data || []);

      if (data && data.length > 0 && !selectedStore) {
        setSelectedStore(data[0].id);
      }
    } catch (error) {
          }
  };

  const loadRegisters = async () => {
    try {
      const { data, error } = await supabase
        .from('pos_registers')
        .select('id, name, register_number, opening_balance, current_balance')
        .eq('store_id', selectedStore)
        .eq('status', 'active')
        .order('register_number');

      if (error) throw error;
      setRegisters(data || []);

      if (data && data.length > 0 && !selectedRegister) {
        setSelectedRegister(data[0].id);
      }
    } catch (error) {
          }
  };

  const loadProducts = async () => {
    if (!selectedStore) return;

        setLoading(true);
    try {
      // 1. Récupérer les entrepôts assignés à cette boutique
      const { data: assignments, error: assignError } = await supabase
        .from('store_warehouse_assignments')
        .select('warehouse_id')
        .eq('company_id', companyId)
        .eq('store_id', selectedStore);

      if (assignError) throw assignError;

      // 2. Liste des entrepôts sources : boutique elle-même + entrepôts assignés
      const warehouseIds = [selectedStore];
      if (assignments && assignments.length > 0) {
        assignments.forEach(a => {
          if (a.warehouse_id && !warehouseIds.includes(a.warehouse_id)) {
            warehouseIds.push(a.warehouse_id);
          }
        });
      }

      
      // 3. Charger tous les produits
      const { data: productsData, error: productsError } = await supabase
        .from('products')
        .select('*')
        .eq('company_id', companyId)
        .eq('is_active', true)
        .order('name');

      if (productsError) throw productsError;

      
      // 4. Charger le stock pour tous les entrepôts sources
      const { data: stockData, error: stockError } = await supabase
        .from('stock_levels')
        .select('product_id, warehouse_id, quantity')
        .in('warehouse_id', warehouseIds);

      if (stockError) throw stockError;

            
      // 5. Agréger le stock total disponible par produit
      const productsWithStock = (productsData || []).map(product => {
        const productStocks = (stockData || []).filter(s => s.product_id === product.id);
        const totalStock = productStocks.reduce((sum, s) => sum + (s.quantity || 0), 0);

        if (productStocks.length > 0) {
                  }

        return {
          ...product,
          quantity_in_stock: totalStock
        };
      });

            setProducts(productsWithStock);
    } catch (error) {
          } finally {
      setLoading(false);
          }
  };

  const loadCustomers = async () => {
    const { data } = await supabase
      .from('customers')
      .select('id, name, email, phone')
      .eq('company_id', companyId)
      .order('name')
      .limit(50);

    if (data) {
      setCustomers(data);
    }
  };

  const loadOrCreateSession = async () => {
    if (!user || !companyId || !selectedStore || !selectedRegister || !employeeId) return;

    try {
      const { data: existingSession } = await supabase
        .from('pos_sessions')
        .select('*')
        .eq('company_id', companyId)
        .eq('store_id', selectedStore)
        .eq('register_id', selectedRegister)
        .eq('user_id', user.id)
        .eq('status', 'open')
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (existingSession) {
                setCurrentSessionId(existingSession.id);
        setSessionNumber(existingSession.session_number);
        setSessionStartTime(new Date(existingSession.opening_time));
        setTodaySales(parseFloat(existingSession.total_sales) || 0);
        setTodayTransactions(existingSession.total_transactions || 0);
      } else {
                await createNewSession();
      }
    } catch (error) {
          }
  };

  const createNewSession = async () => {
    if (!user || !companyId || !selectedStore || !selectedRegister || !employeeId) return;

    try {
      const sessionNumber = `POS-${Date.now()}`;
      const openingTime = new Date();

      const currentRegister = registers.find(r => r.id === selectedRegister);
      const openingBalance = currentRegister?.current_balance || 0;

      const { data, error } = await supabase
        .from('pos_sessions')
        .insert({
          company_id: companyId,
          store_id: selectedStore,
          register_id: selectedRegister,
          employee_id: employeeId,
          user_id: user.id,
          session_number: sessionNumber,
          status: 'open',
          opening_time: openingTime.toISOString(),
          opening_balance: openingBalance,
          total_sales: 0,
          total_transactions: 0
        })
        .select()
        .single();

      if (error) throw error;

      if (data) {
                setCurrentSessionId(data.id);
        setSessionNumber(data.session_number);
        setSessionStartTime(openingTime);
        setTodaySales(0);
        setTodayTransactions(0);
      }
    } catch (error) {
          }
  };

  const loadSessionStats = async (startTime: string) => {
    if (!selectedStore || !currentSessionId) return;

    const { data: sessionData } = await supabase
      .from('pos_sessions')
      .select('total_sales, total_transactions')
      .eq('id', currentSessionId)
      .single();

    if (sessionData) {
      setTodaySales(parseFloat(sessionData.total_sales) || 0);
      setTodayTransactions(sessionData.total_transactions || 0);
    }
  };

  const handleCloseCash = async () => {
    if (!user || !companyId || !selectedStore || !employeeId || !currentSessionId) return;

    if (!closePassword.trim()) {
      alert('Veuillez saisir votre mot de passe pour fermer la caisse');
      return;
    }

    try {
      setProcessing(true);

      const { data: profileData, error: profileError } = await supabase
        .from('profiles')
        .select('id')
        .eq('id', user.id)
        .single();

      if (profileError || !profileData) {
        alert('Erreur: Utilisateur non trouvé');
        setProcessing(false);
        return;
      }

      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: user.email || '',
        password: closePassword
      });

      if (signInError) {
        alert('❌ Mot de passe incorrect. Impossible de fermer la caisse.');
        setProcessing(false);
        setClosePassword('');
        return;
      }

      const finalSales = todaySales;
      const finalTransactions = todayTransactions;

      const { error: updateError } = await supabase
        .from('pos_sessions')
        .update({
          status: 'closed',
          closing_time: new Date().toISOString(),
          total_sales: finalSales,
          total_transactions: finalTransactions,
          expected_cash: finalSales,
          closing_balance: finalSales,
          actual_cash: finalSales
        })
        .eq('id', currentSessionId);

      if (updateError) throw updateError;

      const { data: sessionData } = await supabase
        .from('pos_sessions')
        .select('session_number')
        .eq('id', currentSessionId)
        .single();

      setCart([]);
      setSelectedCustomer(null);
      setShowCloseCashModal(false);
      setClosePassword('');

      alert(`✓ Caisse fermée avec succès!\n\nSession: ${sessionData?.session_number}\nTotal des ventes: ${formatCurrency(finalSales, currency)}\nNombre de transactions: ${finalTransactions}`);

      if (shouldRedirectAfterClose && onClose) {
        onClose();
      } else {
        await createNewSession();
      }

    } catch (error: any) {
            alert(`Erreur lors de la fermeture: ${error.message}`);
      setClosePassword('');
    } finally {
      setProcessing(false);
      setShouldRedirectAfterClose(false);
    }
  };

  const generateQRCode = async () => {
    try {
      const total = getCartTotal();
      const paymentData = {
        type: 'lengo_pay_payment',
        amount: total,
        currency: currency,
        company_id: companyId,
        timestamp: new Date().toISOString(),
        items: cart.map(item => ({
          name: item.product.name,
          quantity: item.quantity,
          price: item.product.unit_price
        }))
      };

      const qrDataString = JSON.stringify(paymentData);
      const qrCodeDataUrl = await QRCodeLib.toDataURL(qrDataString, {
        width: 300,
        margin: 2,
        color: {
          dark: '#7C3AED',
          light: '#FFFFFF'
        }
      });

      setQrCodeUrl(qrCodeDataUrl);
    } catch (error) {
      setQrCodeUrl('');
    }
  };

  const addToCart = (product: Product) => {
    const isPhysicalProduct = product.type === 'product' && product.track_stock !== false;
    const existingItem = cart.find(item => item.product.id === product.id);

    if (existingItem) {
      if (isPhysicalProduct && existingItem.quantity >= (product.quantity_in_stock || 0)) {
        return;
      }

      setCart(cart.map(item =>
        item.product.id === product.id
          ? {
              ...item,
              quantity: item.quantity + 1,
              subtotal: (item.quantity + 1) * product.unit_price
            }
          : item
      ));
    } else {
      setCart([...cart, {
        product,
        quantity: 1,
        subtotal: product.unit_price
      }]);
    }
  };

  const updateQuantity = (productId: string, newQuantity: number) => {
    const item = cart.find(i => i.product.id === productId);
    if (!item) return;

    if (newQuantity <= 0) {
      removeFromCart(productId);
      return;
    }

    const isPhysicalProduct = item.product.type === 'product' && item.product.track_stock !== false;
    if (isPhysicalProduct && newQuantity > (item.product.quantity_in_stock || 0)) {
      return;
    }

    setCart(cart.map(item =>
      item.product.id === productId
        ? {
            ...item,
            quantity: newQuantity,
            subtotal: newQuantity * item.product.unit_price
          }
        : item
    ));
  };

  const removeFromCart = (productId: string) => {
    setCart(cart.filter(item => item.product.id !== productId));
  };

  const clearCart = () => {
    setCart([]);
    setSelectedCustomer(null);
    setAmountPaid('');
  };

  const getCartTotal = () => {
    return cart.reduce((sum, item) => sum + item.subtotal, 0);
  };

  const getCartItemsCount = () => {
    return cart.reduce((sum, item) => sum + item.quantity, 0);
  };

  const getChange = () => {
    const total = getCartTotal();
    const paid = parseFloat(amountPaid) || 0;
    return paid - total;
  };

  const handleCheckout = () => {
    if (cart.length === 0) return;
    setShowPaymentModal(true);
    if (paymentMethod === 'cash') {
      setShowNumpad(true);
      setAmountPaid('');
    }
  };

  const handleNumpadClick = (value: string) => {
    if (value === 'clear') {
      setAmountPaid('');
    } else if (value === 'backspace') {
      setAmountPaid(amountPaid.slice(0, -1));
    } else {
      setAmountPaid(amountPaid + value);
    }
  };

  const generatePOSInvoiceNumber = async (isWalkIn: boolean): Promise<string> => {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');

    if (isWalkIn) {
      // Format pour client passage : FAC-TK-AAAA
      return `FAC-TK-${year}`;
    }

    // Format pour client enregistré : FAC-AAAAMM-NNNN
    const { data } = await supabase
      .from('invoices')
      .select('invoice_number')
      .eq('company_id', companyId)
      .like('invoice_number', `FAC-${year}${month}%`)
      .order('invoice_number', { ascending: false })
      .limit(1);

    let nextNumber = 1;
    if (data && data.length > 0) {
      const lastNumber = data[0].invoice_number.split('-')[2];
      nextNumber = parseInt(lastNumber) + 1;
    }

    return `FAC-${year}${month}-${String(nextNumber).padStart(4, '0')}`;
  };

  const processPayment = async () => {
    if (!companyId || !selectedStore) {
      alert('Erreur: Entreprise ou boutique non sélectionnée');
      return;
    }

    if (!isWalkInCustomer && !selectedCustomer) {
      alert('Veuillez sélectionner un client ou basculer en mode "Client de passage"');
      return;
    }

    const total = getCartTotal();
    const paid = parseFloat(amountPaid) || 0;

    if (paymentMethod === 'cash' && paid < total) {
      alert(`Montant insuffisant. Total: ${total} ${currency}, Payé: ${paid} ${currency}`);
      return;
    }

    setProcessing(true);

        
    try {
      let customerId = selectedCustomer?.id;

      if (!customerId && isWalkInCustomer) {
        const { data: walkInCustomer, error: customerError } = await supabase
          .from('customers')
          .select('id')
          .eq('company_id', companyId)
          .eq('customer_category', 'walk_in')
          .eq('name', 'Client de passage')
          .maybeSingle();

        if (customerError) throw customerError;

        if (walkInCustomer) {
          customerId = walkInCustomer.id;
        } else {
          const { data: newCustomer, error: createError } = await supabase
            .from('customers')
            .insert({
              company_id: companyId,
              name: 'Client de passage',
              email: 'client.passage@pos.local',
              phone: '',
              type: 'individual',
              account_status: 'active',
              customer_category: 'walk_in'
            })
            .select()
            .single();

          if (createError) throw createError;
          customerId = newCustomer.id;
        }
      }

      const invoiceNumber = await generatePOSInvoiceNumber(isWalkInCustomer);
      const invoiceTitle = isWalkInCustomer
        ? `Facture Ticket - ${selectedStoreName}`
        : `FACTURE | ${invoiceNumber}`;

      const { data: invoice, error: invoiceError } = await supabase
        .from('invoices')
        .insert({
          company_id: companyId,
          customer_id: customerId,
          store_id: selectedStore,
          invoice_number: invoiceNumber,
          title: invoiceTitle,
          issue_date: new Date().toISOString().split('T')[0],
          due_date: new Date().toISOString().split('T')[0],
          subtotal: total,
          tax_amount: 0,
          total_amount: total,
          amount_paid: paymentMethod === 'cash' ? paid : total,
          balance_due: 0,
          status: 'paid',
          payment_method: paymentMethod,
          notes: `Vente ${selectedStoreName}`,
          terms_conditions: 'Vente au comptant'
        })
        .select()
        .single();

      if (invoiceError) throw invoiceError;

      const invoiceItems = cart.map(item => ({
        invoice_id: invoice.id,
        product_id: item.product.id,
        description: item.product.name,
        quantity: item.quantity,
        unit_price: item.product.unit_price,
        tax_rate: 0,
        amount: item.subtotal
      }));

      const { error: itemsError } = await supabase
        .from('invoice_items')
        .insert(invoiceItems);

      if (itemsError) throw itemsError;

      for (const item of cart) {
        const isPhysicalProduct = item.product.type === 'product' && item.product.track_stock !== false;
        if (isPhysicalProduct) {
          // 1. Récupérer les entrepôts assignés à cette boutique
          const { data: assignments } = await supabase
            .from('store_warehouse_assignments')
            .select('warehouse_id')
            .eq('company_id', companyId)
            .eq('store_id', selectedStore);

          // 2. Liste des entrepôts sources : boutique en priorité, puis entrepôts assignés
          const warehouseIds = [selectedStore];
          if (assignments && assignments.length > 0) {
            assignments.forEach(a => {
              if (a.warehouse_id && !warehouseIds.includes(a.warehouse_id)) {
                warehouseIds.push(a.warehouse_id);
              }
            });
          }

          // 3. Récupérer le stock disponible dans chaque entrepôt
          const { data: availableStocks } = await supabase
            .from('stock_levels')
            .select('warehouse_id, quantity')
            .eq('product_id', item.product.id)
            .eq('company_id', companyId)
            .in('warehouse_id', warehouseIds)
            .gt('quantity', 0)
            .order('warehouse_id');

          // 4. Décrémenter le stock en suivant la priorité (boutique d'abord, puis entrepôts)
          let remainingQuantity = item.quantity;

          for (const warehouseId of warehouseIds) {
            if (remainingQuantity <= 0) break;

            const stockLevel = availableStocks?.find(s => s.warehouse_id === warehouseId);
            if (!stockLevel || stockLevel.quantity <= 0) continue;

            const quantityToDeduct = Math.min(remainingQuantity, stockLevel.quantity);

            // Décrémenter le stock
            
            const { error: updateError } = await supabase
              .from('stock_levels')
              .update({
                quantity: stockLevel.quantity - quantityToDeduct,
                last_updated: new Date().toISOString()
              })
              .eq('product_id', item.product.id)
              .eq('warehouse_id', warehouseId)
              .eq('company_id', companyId);

            if (updateError) {
                          } else {
                          }

            // Enregistrer le mouvement de stock
            const { error: movementError } = await supabase
              .from('stock_movements')
              .insert({
                company_id: companyId,
                product_id: item.product.id,
                warehouse_id: warehouseId,
                movement_type: 'out',
                quantity: quantityToDeduct,
                document_type: 'sale',
                reference_document: invoice.id,
                notes: `${isWalkInCustomer ? 'Vente Ticket' : 'Vente'} ${invoiceNumber} - ${warehouseId === selectedStore ? 'Stock boutique' : 'Stock entrepôt'}`
              });

            if (movementError) {
                          } else {
                          }

            remainingQuantity -= quantityToDeduct;
          }

          // Si encore du stock manquant (ne devrait pas arriver avec la validation), créer un niveau négatif
          if (remainingQuantity > 0) {
            const { data: storeStock } = await supabase
              .from('stock_levels')
              .select('quantity')
              .eq('product_id', item.product.id)
              .eq('warehouse_id', selectedStore)
              .eq('company_id', companyId)
              .maybeSingle();

            if (storeStock) {
              await supabase
                .from('stock_levels')
                .update({
                  quantity: storeStock.quantity - remainingQuantity,
                  last_updated: new Date().toISOString()
                })
                .eq('product_id', item.product.id)
                .eq('warehouse_id', selectedStore)
                .eq('company_id', companyId);
            } else {
              await supabase
                .from('stock_levels')
                .insert({
                  company_id: companyId,
                  product_id: item.product.id,
                  warehouse_id: selectedStore,
                  quantity: -remainingQuantity
                });
            }

            await supabase
              .from('stock_movements')
              .insert({
                company_id: companyId,
                product_id: item.product.id,
                warehouse_id: selectedStore,
                movement_type: 'out',
                quantity: remainingQuantity,
                document_type: 'sale',
                reference_document: invoice.id,
                notes: `${isWalkInCustomer ? 'Vente Ticket' : 'Vente'} ${invoiceNumber} - Stock manquant`
              });
          }
        }
      }

      if (paymentMethod === 'cash' || paymentMethod === 'card') {
        const { error: paymentError } = await supabase
          .from('payments')
          .insert({
            company_id: companyId,
            invoice_id: invoice.id,
            amount: paymentMethod === 'cash' ? paid : total,
            payment_method: paymentMethod === 'cash' ? 'Espèces' : 'Carte bancaire',
            payment_date: new Date().toISOString().split('T')[0],
            currency: currency,
            notes: `Paiement ${paymentMethod === 'cash' ? 'en espèces' : 'par carte'} - POS`
          });

        if (paymentError) {
                  }
      }

      if (currentSessionId) {
        const newTodaySales = todaySales + total;
        const newTodayTransactions = todayTransactions + 1;

        const { error: updateSessionError } = await supabase
          .from('pos_sessions')
          .update({
            total_sales: newTodaySales,
            total_transactions: newTodayTransactions
          })
          .eq('id', currentSessionId);

        if (updateSessionError) {
                  } else {
                  }

        setTodaySales(newTodaySales);
        setTodayTransactions(newTodayTransactions);

        if (selectedRegister && (paymentMethod === 'cash' || paymentMethod === 'card')) {
          const currentRegister = registers.find(r => r.id === selectedRegister);
          const newBalance = (currentRegister?.current_balance || 0) + (paymentMethod === 'cash' ? paid : total);

          const { error: updateRegisterError } = await supabase
            .from('pos_registers')
            .update({
              current_balance: newBalance
            })
            .eq('id', selectedRegister);

          if (updateRegisterError) {
                      } else {
                        await loadRegisters();
          }
        }
      } else {
              }

      clearCart();
      setShowPaymentModal(false);
      setShowNumpad(false);

            // Recharger les produits AVANT d'afficher l'alerte pour que le stock soit à jour
      await loadProducts();

      
      
      alert('Paiement effectué avec succès !');

    } catch (error: any) {
            alert(`Erreur lors du traitement du paiement: ${error.message || 'Erreur inconnue'}`);
    } finally {
      setProcessing(false);
    }
  };

  const categories = ['all', ...new Set(products.map(p => p.category).filter(Boolean))];
  const filteredProducts = products.filter(product => {
    const matchesSearch = product.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         product.sku?.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = selectedCategory === 'all' || product.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const selectedStoreName = currentStore ? `PDV ${storeCode}${currentStore.name ? ` - ${currentStore.name}` : ''}` : '';

  if (stores.length === 0 && !loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-slate-50 flex items-center justify-center">
        <div className="text-center">
          <Store size={64} className="mx-auto text-slate-300 mb-4" />
          <h2 className="text-2xl font-bold text-slate-900 mb-2">Aucune boutique configurée</h2>
          <p className="text-slate-600 mb-6">Vous devez d'abord créer une boutique avec le PDV activé</p>
          <p className="text-sm text-slate-500">Allez dans "Gestion des boutiques" pour commencer</p>
        </div>
      </div>
    );
  }

  if (registers.length === 0 && selectedStore && !loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-slate-50 flex items-center justify-center">
        <div className="text-center">
          <DollarSign size={64} className="mx-auto text-slate-300 mb-4" />
          <h2 className="text-2xl font-bold text-slate-900 mb-2">Aucune caisse configurée</h2>
          <p className="text-slate-600 mb-6">Vous devez d'abord créer une caisse pour cette boutique</p>
          <p className="text-sm text-slate-500">Allez dans "Gestion des boutiques" → Onglet "Caisses"</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-slate-50">
      {/* Header Stats */}
      <div className="bg-white border-b border-slate-200 shadow-sm">
        <div className="max-w-[1800px] mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-6">
              {/* Onglets */}
              <div className="flex gap-2">
                <button
                  onClick={() => setActiveTab('cashier')}
                  className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-all ${
                    activeTab === 'cashier'
                      ? 'bg-blue-600 text-white shadow-md'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  <ShoppingCart size={18} />
                  Caisse
                </button>
                <button
                  onClick={() => setActiveTab('history')}
                  className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-all ${
                    activeTab === 'history'
                      ? 'bg-blue-600 text-white shadow-md'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  <History size={18} />
                  Historique
                </button>
              </div>

              {stores.length > 0 && (
                <div className="flex items-center gap-2 pl-6 border-l border-slate-200">
                  <Store className="text-blue-600" size={18} />
                  <select
                    value={selectedStore}
                    onChange={(e) => {
                      setSelectedStore(e.target.value);
                      setSelectedRegister('');
                      setCart([]);
                    }}
                    className="text-sm font-semibold text-slate-900 border-0 bg-transparent focus:ring-0 cursor-pointer hover:text-blue-600 transition-colors pr-6"
                  >
                    {stores.map((store) => (
                      <option key={store.id} value={store.id}>
                        {store.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>
            <div className="flex items-center gap-6">
              <div className="flex items-center gap-2 px-3 py-1.5 bg-emerald-50 rounded-lg border border-emerald-200">
                <TrendingUp className="text-emerald-600" size={16} />
                <div>
                  <p className="text-[10px] text-emerald-600 font-medium">Ventes du jour</p>
                  <p className="text-sm font-bold text-emerald-700">{formatCurrency(todaySales, currency)}</p>
                </div>
              </div>
              <div className="flex items-center gap-2 px-3 py-1.5 bg-violet-50 rounded-lg border border-violet-200">
                <BarChart3 className="text-violet-600" size={16} />
                <div>
                  <p className="text-[10px] text-violet-600 font-medium">Transactions</p>
                  <p className="text-sm font-bold text-violet-700">{todayTransactions}</p>
                </div>
              </div>

              {/* Bouton Fermer Caisse */}
              <button
                onClick={() => {
                  setShouldRedirectAfterClose(false);
                  setShowCloseCashModal(true);
                }}
                className="flex items-center gap-2 px-3 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg text-sm font-medium shadow-lg shadow-red-200 hover:shadow-xl hover:shadow-red-300 transition-all"
              >
                <LogOut size={16} />
                Fermer Caisse
              </button>

              {/* Bouton Fermer le POS */}
              {onClose && (
                <button
                  onClick={() => {
                    setShouldRedirectAfterClose(true);
                    setShowCloseCashModal(true);
                  }}
                  className="flex items-center justify-center w-10 h-10 bg-slate-100 hover:bg-slate-200 text-slate-700 hover:text-slate-900 rounded-lg transition-all shadow-sm hover:shadow-md"
                  title="Fermer le Point de Vente (Fermeture de caisse requise)"
                >
                  <X size={20} />
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Affichage conditionnel selon l'onglet actif */}
      {activeTab === 'history' ? (
        <div className="max-w-[1800px] mx-auto px-6 py-6">
          <POSSalesHistory />
        </div>
      ) : (
        <div className="max-w-[1800px] mx-auto px-6 py-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Products Section */}
            <div className="lg:col-span-2 space-y-4">
            {/* Search and Filters */}
            <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-4">
              <div className="flex items-center gap-4 mb-4">
                {/* Recherche Produits - 50% */}
                <div className="flex-1 relative">
                  <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Rechercher un produit par nom ou code..."
                    className="w-full pl-12 pr-4 py-3 rounded-xl border border-slate-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none transition-all"
                  />
                </div>

                {/* Client Section - 50% */}
                <div className="flex-1 flex items-center gap-3">
                  {/* Toggle Client de Passage / Normal */}
                  <div className="flex items-center gap-2 px-3 py-2 bg-slate-50 rounded-xl border border-slate-200">
                    <User size={18} className={isWalkInCustomer ? 'text-orange-600' : 'text-blue-600'} />
                    <span className="text-xs font-medium text-slate-600 whitespace-nowrap">
                      {isWalkInCustomer ? 'Passage' : 'Normal'}
                    </span>
                    <button
                      onClick={() => {
                        setIsWalkInCustomer(!isWalkInCustomer);
                        setSelectedCustomer(null);
                        setCustomerSearchQuery('');
                      }}
                      className={`relative w-11 h-6 rounded-full transition-all ${
                        isWalkInCustomer ? 'bg-orange-500' : 'bg-blue-600'
                      }`}
                    >
                      <div
                        className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow-md transition-transform ${
                          isWalkInCustomer ? '' : 'translate-x-5'
                        }`}
                      />
                    </button>
                  </div>

                  {/* Recherche Client (si client normal) */}
                  {!isWalkInCustomer && (
                    <div className="flex-1 relative">
                      <User className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                      <input
                        type="text"
                        value={customerSearchQuery}
                        onChange={(e) => setCustomerSearchQuery(e.target.value)}
                        placeholder="Rechercher un client..."
                        className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none transition-all text-sm"
                      />
                      {customerSearchQuery && (
                        <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-slate-200 rounded-xl shadow-xl max-h-48 overflow-y-auto z-10">
                          {customers
                            .filter(c =>
                              c.name.toLowerCase().includes(customerSearchQuery.toLowerCase()) ||
                              c.email?.toLowerCase().includes(customerSearchQuery.toLowerCase()) ||
                              c.phone?.includes(customerSearchQuery)
                            )
                            .slice(0, 5)
                            .map(customer => (
                              <button
                                key={customer.id}
                                onClick={() => {
                                  setSelectedCustomer(customer);
                                  setCustomerSearchQuery('');
                                }}
                                className="w-full px-3 py-2 text-left hover:bg-blue-50 transition-colors border-b border-slate-100 last:border-0"
                              >
                                <p className="font-medium text-sm text-slate-900">{customer.name}</p>
                                <p className="text-xs text-slate-500">{customer.email || customer.phone}</p>
                              </button>
                            ))}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Client sélectionné */}
                  {!isWalkInCustomer && selectedCustomer && (
                    <div className="flex items-center gap-2 px-3 py-2 bg-emerald-50 border border-emerald-200 rounded-xl">
                      <span className="text-xs font-medium text-emerald-700">{selectedCustomer.name}</span>
                      <button
                        onClick={() => setSelectedCustomer(null)}
                        className="p-0.5 hover:bg-red-100 rounded transition-colors"
                      >
                        <X size={14} className="text-red-600" />
                      </button>
                    </div>
                  )}
                </div>

                <div className="flex gap-2">
                  <button
                    onClick={() => setViewMode('grid')}
                    className={`p-3 rounded-xl transition-all ${
                      viewMode === 'grid'
                        ? 'bg-blue-600 text-white shadow-lg shadow-blue-200'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    <Grid size={20} />
                  </button>
                  <button
                    onClick={() => setViewMode('list')}
                    className={`p-3 rounded-xl transition-all ${
                      viewMode === 'list'
                        ? 'bg-blue-600 text-white shadow-lg shadow-blue-200'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    <List size={20} />
                  </button>
                </div>
              </div>

              {/* Categories Filter */}
              {categories.length > 1 && (
                <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
                  {categories.map((category) => (
                    <button
                      key={category}
                      onClick={() => setSelectedCategory(category)}
                      className={`px-4 py-2 rounded-xl whitespace-nowrap transition-all text-sm font-medium ${
                        selectedCategory === category
                          ? 'bg-blue-600 text-white shadow-md'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      {category === 'all' ? 'Tous' : category}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Products Grid */}
            <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
              {loading ? (
                <div className="flex items-center justify-center py-20">
                  <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
                </div>
              ) : filteredProducts.length === 0 ? (
                <div className="text-center py-20">
                  <Package size={64} className="mx-auto text-slate-300 mb-4" />
                  <p className="text-slate-500 text-lg font-semibold mb-2">Aucun produit trouvé</p>
                  {products.length === 0 ? (
                    <p className="text-slate-400 text-sm">Ajoutez des produits depuis le menu "Produits & Services"</p>
                  ) : (
                    <p className="text-slate-400 text-sm">Essayez de modifier votre recherche ou filtre</p>
                  )}
                </div>
              ) : (
                <div className={viewMode === 'grid' ? 'grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-5 gap-3' : 'space-y-2'}>
                  {filteredProducts.map((product) => {
                    const isPhysicalProduct = product.type === 'product' && product.track_stock !== false;
                    const outOfStock = isPhysicalProduct && (product.quantity_in_stock || 0) <= 0;
                    const lowStock = isPhysicalProduct && product.quantity_in_stock > 0 && product.quantity_in_stock <= 10;
                    const goodStock = isPhysicalProduct && product.quantity_in_stock > 10;

                    return (
                      <button
                        key={product.id}
                        onClick={() => !outOfStock && addToCart(product)}
                        disabled={outOfStock}
                        className={`group relative overflow-hidden transition-all duration-300 ${
                          outOfStock ? 'opacity-50 cursor-not-allowed' : ''
                        } ${
                          viewMode === 'grid'
                            ? 'p-3 rounded-xl bg-gradient-to-br from-slate-50 to-white border border-slate-200 hover:border-blue-400 hover:shadow-lg hover:shadow-blue-100 hover:-translate-y-0.5'
                            : 'flex items-center gap-3 p-3 rounded-lg bg-gradient-to-r from-slate-50 to-white border border-slate-200 hover:border-blue-400 hover:shadow-md'
                        } ${outOfStock ? 'hover:border-slate-200 hover:shadow-none hover:translate-y-0' : ''}`}
                      >
                        {/* Stock Badge */}
                        {outOfStock && (
                          <div className="absolute top-1.5 right-1.5 px-2 py-1 bg-red-100 border border-red-300 rounded-md">
                            <p className="text-[10px] font-bold text-red-700">Rupture</p>
                          </div>
                        )}
                        {lowStock && (
                          <div className="absolute top-1.5 right-1.5 px-1.5 py-0.5 bg-orange-100 border border-orange-300 rounded-md">
                            <p className="text-[10px] font-bold text-orange-700">{product.quantity_in_stock}</p>
                          </div>
                        )}

                      <div className={`${viewMode === 'grid' ? 'text-center' : 'flex items-center gap-3 flex-1'}`}>
                        <div className={`${viewMode === 'grid' ? 'w-12 h-12 mx-auto mb-2' : 'w-10 h-10'} bg-gradient-to-br from-blue-500 to-violet-600 rounded-xl flex items-center justify-center shadow-md group-hover:scale-105 transition-transform`}>
                          <Package className="text-white" size={viewMode === 'grid' ? 20 : 18} />
                        </div>
                        <div className={viewMode === 'grid' ? '' : 'flex-1 text-left'}>
                          <h3 className="font-semibold text-xs text-slate-900 mb-0.5 group-hover:text-blue-600 transition-colors line-clamp-2">
                            {product.name}
                          </h3>
                          {product.sku && (
                            <p className="text-[10px] text-slate-500 mb-1">{product.sku}</p>
                          )}
                          {viewMode === 'grid' && goodStock && (
                            <p className="text-[10px] text-emerald-600 font-medium mb-1.5">
                              Stock: {product.quantity_in_stock}
                            </p>
                          )}
                          <div className="flex items-center justify-between gap-1.5">
                            <p className="text-sm font-bold bg-gradient-to-r from-blue-600 to-violet-600 bg-clip-text text-transparent">
                              {formatCurrency(product.unit_price, currency)}
                            </p>
                            {viewMode === 'list' && isPhysicalProduct && (
                              <div className={`px-1.5 py-0.5 rounded-md ${
                                outOfStock
                                  ? 'bg-red-100 border border-red-300'
                                  : lowStock
                                  ? 'bg-orange-100 border border-orange-300'
                                  : 'bg-emerald-100 border border-emerald-300'
                              }`}>
                                <p className={`text-[10px] font-semibold ${
                                  outOfStock
                                    ? 'text-red-700'
                                    : lowStock
                                    ? 'text-orange-700'
                                    : 'text-emerald-700'
                                }`}>
                                  {outOfStock ? 'Rupture' : product.quantity_in_stock}
                                </p>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    </button>
                  );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Cart Section */}
          <div className="space-y-4">
            <div className="bg-white rounded-2xl shadow-lg border border-slate-200 overflow-hidden sticky top-6">
              {/* Cart Header */}
              <div className="bg-gradient-to-r from-blue-600 to-violet-600 p-6 text-white">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center backdrop-blur-sm">
                      <ShoppingCart size={24} />
                    </div>
                    <div>
                      <h2 className="text-xl font-bold">Panier</h2>
                      <p className="text-sm text-white/80">{getCartItemsCount()} articles</p>
                    </div>
                  </div>
                  {cart.length > 0 && (
                    <button
                      onClick={clearCart}
                      className="p-2 bg-white/20 hover:bg-white/30 rounded-xl transition-colors backdrop-blur-sm"
                      title="Vider le panier"
                    >
                      <Trash2 size={20} />
                    </button>
                  )}
                </div>
              </div>

              <div className="p-6">
                {/* Cart Items */}
                <div className="space-y-3 mb-6 max-h-[400px] overflow-y-auto">
                  {cart.length === 0 ? (
                    <div className="text-center py-16">
                      <div className="w-20 h-20 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-4">
                        <ShoppingCart size={40} className="text-slate-300" />
                      </div>
                      <p className="text-slate-400 font-medium">Panier vide</p>
                      <p className="text-sm text-slate-400 mt-1">Ajoutez des produits</p>
                    </div>
                  ) : (
                    cart.map((item) => (
                      <div key={item.product.id} className="p-2 bg-slate-50 rounded-lg border border-slate-200 group hover:border-blue-200 transition-all">
                        <div className="flex items-start justify-between mb-2">
                          <div className="flex-1">
                            <h3 className="font-semibold text-sm text-slate-900 mb-0.5">{item.product.name}</h3>
                            <p className="text-xs text-slate-500">
                              {formatCurrency(item.product.unit_price, currency)} × {item.quantity}
                            </p>
                          </div>
                          <button
                            onClick={() => removeFromCart(item.product.id)}
                            className="p-1 hover:bg-red-100 rounded-lg transition-colors opacity-0 group-hover:opacity-100"
                          >
                            <Trash2 size={14} className="text-red-600" />
                          </button>
                        </div>
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-1.5">
                            <button
                              onClick={() => updateQuantity(item.product.id, item.quantity - 1)}
                              className="w-7 h-7 bg-white border border-slate-200 hover:bg-slate-100 rounded-lg flex items-center justify-center transition-colors"
                            >
                              <Minus size={14} className="text-slate-600" />
                            </button>
                            <span className="w-10 text-center font-bold text-sm text-slate-900">{item.quantity}</span>
                            <button
                              onClick={() => updateQuantity(item.product.id, item.quantity + 1)}
                              className="w-7 h-7 bg-blue-600 hover:bg-blue-700 text-white rounded-lg flex items-center justify-center transition-colors shadow-md"
                            >
                              <Plus size={14} />
                            </button>
                          </div>
                          <p className="text-base font-bold bg-gradient-to-r from-blue-600 to-violet-600 bg-clip-text text-transparent">
                            {formatCurrency(item.subtotal, currency)}
                          </p>
                        </div>
                      </div>
                    ))
                  )}
                </div>

                {/* Cart Total */}
                {cart.length > 0 && (
                  <>
                    <div className="border-t-2 border-slate-200 pt-6 mb-6">
                      <div className="flex items-center justify-between">
                        <span className="text-lg font-semibold text-slate-600">Total</span>
                        <span className="text-xl font-bold bg-gradient-to-r from-blue-600 to-violet-600 bg-clip-text text-transparent">
                          {formatCurrency(getCartTotal(), currency)}
                        </span>
                      </div>
                    </div>

                    <button
                      onClick={handleCheckout}
                      className="w-full bg-gradient-to-r from-blue-600 to-violet-600 hover:from-blue-700 hover:to-violet-700 text-white py-4 rounded-xl font-bold text-lg shadow-xl shadow-blue-200 hover:shadow-2xl hover:shadow-blue-300 transition-all flex items-center justify-center gap-3 group"
                    >
                      <DollarSign size={24} className="group-hover:scale-110 transition-transform" />
                      Procéder au paiement
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
      )}

      {/* Payment Modal */}
      {showPaymentModal && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-md flex items-center justify-center z-50 p-4 animate-fade-in">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto animate-scale-in border border-slate-200">
            {/* Modal Header with Icon */}
            <div className="relative bg-gradient-to-br from-blue-600 via-blue-700 to-violet-700 p-6 text-white overflow-hidden">
              <div className="absolute top-0 right-0 w-48 h-48 bg-white/10 rounded-full -translate-y-1/2 translate-x-1/2"></div>
              <div className="absolute bottom-0 left-0 w-32 h-32 bg-white/5 rounded-full translate-y-1/2 -translate-x-1/2"></div>
              <div className="relative flex items-center gap-3">
                <div className="w-14 h-14 bg-white/20 backdrop-blur-sm rounded-xl flex items-center justify-center shadow-xl">
                  <DollarSign size={28} className="text-white" />
                </div>
                <div>
                  <h2 className="text-2xl font-black">Finaliser le paiement</h2>
                  <p className="text-white/90 mt-0.5 text-xs font-medium">Sélectionnez votre mode de paiement</p>
                </div>
              </div>
            </div>

            <div className="p-6 space-y-5">
              {/* Total Amount & Payment Methods - Split Layout */}
              <div className="grid grid-cols-2 gap-4">
                {/* Left: Total Amount */}
                <div className="relative overflow-hidden bg-gradient-to-br from-slate-50 via-blue-50 to-violet-50 border-2 border-blue-200 rounded-xl p-4 shadow-lg">
                  <div className="absolute top-0 right-0 w-24 h-24 bg-blue-600/5 rounded-full -translate-y-1/2 translate-x-1/2"></div>
                  <div className="relative">
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="text-xs font-bold text-slate-500 uppercase tracking-wide">Montant total</span>
                      <div className="px-2.5 py-0.5 bg-blue-100 rounded-full">
                        <span className="text-[10px] font-bold text-blue-700">{getCartItemsCount()} articles</span>
                      </div>
                    </div>
                    <div className="text-3xl font-black bg-gradient-to-r from-blue-600 via-blue-700 to-violet-700 bg-clip-text text-transparent">
                      {formatCurrency(getCartTotal(), currency)}
                    </div>
                  </div>
                </div>

                {/* Right: Payment Methods - Compact */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-3 uppercase tracking-wide">
                    Choisissez votre méthode de paiement
                  </label>
                  <div className="space-y-2">
                    {/* Cash - Compact */}
                    <button
                      onClick={() => {
                        setPaymentMethod('cash');
                        setShowNumpad(true);
                        setMobilePaymentType(null);
                        setCustomerPhone('');
                        setQrCodeUrl('');
                      }}
                      className={`w-full flex items-center gap-3 p-3 rounded-lg border-2 transition-all ${
                        paymentMethod === 'cash'
                          ? 'border-emerald-500 bg-gradient-to-r from-emerald-50 to-teal-50 shadow-md'
                          : 'border-slate-200 bg-white hover:border-emerald-300'
                      }`}
                    >
                      <div className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 ${
                        paymentMethod === 'cash'
                          ? 'bg-gradient-to-br from-emerald-500 to-teal-600'
                          : 'bg-slate-100'
                      }`}>
                        <Wallet className={paymentMethod === 'cash' ? 'text-white' : 'text-slate-400'} size={16} />
                      </div>
                      <span className={`text-sm font-bold flex-1 text-left ${
                        paymentMethod === 'cash' ? 'text-emerald-700' : 'text-slate-600'
                      }`}>
                        Espèces
                      </span>
                      {paymentMethod === 'cash' && (
                        <CheckCircle2 size={18} className="text-emerald-600" />
                      )}
                    </button>

                    {/* Card - Compact */}
                    <button
                      onClick={() => {
                        setPaymentMethod('card');
                        setShowNumpad(false);
                        setAmountPaid(getCartTotal().toString());
                        setMobilePaymentType(null);
                        setCustomerPhone('');
                        setQrCodeUrl('');
                      }}
                      className={`w-full flex items-center gap-3 p-3 rounded-lg border-2 transition-all ${
                        paymentMethod === 'card'
                          ? 'border-blue-500 bg-gradient-to-r from-blue-50 to-indigo-50 shadow-md'
                          : 'border-slate-200 bg-white hover:border-blue-300'
                      }`}
                    >
                      <div className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 ${
                        paymentMethod === 'card'
                          ? 'bg-gradient-to-br from-blue-500 to-indigo-600'
                          : 'bg-slate-100'
                      }`}>
                        <CreditCard className={paymentMethod === 'card' ? 'text-white' : 'text-slate-400'} size={16} />
                      </div>
                      <span className={`text-sm font-bold flex-1 text-left ${
                        paymentMethod === 'card' ? 'text-blue-700' : 'text-slate-600'
                      }`}>
                        Carte Bancaire
                      </span>
                      {paymentMethod === 'card' && (
                        <CheckCircle2 size={18} className="text-blue-600" />
                      )}
                    </button>

                    {/* Lengo Pay - Compact */}
                    <button
                      onClick={() => {
                        setPaymentMethod('mobile');
                        setShowNumpad(false);
                        setAmountPaid(getCartTotal().toString());
                        setMobilePaymentType(null);
                        setCustomerPhone('');
                      }}
                      className={`w-full flex items-center gap-3 p-3 rounded-lg border-2 transition-all ${
                        paymentMethod === 'mobile'
                          ? 'border-violet-500 bg-gradient-to-r from-violet-50 to-purple-50 shadow-md'
                          : 'border-slate-200 bg-white hover:border-violet-300'
                      }`}
                    >
                      <div className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 ${
                        paymentMethod === 'mobile'
                          ? 'bg-gradient-to-br from-violet-500 to-purple-600'
                          : 'bg-slate-100'
                      }`}>
                        <Smartphone className={paymentMethod === 'mobile' ? 'text-white' : 'text-slate-400'} size={16} />
                      </div>
                      <span className={`text-sm font-bold flex-1 text-left ${
                        paymentMethod === 'mobile' ? 'text-violet-700' : 'text-slate-600'
                      }`}>
                        Lengo Pay
                      </span>
                      {paymentMethod === 'mobile' && (
                        <CheckCircle2 size={18} className="text-violet-600" />
                      )}
                    </button>
                  </div>
                </div>
              </div>

              {/* Cash Payment Section */}
              {paymentMethod === 'cash' && showNumpad && (
                <div className="grid grid-cols-2 gap-4 animate-fade-in">
                  {/* Left: Numpad */}
                  <div className="space-y-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-2 uppercase tracking-wide">
                        Montant reçu du client
                      </label>
                      <div className="relative">
                        <input
                          type="text"
                          value={amountPaid}
                          readOnly
                          placeholder="0"
                          className="w-full px-4 py-3 rounded-xl border-2 border-emerald-300 bg-gradient-to-br from-white to-emerald-50 text-2xl font-black text-center text-slate-900 shadow-md focus:outline-none focus:ring-2 focus:ring-emerald-200"
                        />
                        <div className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold text-emerald-600">
                          {currency}
                        </div>
                      </div>
                    </div>

                    {/* Numpad */}
                    <div className="grid grid-cols-3 gap-2">
                      {['1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '0', '00'].map((num) => (
                        <button
                          key={num}
                          onClick={() => handleNumpadClick(num)}
                          className="p-3 bg-gradient-to-br from-slate-50 to-slate-100 hover:from-emerald-50 hover:to-emerald-100 border border-slate-200 hover:border-emerald-300 rounded-lg font-bold text-lg text-slate-900 hover:text-emerald-700 transition-all shadow-sm hover:shadow-md"
                        >
                          {num}
                        </button>
                      ))}
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <button
                        onClick={() => handleNumpadClick('clear')}
                        className="p-2.5 bg-gradient-to-br from-red-50 to-red-100 hover:from-red-100 hover:to-red-200 border border-red-200 text-red-700 rounded-lg font-bold text-sm transition-all shadow-sm hover:shadow-md flex items-center justify-center gap-2"
                      >
                        <X size={16} />
                        Effacer
                      </button>
                      <button
                        onClick={() => handleNumpadClick('backspace')}
                        className="p-2.5 bg-gradient-to-br from-orange-50 to-orange-100 hover:from-orange-100 hover:to-orange-200 border border-orange-200 text-orange-700 rounded-lg font-bold text-sm transition-all shadow-sm hover:shadow-md flex items-center justify-center gap-2"
                      >
                        <Delete size={16} />
                        Retour
                      </button>
                    </div>
                  </div>

                  {/* Right: Change Display */}
                  <div className="flex items-center justify-center">
                    {amountPaid && parseFloat(amountPaid) >= getCartTotal() ? (
                      <div className="relative overflow-hidden p-6 bg-gradient-to-br from-emerald-500 to-teal-600 rounded-xl shadow-lg animate-fade-in w-full h-full flex flex-col items-center justify-center">
                        <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -translate-y-1/2 translate-x-1/2"></div>
                        <div className="relative text-center">
                          <div className="w-16 h-16 bg-white/20 backdrop-blur-sm rounded-xl flex items-center justify-center mx-auto mb-4">
                            <CheckCircle2 size={32} className="text-white" />
                          </div>
                          <span className="block text-sm text-white/80 font-medium mb-2">Monnaie à rendre</span>
                          <span className="text-4xl font-black text-white drop-shadow-lg block">
                            {formatCurrency(getChange(), currency)}
                          </span>
                        </div>
                      </div>
                    ) : (
                      <div className="p-6 bg-gradient-to-br from-slate-100 to-slate-200 rounded-xl border-2 border-dashed border-slate-300 w-full h-full flex flex-col items-center justify-center text-center">
                        <div className="w-16 h-16 bg-slate-300/50 rounded-xl flex items-center justify-center mx-auto mb-4">
                          <Wallet size={32} className="text-slate-400" />
                        </div>
                        <span className="block text-sm text-slate-500 font-medium">Monnaie à rendre</span>
                        <span className="text-2xl font-black text-slate-400 mt-2">---</span>
                        <p className="text-xs text-slate-400 mt-3 max-w-[200px]">
                          Entrez le montant reçu pour calculer la monnaie
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Card Payment Info */}
              {paymentMethod === 'card' && (
                <div className="p-3.5 bg-gradient-to-br from-blue-50 to-indigo-50 border border-blue-200 rounded-xl animate-fade-in">
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 bg-blue-600 rounded-lg flex items-center justify-center flex-shrink-0 shadow-md">
                      <CreditCard size={20} className="text-white" />
                    </div>
                    <div>
                      <h3 className="font-bold text-slate-900 mb-0.5 text-sm">
                        Paiement par carte
                      </h3>
                      <p className="text-xs text-slate-600 leading-relaxed">
                        Veuillez insérer ou présenter la carte du client sur le terminal de paiement.
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* Lengo Pay Options */}
              {paymentMethod === 'mobile' && (
                <div className="space-y-4 animate-fade-in">
                  {!mobilePaymentType ? (
                    <>
                      <label className="block text-xs font-bold text-slate-700 mb-3 uppercase tracking-wide">
                        Sélectionnez le mode de paiement Lengo Pay
                      </label>
                      <div className="grid grid-cols-2 gap-3">
                        {/* Option 1: Par numéro de téléphone */}
                        <button
                          onClick={() => setMobilePaymentType('phone')}
                          className="group p-5 rounded-xl border-2 border-slate-200 bg-white hover:border-violet-400 hover:bg-gradient-to-br hover:from-violet-50 hover:to-purple-50 transition-all duration-300 shadow-sm hover:shadow-lg"
                        >
                          <div className="w-14 h-14 mx-auto mb-3 rounded-xl bg-gradient-to-br from-violet-100 to-purple-100 group-hover:from-violet-500 group-hover:to-purple-600 flex items-center justify-center transition-all shadow-md">
                            <Phone className="text-violet-600 group-hover:text-white transition-colors" size={26} />
                          </div>
                          <h3 className="font-bold text-slate-900 text-sm mb-1 group-hover:text-violet-700 transition-colors">
                            Par numéro
                          </h3>
                          <p className="text-xs text-slate-500 leading-relaxed">
                            Envoyez une demande de retrait au numéro du client
                          </p>
                        </button>

                        {/* Option 2: Par QR code */}
                        <button
                          onClick={() => setMobilePaymentType('qrcode')}
                          className="group p-5 rounded-xl border-2 border-slate-200 bg-white hover:border-violet-400 hover:bg-gradient-to-br hover:from-violet-50 hover:to-purple-50 transition-all duration-300 shadow-sm hover:shadow-lg"
                        >
                          <div className="w-14 h-14 mx-auto mb-3 rounded-xl bg-gradient-to-br from-violet-100 to-purple-100 group-hover:from-violet-500 group-hover:to-purple-600 flex items-center justify-center transition-all shadow-md">
                            <QrCode className="text-violet-600 group-hover:text-white transition-colors" size={26} />
                          </div>
                          <h3 className="font-bold text-slate-900 text-sm mb-1 group-hover:text-violet-700 transition-colors">
                            Par QR code
                          </h3>
                          <p className="text-xs text-slate-500 leading-relaxed">
                            Générez un QR code à scanner par le client
                          </p>
                        </button>
                      </div>
                    </>
                  ) : mobilePaymentType === 'phone' ? (
                    <div className="p-4 bg-gradient-to-br from-violet-50 to-purple-50 border-2 border-violet-200 rounded-xl">
                      <div className="flex items-center gap-3 mb-4">
                        <div className="w-10 h-10 bg-gradient-to-br from-violet-500 to-purple-600 rounded-lg flex items-center justify-center shadow-md">
                          <Phone size={20} className="text-white" />
                        </div>
                        <div className="flex-1">
                          <h3 className="font-bold text-slate-900 text-sm">Paiement par numéro</h3>
                          <p className="text-xs text-slate-600">Demande de retrait via Lengo Pay</p>
                        </div>
                        <button
                          onClick={() => {
                            setMobilePaymentType(null);
                            setCustomerPhone('');
                          }}
                          className="p-1.5 hover:bg-violet-200 rounded-lg transition-colors"
                        >
                          <X size={16} className="text-slate-600" />
                        </button>
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-2">
                          Numéro de téléphone du client
                        </label>
                        <input
                          type="tel"
                          value={customerPhone}
                          onChange={(e) => setCustomerPhone(e.target.value)}
                          placeholder="ex: +224 620 00 00 00"
                          className="w-full px-4 py-3 rounded-lg border-2 border-violet-300 focus:border-violet-500 focus:ring-2 focus:ring-violet-200 outline-none transition-all text-sm"
                        />
                        <p className="text-xs text-slate-500 mt-2">
                          Une demande de retrait sera envoyée à ce numéro via Lengo Pay
                        </p>
                      </div>
                    </div>
                  ) : (
                    <div className="p-3 bg-gradient-to-br from-violet-50 to-purple-50 border-2 border-violet-200 rounded-xl">
                      <div className="flex items-center gap-2 mb-3">
                        <div className="w-8 h-8 bg-gradient-to-br from-violet-500 to-purple-600 rounded-lg flex items-center justify-center shadow-md">
                          <QrCode size={16} className="text-white" />
                        </div>
                        <div className="flex-1">
                          <h3 className="font-bold text-slate-900 text-xs">Paiement par QR code</h3>
                          <p className="text-[10px] text-slate-600">Scan via application Lengo Pay</p>
                        </div>
                        <button
                          onClick={() => {
                            setMobilePaymentType(null);
                            setQrCodeUrl('');
                          }}
                          className="p-1 hover:bg-violet-200 rounded-lg transition-colors"
                        >
                          <X size={14} className="text-slate-600" />
                        </button>
                      </div>
                      <div className="bg-white rounded-lg p-3 border-2 border-dashed border-violet-300">
                        {qrCodeUrl ? (
                          <>
                            <div className="w-48 h-48 mx-auto bg-white rounded-lg flex items-center justify-center p-2 shadow-inner">
                              <img
                                src={qrCodeUrl}
                                alt="QR Code Lengo Pay"
                                className="w-full h-full object-contain"
                              />
                            </div>
                            <div className="mt-2 p-2 bg-gradient-to-br from-violet-50 to-purple-50 rounded-lg border border-violet-200">
                              <p className="text-xs font-bold text-violet-800 text-center mb-0.5">
                                Montant: {formatCurrency(getCartTotal(), currency)}
                              </p>
                              <p className="text-[10px] text-center text-slate-600">
                                Scannez avec Lengo Pay
                              </p>
                            </div>
                          </>
                        ) : (
                          <div className="w-40 h-40 mx-auto bg-gradient-to-br from-slate-100 to-slate-200 rounded-lg flex items-center justify-center">
                            <div className="text-center">
                              <div className="w-10 h-10 border-4 border-violet-500 border-t-transparent rounded-full animate-spin mx-auto mb-2"></div>
                              <p className="text-[10px] text-slate-500 font-medium">
                                Génération du<br />QR code...
                              </p>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="p-5 bg-gradient-to-br from-slate-50 to-slate-100 border-t border-slate-200 flex gap-3">
              <button
                onClick={() => {
                  setShowPaymentModal(false);
                  setShowNumpad(false);
                  setAmountPaid('');
                  setMobilePaymentType(null);
                  setCustomerPhone('');
                  setQrCodeUrl('');
                }}
                disabled={processing}
                className="flex-1 px-5 py-3 rounded-xl border-2 border-slate-300 bg-white hover:bg-slate-50 transition-all font-bold text-sm text-slate-700 disabled:opacity-50 shadow-sm hover:shadow-md"
              >
                Annuler
              </button>
              <button
                onClick={processPayment}
                disabled={
                  processing ||
                  (paymentMethod === 'cash' && (!amountPaid || parseFloat(amountPaid) < getCartTotal())) ||
                  (paymentMethod === 'mobile' && !mobilePaymentType) ||
                  (paymentMethod === 'mobile' && mobilePaymentType === 'phone' && !customerPhone.trim())
                }
                className="flex-1 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white px-5 py-3 rounded-xl font-bold text-sm transition-all shadow-lg hover:shadow-xl disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                {processing ? (
                  <>
                    <div className="w-5 h-5 border-3 border-white border-t-transparent rounded-full animate-spin"></div>
                    Traitement en cours...
                  </>
                ) : (
                  <>
                    <CheckCircle2 size={20} />
                    Confirmer le paiement
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Close Cash Register Modal */}
      {showCloseCashModal && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-fade-in">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-md animate-scale-in overflow-hidden">
            {/* Modal Header - Design Élégant avec #2362B0 */}
            <div className="relative bg-gradient-to-br from-[#2362B0] to-[#1a4d8f] px-6 py-5 overflow-hidden">
              {/* Motif de fond décoratif */}
              <div className="absolute inset-0 opacity-10">
                <div className="absolute top-0 right-0 w-40 h-40 bg-white rounded-full blur-3xl transform translate-x-1/2 -translate-y-1/2"></div>
              </div>

              <div className="relative flex items-center gap-3">
                <div className="flex-shrink-0">
                  <div className="w-12 h-12 bg-white/20 backdrop-blur-xl rounded-xl flex items-center justify-center border border-white/30 shadow-lg">
                    <LogOut size={24} className="text-white" strokeWidth={2.5} />
                  </div>
                </div>
                <div className="flex-1">
                  <h2 className="text-xl font-bold text-white tracking-tight">Fermeture de Caisse</h2>
                  <p className="text-white/80 text-xs font-medium">Session {sessionNumber} • {todayTransactions} ventes</p>
                </div>
              </div>
            </div>

            <div className="p-5 space-y-4 bg-gradient-to-br from-slate-50 to-white">
              {/* Informations de la session - Compact */}
              <div className="bg-white rounded-lg p-4 border border-slate-200 shadow-sm space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-slate-500 font-medium">Boutique</span>
                  <span className="text-sm font-bold text-slate-900">{selectedStoreName}</span>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-xs text-slate-500 font-medium">Date & Heure</span>
                  <span className="text-sm font-bold text-slate-900">
                    {new Date().toLocaleDateString('fr-FR', { day: '2-digit', month: 'short' })} • {new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>

                <div className="pt-2.5 border-t border-slate-200">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold text-slate-700">Total des ventes</span>
                    <span className="text-2xl font-bold text-[#2362B0]">
                      {formatCurrency(todaySales, currency)}
                    </span>
                  </div>
                </div>
              </div>

              {/* Avertissement - Compact */}
              <div className="relative bg-amber-50 border-l-4 border-amber-500 rounded-lg p-3 shadow-sm">
                <div className="flex items-start gap-2.5">
                  <AlertCircle className="text-amber-600 flex-shrink-0 mt-0.5" size={16} />
                  <div className="flex-1">
                    <p className="text-xs font-semibold text-amber-900 mb-0.5">Information</p>
                    <p className="text-xs text-amber-800 leading-relaxed">
                      {shouldRedirectAfterClose
                        ? 'La fermeture terminera votre session et vous redirigera vers le tableau de bord.'
                        : 'Une nouvelle session démarrera automatiquement après confirmation.'
                      }
                    </p>
                  </div>
                </div>
              </div>

              {/* Champ mot de passe - Compact */}
              <div className="bg-white rounded-lg p-4 border border-slate-200 shadow-sm">
                <label className="block mb-2.5">
                  <div className="flex items-center gap-2 mb-1.5">
                    <Shield size={14} className="text-[#2362B0]" />
                    <span className="text-sm font-bold text-slate-900">Authentification requise</span>
                  </div>
                  <p className="text-xs text-slate-500">Saisissez votre mot de passe pour confirmer</p>
                </label>
                <input
                  type="password"
                  value={closePassword}
                  onChange={(e) => setClosePassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full px-3.5 py-2.5 bg-slate-50 border-2 border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2362B0]/50 focus:border-[#2362B0] focus:bg-white text-sm font-medium transition-all placeholder:text-slate-400"
                  autoFocus
                />
              </div>

              {/* Actions - Boutons Compact */}
              <div className="flex gap-3 pt-1">
                <button
                  onClick={() => {
                    setShowCloseCashModal(false);
                    setClosePassword('');
                    setShouldRedirectAfterClose(false);
                  }}
                  disabled={processing}
                  className="flex-1 px-4 py-2.5 bg-white border-2 border-slate-300 hover:border-slate-400 hover:bg-slate-50 text-slate-700 rounded-lg font-semibold text-sm transition-all shadow-sm hover:shadow disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Annuler
                </button>
                <button
                  onClick={handleCloseCash}
                  disabled={processing || !closePassword.trim()}
                  className="flex-1 px-4 py-2.5 bg-gradient-to-r from-[#2362B0] to-[#1a4d8f] hover:from-[#1a4d8f] hover:to-[#153a6f] text-white rounded-lg font-bold text-sm shadow-lg hover:shadow-xl transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {processing ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                      <span>Fermeture...</span>
                    </>
                  ) : (
                    <>
                      <LogOut size={16} strokeWidth={2.5} />
                      <span>{shouldRedirectAfterClose ? 'Fermer et quitter' : 'Confirmer'}</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
