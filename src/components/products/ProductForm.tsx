import { useState, useEffect } from 'react';
import { X, Plus } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useCompanyCurrency } from '../../hooks/useCompanyCurrency';
import { useNumberInput } from '../../hooks/useNumberInput';

interface Category {
  id: string;
  name: string;
}

interface Product {
  id: string;
  name: string;
  code: string | null;
  category_id: string | null;
  description: string;
  unit: string;
  cost_price: number;
  unit_price: number;
  tax_rate: number;
  is_active: boolean;
  barcode?: string | null;
  weight?: number;
  length?: number;
  width?: number;
  height?: number;
  location?: string | null;
  supplier_id?: string | null;
  default_warehouse_id?: string | null;
  track_stock?: boolean;
  low_stock_alert?: boolean;
}

interface ComponentItem {
  id?: string;
  product_id: string;
  product_name: string;
  quantity: number;
  unit_cost: number;
  total_cost: number;
}

interface ProductFormProps {
  type: 'product' | 'service';
  product?: Product | null;
  onClose: () => void;
  onSuccess: () => void;
}

export default function ProductForm({ type, product, onClose, onSuccess }: ProductFormProps) {
  const { currency } = useCompanyCurrency();
  const { handleFocus } = useNumberInput();
  const [activeTab, setActiveTab] = useState<'simple' | 'composed'>('simple');
  const [categories, setCategories] = useState<Category[]>([]);
  const [availableProducts, setAvailableProducts] = useState<Product[]>([]);
  const [componentItems, setComponentItems] = useState<ComponentItem[]>([]);
  const [warehouses, setWarehouses] = useState<any[]>([]);
  const [suppliers, setSuppliers] = useState<any[]>([]);
  const [currentStock, setCurrentStock] = useState<number>(0);

  // État pour le modal de création rapide de catégorie
  const [showCategoryModal, setShowCategoryModal] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [newCategoryDescription, setNewCategoryDescription] = useState('');
  const [isCreatingCategory, setIsCreatingCategory] = useState(false);

  const [formData, setFormData] = useState({
    name: '',
    code: '',
    category_id: '',
    description: '',
    unit: 'unité',
    cost_price: '',
    unit_price: '',
    tax_rate: '18.00',
    is_active: true,
    is_composed: false,
    barcode: '',
    weight: '',
    length: '',
    width: '',
    height: '',
    location: '',
    supplier_id: '',
    default_warehouse_id: '',
    track_stock: true,
    low_stock_alert: true,
    initial_quantity: ''
  });

  const [selectedProducts, setSelectedProducts] = useState<Record<string, { selected: boolean; quantity: string }>>({});

  useEffect(() => {
    fetchCategories();
    fetchWarehouses();
    fetchSuppliers();

    if (!product) {
      setFormData(prev => ({
        ...prev,
        unit: type === 'service' ? 'heure' : 'unité',
        category_id: ''
      }));
    }
  }, [type]);

  useEffect(() => {
    // Charger les produits disponibles d'abord
    fetchAvailableProducts();

    if (product) {
      const categoryId = type === 'product' ? product.category_id : (product as any).service_category_id;
      const isComposed = (product as any).is_composed || false;

      setFormData({
        name: product.name,
        code: product.code || '',
        category_id: categoryId || '',
        description: product.description || '',
        unit: product.unit,
        cost_price: product.cost_price.toString(),
        unit_price: product.unit_price.toString(),
        tax_rate: product.tax_rate.toString(),
        is_active: product.is_active,
        is_composed: isComposed,
        barcode: product.barcode || '',
        weight: product.weight?.toString() || '',
        length: product.length?.toString() || '',
        width: product.width?.toString() || '',
        height: product.height?.toString() || '',
        location: product.location || '',
        supplier_id: product.supplier_id || '',
        default_warehouse_id: product.default_warehouse_id || '',
        track_stock: product.track_stock !== false,
        low_stock_alert: product.low_stock_alert !== false,
        initial_quantity: ''
      });

      // Charger le stock actuel si le produit existe
      if (product.id && product.default_warehouse_id) {
        fetchCurrentStock(product.id, product.default_warehouse_id);
      }

      // Définir l'onglet actif en fonction du type de produit
      setActiveTab(isComposed ? 'composed' : 'simple');

      // Charger les articles composants si c'est un produit composé
      // On le charge après un petit délai pour s'assurer que availableProducts est prêt
      if (isComposed && product.id) {
                setTimeout(() => {
                    fetchComponentItems(product.id);
        }, 100);
      }
    }
  }, [product, type]);

  // Synchroniser selectedProducts avec componentItems
  useEffect(() => {
    
    if (componentItems.length > 0 && availableProducts.length > 0) {
      const newSelected: Record<string, { selected: boolean; quantity: string }> = {};

      componentItems.forEach(item => {
                // Vérifier que le produit composant existe dans availableProducts
        const product = availableProducts.find(p => p.id === item.product_id);
        if (product) {
                    newSelected[item.product_id] = {
            selected: true,
            quantity: item.quantity.toString()
          };
        } else {
                  }
      });

      // Ne mettre à jour que si on a trouvé des produits sélectionnés
      if (Object.keys(newSelected).length > 0) {
                setSelectedProducts(newSelected);
      } else {
              }
    }
  }, [componentItems, availableProducts]);

  // Calculer automatiquement le prix de revient (cost_price) pour les produits composés
  useEffect(() => {
    if (activeTab === 'composed' && availableProducts.length > 0) {
      const selectedCount = Object.keys(selectedProducts).filter(id => selectedProducts[id]?.selected).length;

      if (selectedCount > 0) {
        const totalCost = Object.entries(selectedProducts)
          .filter(([_, data]) => data.selected)
          .reduce((total, [productId, data]) => {
            const product = availableProducts.find(p => p.id === productId);
            if (product) {
              // Utiliser le prix de VENTE (unit_price) et non le prix d'achat (cost_price)
              return total + (product.unit_price * parseFloat(data.quantity || '0'));
            }
            return total;
          }, 0);

        // Mettre à jour automatiquement le coût de revient
        setFormData(prev => ({
          ...prev,
          cost_price: totalCost.toFixed(2)
        }));
      }
    }
  }, [selectedProducts, availableProducts, activeTab]);

  const fetchCategories = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data: profile } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user.id)
        .maybeSingle();

      if (!profile?.company_id) return;

      const tableName = type === 'product' ? 'product_categories' : 'service_categories';
      const { data } = await supabase
        .from(tableName)
        .select('id, name')
        .eq('company_id', profile.company_id)
        .order('name');

      if (data) setCategories(data);
    } catch (error) {
    }
  };

  const handleCreateCategory = async () => {
    if (!newCategoryName.trim()) {
      alert('Veuillez entrer un nom de catégorie');
      return;
    }

    setIsCreatingCategory(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        alert('Utilisateur non authentifié');
        return;
      }

      const { data: profile } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user.id)
        .maybeSingle();

      if (!profile?.company_id) {
        alert('Profil entreprise introuvable');
        return;
      }

      const tableName = type === 'product' ? 'product_categories' : 'service_categories';
      const { data, error } = await supabase
        .from(tableName)
        .insert([{
          name: newCategoryName.trim(),
          description: newCategoryDescription.trim() || null,
          company_id: profile.company_id,
          created_by: user.id
        }])
        .select()
        .single();

      if (error) throw error;

      // Rafraîchir la liste des catégories
      await fetchCategories();

      // Sélectionner automatiquement la nouvelle catégorie
      if (data) {
        setFormData({ ...formData, category_id: data.id });
      }

      // Fermer le modal et réinitialiser
      setShowCategoryModal(false);
      setNewCategoryName('');
      setNewCategoryDescription('');

      alert('Catégorie créée avec succès !');
    } catch (error: any) {
      alert('Erreur lors de la création de la catégorie: ' + error.message);
    } finally {
      setIsCreatingCategory(false);
    }
  };

  const fetchWarehouses = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data: profile } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user.id)
        .maybeSingle();

      if (!profile?.company_id) return;

      const { data } = await supabase
        .from('warehouses')
        .select('id, name, code')
        .eq('company_id', profile.company_id)
        .eq('is_active', true)
        .order('name');

      if (data) setWarehouses(data);
    } catch (error) {
    }
  };

  const fetchSuppliers = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data: profile } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user.id)
        .maybeSingle();

      if (!profile?.company_id) return;

      const { data } = await supabase
        .from('suppliers')
        .select('id, name, code')
        .eq('company_id', profile.company_id)
        .eq('is_active', true)
        .order('name');

      if (data) setSuppliers(data);
    } catch (error) {
    }
  };

  const fetchCurrentStock = async (productId: string, warehouseId: string) => {
    try {
      const { data } = await supabase
        .from('stock_levels')
        .select('quantity')
        .eq('product_id', productId)
        .eq('warehouse_id', warehouseId)
        .maybeSingle();

      if (data) {
        setCurrentStock(data.quantity || 0);
      }
    } catch (error) {
    }
  };

  const fetchAvailableProducts = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data: profile } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user.id)
        .maybeSingle();

      if (!profile?.company_id) return;

      // Récupérer le business_type de l'entreprise
      const { data: companyData } = await supabase
        .from('companies')
        .select('business_type')
        .eq('id', profile.company_id)
        .maybeSingle();

      const businessType = companyData?.business_type || 'both';

      // Construire la requête selon le type d'entreprise
      let query = supabase
        .from('products')
        .select('*')
        .eq('company_id', profile.company_id)
        .eq('is_active', true);

      // Filtrer par type selon le business_type
      if (businessType === 'service') {
        // Entreprise de service : afficher TOUS les articles simples (produits et services)
        // Exclure uniquement les articles composés
      } else if (businessType === 'product') {
        // Entreprise de produit : afficher uniquement les produits simples
        query = query.eq('type', 'product');
      } else {
        // Both (produits + services) : afficher tous les articles simples
      }

      const { data, error } = await query.order('name');

      if (error) {
        return;
      }

      // Filtrer en JavaScript les articles déjà composés
      if (data) {
        const simpleProducts = data.filter(p => !p.is_composed);
                setAvailableProducts(simpleProducts);
      }
    } catch (error) {
          }
  };

  const fetchComponentItems = async (serviceId: string) => {
    try {
      const { data, error } = await supabase
        .from('service_items')
        .select(`
          id,
          product_id,
          quantity,
          unit_cost,
          total_cost,
          products!service_items_product_id_fkey(name)
        `)
        .eq('service_id', serviceId)
        .order('created_at');

      if (error) {
                return;
      }

      if (data && data.length > 0) {
        const items = data.map(item => ({
          id: item.id,
          product_id: item.product_id,
          product_name: (item.products as any).name,
          quantity: item.quantity,
          unit_cost: item.unit_cost,
          total_cost: item.total_cost
        }));
                setComponentItems(items);
      } else {
              }
    } catch (error) {
          }
  };

  const calculateMargin = () => {
    const purchase = parseFloat(formData.cost_price) || 0;
    const selling = parseFloat(formData.unit_price) || 0;
    const marginAmount = selling - purchase;
    const marginPercentage = purchase > 0 ? ((marginAmount / purchase) * 100) : 0;
    return { marginAmount, marginPercentage };
  };

  const calculateTotalCostPrice = () => {
    if (activeTab === 'composed') {
      return Object.entries(selectedProducts)
        .filter(([_, data]) => data.selected)
        .reduce((total, [productId, data]) => {
          const product = availableProducts.find(p => p.id === productId);
          if (product) {
            // Utiliser le prix d'ACHAT pour calculer le coût de revient réel
            return total + (product.cost_price * parseFloat(data.quantity || '0'));
          }
          return total;
        }, 0);
    }
    return componentItems.reduce((sum, item) => sum + (item.unit_cost * item.quantity), 0);
  };

  const calculateTotalSellingPrice = () => {
    if (activeTab === 'composed') {
      return Object.entries(selectedProducts)
        .filter(([_, data]) => data.selected)
        .reduce((total, [productId, data]) => {
          const product = availableProducts.find(p => p.id === productId);
          if (product) {
            return total + (product.unit_price * parseFloat(data.quantity || '0'));
          }
          return total;
        }, 0);
    }
    return componentItems.reduce((sum, item) => sum + item.total_cost, 0);
  };


  useEffect(() => {
    if (activeTab === 'composed') {
      const totalCostPrice = calculateTotalCostPrice();
      const totalSellingPrice = calculateTotalSellingPrice();
      setFormData(prev => ({
        ...prev,
        cost_price: totalCostPrice.toString(),
        unit_price: totalSellingPrice.toString()
      }));
    }
  }, [selectedProducts, activeTab, availableProducts]);

  const handleTabChange = (tab: 'simple' | 'composed') => {
    setActiveTab(tab);
    if (tab === 'composed') {
      const totalCostPrice = calculateTotalCostPrice();
      const totalSellingPrice = calculateTotalSellingPrice();
      setFormData(prev => ({
        ...prev,
        is_composed: true,
        cost_price: totalCostPrice.toString(),
        unit_price: totalSellingPrice.toString()
      }));
    } else {
      setFormData(prev => ({
        ...prev,
        is_composed: false
      }));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Validation pour les articles composés
    if (activeTab === 'composed') {
      const selectedCount = Object.values(selectedProducts).filter(p => p.selected).length;
      if (selectedCount === 0) {
        alert('Veuillez sélectionner au moins un article composant');
        return;
      }
    }

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data: profile } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user.id)
        .maybeSingle();

      if (!profile?.company_id) {
        alert('Vous devez avoir une entreprise associée à votre compte');
        return;
      }

      if (product) {
        const updateData: any = {
          name: formData.name,
          is_composed: activeTab === 'composed'
        };

        // Pour les articles simples, on met à jour tous les champs
        if (activeTab === 'simple') {
          updateData.code = formData.code || null;
          updateData.description = formData.description;
          updateData.unit = formData.unit;
          updateData.cost_price = parseFloat(formData.cost_price) || 0;
          updateData.unit_price = parseFloat(formData.unit_price) || 0;
          updateData.tax_rate = parseFloat(formData.tax_rate);
          updateData.is_active = formData.is_active;

          // Nouveaux champs d'inventaire (uniquement pour les produits)
          if (type === 'product') {
            updateData.barcode = formData.barcode || null;
            updateData.weight = parseFloat(formData.weight) || 0;
            updateData.length = parseFloat(formData.length) || 0;
            updateData.width = parseFloat(formData.width) || 0;
            updateData.height = parseFloat(formData.height) || 0;
            updateData.location = formData.location || null;
            updateData.supplier_id = formData.supplier_id || null;
            updateData.default_warehouse_id = formData.default_warehouse_id || null;
            updateData.track_stock = formData.track_stock;
            updateData.low_stock_alert = formData.low_stock_alert;
            updateData.category_id = formData.category_id || null;
            updateData.service_category_id = null;
          } else {
            updateData.service_category_id = formData.category_id || null;
            updateData.category_id = null;
          }
        } else {
          // Pour les articles composés, on peut mettre une référence et un prix de vente
          updateData.code = formData.code || null;
          updateData.description = formData.description || '';
          updateData.unit = type === 'service' ? 'forfait' : 'unité';
          updateData.cost_price = parseFloat(formData.cost_price) || 0;
          updateData.unit_price = parseFloat(formData.unit_price) || parseFloat(formData.cost_price) || 0;
          updateData.tax_rate = parseFloat(formData.tax_rate) || 0;
          updateData.is_active = formData.is_active;
          updateData.category_id = null;
          updateData.service_category_id = null;
        }

        const { error } = await supabase
          .from('products')
          .update(updateData)
          .eq('id', product.id);

        if (error) throw error;

        // Mettre à jour les articles composants pour les produits/services composés
        if (activeTab === 'composed') {
          // Supprimer les anciens articles
          await supabase
            .from('service_items')
            .delete()
            .eq('service_id', product.id);

          // Convertir selectedProducts en items à insérer
          const selectedItems = Object.entries(selectedProducts)
            .filter(([_, data]) => data.selected && parseFloat(data.quantity || '0') > 0)
            .map(([productId, data]) => {
              const prod = availableProducts.find(p => p.id === productId);
              const quantity = parseFloat(data.quantity || '0');
              // Utiliser le prix de VENTE de l'article (unit_price)
              const unit_cost = prod?.unit_price || 0;
              const total_cost = quantity * unit_cost;
              return {
                company_id: profile.company_id,
                service_id: product.id,
                product_id: productId,
                quantity,
                unit_cost,
                total_cost
              };
            });

          // Ajouter les nouveaux articles
          if (selectedItems.length > 0) {
            const { error: itemsError } = await supabase
              .from('service_items')
              .insert(selectedItems);

            if (itemsError) throw itemsError;
          }
        }

        alert(`${type === 'product' ? 'Produit' : 'Service'} modifié avec succès`);
      } else {
        // Construire les données avec tous les champs nécessaires dès le départ
        const insertData: any = {
          company_id: profile.company_id,
          type: type,
          name: formData.name.trim(),
          code: formData.code?.trim() || null,
          description: formData.description?.trim() || '',
          unit: formData.unit || (type === 'service' ? 'heure' : 'unité'),
          cost_price: parseFloat(formData.cost_price) || 0,
          unit_price: parseFloat(formData.unit_price) || 0,
          tax_rate: parseFloat(formData.tax_rate) || 0,
          is_active: formData.is_active !== false,
          is_composed: activeTab === 'composed',
          category_id: null,
          service_category_id: null
        };

        // Définir les catégories selon le type et l'onglet actif
        if (activeTab === 'simple') {
          if (type === 'product' && formData.category_id) {
            insertData.category_id = formData.category_id;
                      } else if (type === 'service' && formData.category_id) {
            insertData.service_category_id = formData.category_id;
                      }

          // Nouveaux champs d'inventaire (uniquement pour les produits)
          if (type === 'product') {
            insertData.barcode = formData.barcode?.trim() || null;
            insertData.weight = parseFloat(formData.weight) || 0;
            insertData.length = parseFloat(formData.length) || 0;
            insertData.width = parseFloat(formData.width) || 0;
            insertData.height = parseFloat(formData.height) || 0;
            insertData.location = formData.location?.trim() || null;
            insertData.supplier_id = formData.supplier_id || null;
            insertData.default_warehouse_id = formData.default_warehouse_id || null;
            insertData.track_stock = formData.track_stock !== false;
            insertData.low_stock_alert = formData.low_stock_alert !== false;
          }

          // Pour les articles simples, utiliser l'unité du formulaire
          insertData.unit = formData.unit;
        } else {
          // Pour les articles composés, utiliser une unité par défaut
          insertData.unit = type === 'service' ? 'forfait' : 'unité';
        }

                
        const { data: newItem, error } = await supabase
          .from('products')
          .insert(insertData)
          .select()
          .single();

        if (error) {
                              throw error;
        }

        
        // Ajouter les articles composants pour les produits/services composés
        if (activeTab === 'composed' && newItem) {
          // Convertir selectedProducts en items à insérer
          const selectedItems = Object.entries(selectedProducts)
            .filter(([_, data]) => data.selected && parseFloat(data.quantity || '0') > 0)
            .map(([productId, data]) => {
              const prod = availableProducts.find(p => p.id === productId);
              const quantity = parseFloat(data.quantity || '0');
              // Utiliser le prix de VENTE de l'article (unit_price)
              const unit_cost = prod?.unit_price || 0;
              const total_cost = quantity * unit_cost;
              return {
                company_id: profile.company_id,
                service_id: newItem.id,
                product_id: productId,
                quantity,
                unit_cost,
                total_cost
              };
            });

          if (selectedItems.length > 0) {
            const { error: itemsError } = await supabase
              .from('service_items')
              .insert(selectedItems);

            if (itemsError) throw itemsError;
          }
        }

        // Créer l'entrée de stock initiale si une quantité et un entrepôt sont fournis
        if (type === 'product' && newItem && formData.default_warehouse_id && formData.initial_quantity) {
          const initialQty = parseFloat(formData.initial_quantity);
          if (initialQty > 0) {
            const { error: stockError } = await supabase
              .from('stock_levels')
              .insert({
                company_id: profile.company_id,
                product_id: newItem.id,
                warehouse_id: formData.default_warehouse_id,
                quantity: initialQty,
                min_quantity: 0,
                reorder_point: 0,
                reorder_quantity: 0
              });

            if (stockError) {
                            // Ne pas bloquer la création du produit si l'ajout du stock échoue
            }
          }
        }

        alert(`${type === 'product' ? 'Produit' : 'Service'} ajouté avec succès`);
      }

      await onSuccess();
      onClose();
    } catch (error: any) {
      
      let errorMessage = `Erreur lors de la ${product ? 'modification' : 'création'} du ${type === 'product' ? 'produit' : 'service'}`;

      if (error?.message) {
        errorMessage += `\n\nDétails: ${error.message}`;
      }

      if (error?.code) {
        errorMessage += `\nCode: ${error.code}`;
      }

      if (error?.details) {
        errorMessage += `\nDétails techniques: ${error.details}`;
      }

      alert(errorMessage);
    }
  };

  const { marginAmount, marginPercentage } = calculateMargin();

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl max-w-3xl w-full max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 rounded-t-xl px-6 py-4 flex justify-between items-center" style={{ backgroundColor: '#2362B0' }}>
          <h2 className="text-xl font-bold text-white">
            {product ? 'Modifier' : type === 'product' ? 'Nouveau Produit' : 'Nouveau Service'}
          </h2>
          <button
            onClick={onClose}
            className="text-white hover:text-white hover:opacity-80 transition-opacity"
          >
            <X size={24} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {/* Onglets pour Simple ou Composé */}
          <div className="border-b border-gray-200 mb-6">
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => !product && handleTabChange('simple')}
                disabled={!!product}
                className={`px-6 py-3 font-medium transition-colors relative ${
                  activeTab === 'simple'
                    ? 'text-[#2362B0] border-b-2 border-[#2362B0]'
                    : 'text-gray-600 hover:text-gray-900'
                } ${product ? 'opacity-50 cursor-not-allowed' : ''}`}
              >
                {type === 'product' ? 'Produit' : 'Service'} Simple
              </button>
              <button
                type="button"
                onClick={() => !product && handleTabChange('composed')}
                disabled={!!product}
                className={`px-6 py-3 font-medium transition-colors relative ${
                  activeTab === 'composed'
                    ? 'text-[#2362B0] border-b-2 border-[#2362B0]'
                    : 'text-gray-600 hover:text-gray-900'
                } ${product ? 'opacity-50 cursor-not-allowed' : ''}`}
              >
                {type === 'product' ? 'Produit' : 'Service'} Composé
              </button>
            </div>
            {product && (
              <p className="text-xs text-gray-500 mt-2 italic">
                Le type d'article ne peut pas être modifié après création
              </p>
            )}
          </div>

          {/* Nom - Toujours affiché */}
          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Nom {activeTab === 'composed' ? `du ${type === 'product' ? 'produit' : 'service'} composé` : `${type === 'product' ? 'du produit' : 'du service'}`} *
            </label>
            <input
              type="text"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#2362B0] focus:border-transparent text-lg font-semibold"
              placeholder={activeTab === 'composed' ? 'Ex: Pack Maintenance Complète' : ''}
              required
            />
            {activeTab === 'composed' && (
              <p className="text-sm text-gray-500 mt-1">
                Ce nom sera affiché en gras sur vos devis et factures
              </p>
            )}
          </div>

          {/* Champs détaillés - Uniquement pour articles simples */}
          {activeTab === 'simple' && (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Référence / SKU
                  </label>
                  <input
                    type="text"
                    value={formData.code}
                    onChange={(e) => setFormData({ ...formData, code: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#2362B0] focus:border-transparent"
                    placeholder="Ex: PROD-001"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Catégorie
                  </label>
                  <div className="flex gap-2">
                    <select
                      value={formData.category_id}
                      onChange={(e) => setFormData({ ...formData, category_id: e.target.value })}
                      className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#2362B0] focus:border-transparent"
                    >
                      <option value="">-- Sans catégorie --</option>
                      {categories.map((cat) => (
                        <option key={cat.id} value={cat.id}>
                          {cat.name}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() => setShowCategoryModal(true)}
                      className="px-3 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors flex items-center justify-center"
                      title="Ajouter une nouvelle catégorie"
                    >
                      <Plus size={20} />
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Unité
                  </label>
                  <select
                    value={formData.unit}
                    onChange={(e) => setFormData({ ...formData, unit: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#2362B0] focus:border-transparent"
                  >
                    <option value="unité">Unité</option>
                    <option value="pièce">Pièce</option>
                    <option value="kg">Kilogramme</option>
                    <option value="litre">Litre</option>
                    <option value="mètre">Mètre</option>
                    <option value="heure">Heure</option>
                    <option value="jour">Jour</option>
                    <option value="forfait">Forfait</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Statut
                  </label>
                  <select
                    value={formData.is_active ? 'active' : 'inactive'}
                    onChange={(e) => setFormData({ ...formData, is_active: e.target.value === 'active' })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#2362B0] focus:border-transparent"
                  >
                    <option value="active">Actif</option>
                    <option value="inactive">Inactif</option>
                  </select>
                </div>
              </div>

              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Description
                </label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#2362B0] focus:border-transparent"
                  rows={3}
                />
              </div>
            </>
          )}

          {/* Section Gestion d'Inventaire - Uniquement pour produits simples et type product */}
          {activeTab === 'simple' && type === 'product' && (
            <div className="border-t border-gray-200 pt-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Gestion d'Inventaire</h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Code-barres / EAN
                  </label>
                  <input
                    type="text"
                    value={formData.barcode}
                    onChange={(e) => setFormData({ ...formData, barcode: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#2362B0] focus:border-transparent"
                    placeholder="Ex: 1234567890123"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Entrepôt par défaut
                  </label>
                  <select
                    value={formData.default_warehouse_id}
                    onChange={(e) => {
                      setFormData({ ...formData, default_warehouse_id: e.target.value });
                      if (product?.id && e.target.value) {
                        fetchCurrentStock(product.id, e.target.value);
                      }
                    }}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#2362B0] focus:border-transparent"
                  >
                    <option value="">-- Sélectionner un entrepôt --</option>
                    {warehouses.map((warehouse) => (
                      <option key={warehouse.id} value={warehouse.id}>
                        {warehouse.name} ({warehouse.code})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Fournisseur principal
                  </label>
                  <select
                    value={formData.supplier_id}
                    onChange={(e) => setFormData({ ...formData, supplier_id: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#2362B0] focus:border-transparent"
                  >
                    <option value="">-- Aucun fournisseur --</option>
                    {suppliers.map((supplier) => (
                      <option key={supplier.id} value={supplier.id}>
                        {supplier.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Emplacement dans l'entrepôt
                  </label>
                  <input
                    type="text"
                    value={formData.location}
                    onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#2362B0] focus:border-transparent"
                    placeholder="Ex: Allée A - Rayon 3 - Étagère 2"
                  />
                </div>

                {!product && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Quantité initiale en stock
                    </label>
                    <input
                      type="number"
                      value={formData.initial_quantity}
                      onFocus={handleFocus}
                      onChange={(e) => setFormData({ ...formData, initial_quantity: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#2362B0] focus:border-transparent"
                      min="0"
                      step="0.01"
                      placeholder="0"
                    />
                    <p className="text-xs text-gray-500 mt-1">
                      Quantité à ajouter dans l'entrepôt sélectionné
                    </p>
                  </div>
                )}
              </div>

              <div className="mt-4 border-t border-gray-200 pt-4">
                <h4 className="text-md font-medium text-gray-900 mb-3">Dimensions et Poids</h4>
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Poids (kg)
                    </label>
                    <input
                      type="number"
                      value={formData.weight}
                      onFocus={handleFocus}
                      onChange={(e) => setFormData({ ...formData, weight: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#2362B0] focus:border-transparent"
                      min="0"
                      step="0.01"
                      placeholder="0.00"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Longueur (cm)
                    </label>
                    <input
                      type="number"
                      value={formData.length}
                      onFocus={handleFocus}
                      onChange={(e) => setFormData({ ...formData, length: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#2362B0] focus:border-transparent"
                      min="0"
                      step="0.01"
                      placeholder="0.00"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Largeur (cm)
                    </label>
                    <input
                      type="number"
                      value={formData.width}
                      onFocus={handleFocus}
                      onChange={(e) => setFormData({ ...formData, width: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#2362B0] focus:border-transparent"
                      min="0"
                      step="0.01"
                      placeholder="0.00"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Hauteur (cm)
                    </label>
                    <input
                      type="number"
                      value={formData.height}
                      onFocus={handleFocus}
                      onChange={(e) => setFormData({ ...formData, height: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#2362B0] focus:border-transparent"
                      min="0"
                      step="0.01"
                      placeholder="0.00"
                    />
                  </div>
                </div>
              </div>

              <div className="mt-4 border-t border-gray-200 pt-4">
                <h4 className="text-md font-medium text-gray-900 mb-3">Options de suivi</h4>
                <div className="space-y-3">
                  <div className="flex items-center">
                    <input
                      type="checkbox"
                      id="track_stock"
                      checked={formData.track_stock}
                      onChange={(e) => setFormData({ ...formData, track_stock: e.target.checked })}
                      className="w-4 h-4 text-[#2362B0] border-gray-300 rounded focus:ring-[#2362B0]"
                    />
                    <label htmlFor="track_stock" className="ml-2 text-sm text-gray-700">
                      Suivre le stock pour ce produit
                    </label>
                  </div>

                  <div className="flex items-center">
                    <input
                      type="checkbox"
                      id="low_stock_alert"
                      checked={formData.low_stock_alert}
                      onChange={(e) => setFormData({ ...formData, low_stock_alert: e.target.checked })}
                      className="w-4 h-4 text-[#2362B0] border-gray-300 rounded focus:ring-[#2362B0]"
                    />
                    <label htmlFor="low_stock_alert" className="ml-2 text-sm text-gray-700">
                      Activer les alertes de stock faible
                    </label>
                  </div>
                </div>
              </div>

              {product?.id && formData.default_warehouse_id && (
                <div className="mt-4 bg-gradient-to-r from-blue-50 to-green-50 border-2 border-blue-300 rounded-lg p-5 shadow-sm">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-semibold text-gray-800">Stock actuel</p>
                      <p className="text-xs text-gray-600 mt-1">
                        Dans l'entrepôt sélectionné
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-3xl font-bold text-[#2362B0]">
                        {currentStock.toLocaleString('fr-FR')}
                      </p>
                      <p className="text-xs text-gray-600 font-medium">{formData.unit}</p>
                    </div>
                  </div>
                  <div className="mt-3 pt-3 border-t border-blue-200">
                    <p className="text-xs text-gray-600">
                      💡 Pour modifier le stock, utilisez la section "Gestion des Stocks" dans le menu principal
                    </p>
                  </div>
                </div>
              )}

              {!product && formData.default_warehouse_id && (
                <div className="mt-4 bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                  <p className="text-sm text-yellow-800 font-medium">
                    ℹ️ Conseil : Renseignez la quantité initiale
                  </p>
                  <p className="text-xs text-yellow-700 mt-1">
                    Si vous indiquez une quantité initiale, elle sera automatiquement ajoutée à l'entrepôt sélectionné lors de la création du produit.
                  </p>
                </div>
              )}
            </div>
          )}

          {activeTab === 'simple' && (
            <div className="border-t border-gray-200 pt-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Prix et Marges</h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Prix d'achat / Coût ({currency}) *
                  </label>
                  <input
                    type="number"
                    value={formData.cost_price}
                    onFocus={handleFocus}
                    onChange={(e) => setFormData({ ...formData, cost_price: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#2362B0] focus:border-transparent"
                    min="0"
                    step="0.01"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Prix de vente ({currency}) *
                  </label>
                  <input
                    type="number"
                    value={formData.unit_price}
                    onFocus={handleFocus}
                    onChange={(e) => setFormData({ ...formData, unit_price: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#2362B0] focus:border-transparent"
                    min="0"
                    step="0.01"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Taux de TVA (%)
                  </label>
                  <input
                    type="number"
                    value={formData.tax_rate}
                    onFocus={handleFocus}
                    onChange={(e) => setFormData({ ...formData, tax_rate: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#2362B0] focus:border-transparent"
                    min="0"
                    max="100"
                    step="0.01"
                  />
                </div>
              </div>

              <div className="mt-6 bg-gradient-to-r from-green-50 to-blue-50 border border-green-200 rounded-lg p-4">
                <h4 className="font-semibold text-gray-900 mb-3">Calcul de la marge</h4>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm text-gray-600 mb-1">Marge en montant</p>
                    <p className="text-2xl font-bold text-green-600">
                      {marginAmount.toLocaleString('fr-FR', {
                        minimumFractionDigits: 0,
                        maximumFractionDigits: 0
                      })} {currency}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600 mb-1">Marge en pourcentage</p>
                    <p className="text-2xl font-bold text-[#2362B0]">
                      {marginPercentage.toFixed(2)} %
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'composed' && (
            <div className="border-t border-gray-200 pt-6">
              <div className="mb-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Informations de base</h3>
                <div className="grid grid-cols-2 gap-4 mb-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Nom du {type === 'product' ? 'produit' : 'service'} *
                    </label>
                    <input
                      type="text"
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#2362B0] focus:border-transparent"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Référence / Code article
                    </label>
                    <input
                      type="text"
                      value={formData.code}
                      onChange={(e) => setFormData({ ...formData, code: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#2362B0] focus:border-transparent"
                      placeholder="Ex: PROD-001"
                    />
                  </div>
                </div>

                {/* Description */}
                <div className="mt-4">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Description
                  </label>
                  <textarea
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    rows={3}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#2362B0] focus:border-transparent"
                    placeholder="Description détaillée du produit/service composé"
                  />
                </div>
              </div>

              <div className="mb-4 border-t border-gray-200 pt-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-2">Articles composants</h3>
                <p className="text-sm text-gray-500 mb-4">
                  {type === 'product' ? 'Sélectionnez les produits qui composent ce produit' : 'Sélectionnez les produits nécessaires pour réaliser ce service'}
                </p>
              </div>

              {availableProducts.length > 0 ? (
                <div className="space-y-3 max-h-96 overflow-y-auto border border-gray-200 rounded-lg p-4">
                  {availableProducts.map((availProduct) => {
                    const isSelected = selectedProducts[availProduct.id]?.selected || false;
                    const quantity = selectedProducts[availProduct.id]?.quantity || '1';

                    return (
                      <div
                        key={availProduct.id}
                        className={`flex items-center gap-4 p-3 rounded-lg border transition-colors ${
                          isSelected ? 'bg-blue-50 border-blue-300' : 'bg-white border-gray-200 hover:border-gray-300'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={(e) => {
                            const newSelected = { ...selectedProducts };
                            if (e.target.checked) {
                              newSelected[availProduct.id] = { selected: true, quantity: '1' };
                            } else {
                              delete newSelected[availProduct.id];
                            }
                            setSelectedProducts(newSelected);
                          }}
                          className="w-5 h-5 text-[#2362B0] border-gray-300 rounded focus:ring-[#2362B0]"
                        />

                        <div className="flex-1 min-w-0">
                          <p className="font-medium text-gray-900 truncate">{availProduct.name}</p>
                          <p className="text-sm text-gray-500">
                            Prix de vente: {availProduct.unit_price.toLocaleString('fr-FR', {
                              minimumFractionDigits: 0,
                              maximumFractionDigits: 0
                            })} {currency}
                          </p>
                        </div>

                        {isSelected && (
                          <div className="flex items-center gap-2">
                            <label className="text-sm font-medium text-gray-700 whitespace-nowrap">
                              Qté:
                            </label>
                            <input
                              type="number"
                              value={quantity}
                              onChange={(e) => {
                                const newSelected = { ...selectedProducts };
                                newSelected[availProduct.id] = {
                                  selected: true,
                                  quantity: e.target.value
                                };
                                setSelectedProducts(newSelected);
                              }}
                              className="w-24 px-2 py-1 border border-gray-300 rounded focus:ring-2 focus:ring-[#2362B0] focus:border-transparent text-sm"
                              min="0"
                              step="0.01"
                            />
                          </div>
                        )}

                        {isSelected && (
                          <div className="text-right min-w-[100px]">
                            <p className="text-sm font-semibold text-[#2362B0]">
                              {(availProduct.unit_price * parseFloat(quantity || '0')).toLocaleString('fr-FR', {
                                minimumFractionDigits: 0,
                                maximumFractionDigits: 0
                              })} {currency}
                            </p>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="text-center py-12 text-gray-500 bg-yellow-50 rounded-lg border-2 border-dashed border-yellow-300">
                  <p className="text-lg font-semibold text-yellow-800">
                    Aucun article disponible
                  </p>
                  <p className="text-sm mt-2 text-yellow-700">
                    Pour créer un {type === 'product' ? 'produit' : 'service'} composé, vous devez d'abord :
                  </p>
                  <ul className="text-sm mt-3 text-left max-w-md mx-auto space-y-1 text-yellow-700">
                    <li>1. Créer des articles simples (onglet "{type === 'product' ? 'Produit' : 'Service'} Simple")</li>
                    <li>2. S'assurer qu'ils sont actifs</li>
                    <li>3. Revenir créer votre article composé</li>
                  </ul>
                </div>
              )}

              {Object.keys(selectedProducts).filter(id => selectedProducts[id].selected).length > 0 && (() => {
                // Calcul du prix de revient total (somme des prix d'ACHAT des composants)
                const totalCostPrice = Object.entries(selectedProducts)
                  .filter(([_, data]) => data.selected)
                  .reduce((total, [productId, data]) => {
                    const product = availableProducts.find(p => p.id === productId);
                    if (product) {
                      return total + (product.cost_price * parseFloat(data.quantity || '0'));
                    }
                    return total;
                  }, 0);

                // Calcul du prix de vente total suggéré (somme des prix de VENTE des composants)
                const totalSellingPrice = Object.entries(selectedProducts)
                  .filter(([_, data]) => data.selected)
                  .reduce((total, [productId, data]) => {
                    const product = availableProducts.find(p => p.id === productId);
                    if (product) {
                      return total + (product.unit_price * parseFloat(data.quantity || '0'));
                    }
                    return total;
                  }, 0);

                // Prix de vente du produit composé (depuis le formulaire ou calculé)
                const finalSellingPrice = parseFloat(formData.unit_price) || totalSellingPrice;

                // Calcul de la marge totale (prix de vente final - prix de revient)
                const totalMargin = finalSellingPrice - totalCostPrice;
                const marginPercentage = totalCostPrice > 0 ? (totalMargin / totalCostPrice) * 100 : 0;

                return (
                  <div className="mt-6 space-y-4">
                    {/* Résumé financier */}
                    <div className="bg-gradient-to-r from-blue-50 to-purple-50 border border-blue-200 rounded-lg p-5">
                      <h4 className="font-bold text-gray-900 mb-4 text-lg">📊 Résumé financier du {type === 'product' ? 'produit' : 'service'} composé</h4>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {/* Prix de revient total */}
                        <div className="bg-white rounded-lg p-4 shadow-sm border border-gray-200">
                          <p className="text-sm text-gray-600 mb-1 font-medium">💰 Prix de revient total</p>
                          <p className="text-2xl font-bold text-orange-600">
                            {totalCostPrice.toLocaleString('fr-FR', {
                              minimumFractionDigits: 0,
                              maximumFractionDigits: 0
                            })} {currency}
                          </p>
                          <p className="text-xs text-gray-500 mt-1">
                            Somme des prix d'achat des {Object.keys(selectedProducts).filter(id => selectedProducts[id].selected).length} articles
                          </p>
                        </div>

                        {/* Prix de vente final */}
                        <div className="bg-white rounded-lg p-4 shadow-sm border border-gray-200">
                          <p className="text-sm text-gray-600 mb-1 font-medium">💵 Prix de vente final</p>
                          <p className="text-2xl font-bold text-[#2362B0]">
                            {finalSellingPrice.toLocaleString('fr-FR', {
                              minimumFractionDigits: 0,
                              maximumFractionDigits: 0
                            })} {currency}
                          </p>
                          <p className="text-xs text-gray-500 mt-1">
                            Prix auquel vous vendrez ce {type === 'product' ? 'produit' : 'service'}
                          </p>
                        </div>

                        {/* Marge en montant */}
                        <div className="bg-white rounded-lg p-4 shadow-sm border border-gray-200">
                          <p className="text-sm text-gray-600 mb-1 font-medium">📈 Marge totale (montant)</p>
                          <p className={`text-2xl font-bold ${totalMargin >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                            {totalMargin.toLocaleString('fr-FR', {
                              minimumFractionDigits: 0,
                              maximumFractionDigits: 0
                            })} {currency}
                          </p>
                          <p className="text-xs text-gray-500 mt-1">
                            Différence vente - achat
                          </p>
                        </div>

                        {/* Marge en pourcentage */}
                        <div className="bg-white rounded-lg p-4 shadow-sm border border-gray-200">
                          <p className="text-sm text-gray-600 mb-1 font-medium">📊 Marge totale (%)</p>
                          <p className={`text-2xl font-bold ${marginPercentage >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                            {marginPercentage.toFixed(2)} %
                          </p>
                          <p className="text-xs text-gray-500 mt-1">
                            Taux de marge sur coût
                          </p>
                        </div>
                      </div>

                      {/* Avertissement si marge négative */}
                      {totalMargin < 0 && (
                        <div className="mt-4 bg-red-50 border border-red-200 rounded-lg p-3">
                          <p className="text-sm text-red-800 font-semibold">
                            ⚠️ Attention : La marge est négative ! Vous vendez à perte.
                          </p>
                          <p className="text-xs text-red-700 mt-1">
                            Augmentez les prix de vente des articles composants ou ajustez votre stratégie de prix.
                          </p>
                        </div>
                      )}
                    </div>

                    {/* Informations de tarification */}
                    <div className="bg-white border border-gray-300 rounded-lg p-4 space-y-4">
                      {/* Note sur le coût de revient */}
                      <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                        <p className="text-sm text-blue-800 font-semibold">
                          ℹ️ Le prix de revient ({totalCostPrice.toLocaleString('fr-FR')} {currency}) est calculé automatiquement
                        </p>
                        <p className="text-xs text-blue-700 mt-1">
                          Il représente la somme des prix d'achat de tous les articles composants (leur coût réel)
                        </p>
                      </div>

                      {/* Champ prix de vente */}
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Prix de vente final du {type === 'product' ? 'produit' : 'service'} composé ({currency}) *
                        </label>
                        <input
                          type="number"
                          value={formData.unit_price}
                          onFocus={handleFocus}
                          onChange={(e) => setFormData({ ...formData, unit_price: e.target.value })}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#2362B0] focus:border-transparent"
                          min="0"
                          step="0.01"
                          placeholder={totalCostPrice.toString()}
                          required
                        />
                        <p className="text-xs text-gray-500 mt-2">
                          💡 Astuce : Le prix de revient est {totalCostPrice.toLocaleString('fr-FR')} {currency}. Ajoutez une marge pour définir votre prix de vente final.
                        </p>
                      </div>

                      {/* Champ TVA */}
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Taux de TVA (%) *
                        </label>
                        <input
                          type="number"
                          value={formData.tax_rate}
                          onChange={(e) => setFormData({ ...formData, tax_rate: e.target.value })}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#2362B0] focus:border-transparent"
                          min="0"
                          max="100"
                          step="0.01"
                          placeholder="0"
                          required
                        />
                      </div>
                    </div>
                  </div>
                );
              })()}
            </div>
          )}

          <div className="flex gap-3 justify-end border-t border-gray-200 pt-6">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
            >
              Annuler
            </button>
            <button
              type="submit"
              className="text-white px-6 py-2 rounded-lg transition-colors"
              style={{ backgroundColor: '#2362B0' }}
              onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#1a4d8f'}
              onMouseLeave={(e) => e.currentTarget.style.backgroundColor = '#2362B0'}
            >
              {product ? 'Mettre à jour' : 'Enregistrer'}
            </button>
          </div>
        </form>
      </div>

      {/* Modal de création rapide de catégorie */}
      {showCategoryModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[60] p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between p-6 border-b border-gray-200">
              <h3 className="text-xl font-bold text-gray-900">
                Nouvelle Catégorie
              </h3>
              <button
                onClick={() => {
                  setShowCategoryModal(false);
                  setNewCategoryName('');
                  setNewCategoryDescription('');
                }}
                className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
              >
                <X size={24} className="text-gray-500" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Nom de la catégorie <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={newCategoryName}
                  onChange={(e) => setNewCategoryName(e.target.value)}
                  onKeyPress={(e) => {
                    if (e.key === 'Enter' && !isCreatingCategory && newCategoryName.trim()) {
                      handleCreateCategory();
                    }
                  }}
                  placeholder={type === 'product' ? 'Ex: Électronique' : 'Ex: Consultation'}
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#2362B0] focus:border-transparent"
                  autoFocus
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Description
                </label>
                <textarea
                  value={newCategoryDescription}
                  onChange={(e) => setNewCategoryDescription(e.target.value)}
                  placeholder={type === 'product' ? 'Ex: Produits électroniques et accessoires' : 'Ex: Services de consultation et conseil'}
                  rows={3}
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#2362B0] focus:border-transparent resize-none"
                />
              </div>

              <div className="flex gap-3 justify-end pt-4">
                <button
                  type="button"
                  onClick={() => {
                    setShowCategoryModal(false);
                    setNewCategoryName('');
                    setNewCategoryDescription('');
                  }}
                  className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
                  disabled={isCreatingCategory}
                >
                  Annuler
                </button>
                <button
                  type="button"
                  onClick={handleCreateCategory}
                  disabled={isCreatingCategory || !newCategoryName.trim()}
                  className="px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors disabled:bg-gray-400 disabled:cursor-not-allowed flex items-center gap-2"
                >
                  {isCreatingCategory ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                      Création...
                    </>
                  ) : (
                    <>
                      <Plus size={18} />
                      Créer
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
