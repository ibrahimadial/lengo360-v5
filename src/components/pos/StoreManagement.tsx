import { useState, useEffect } from 'react';
import { Store, Plus, X, Edit2, Trash2, Save, Settings, DollarSign, Clock, CheckCircle2, AlertCircle, Warehouse } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { formatCurrency } from '../../utils/formatCurrency';

interface Store {
  id: string;
  name: string;
  code: string;
  address: string;
  city: string;
  phone: string;
  manager_id: string | null;
  manager_name?: string;
  type: string;
  pos_enabled: boolean;
  is_active: boolean;
  assigned_warehouses?: string[];
}

interface WarehouseInfo {
  id: string;
  name: string;
  code: string;
  city: string;
}

interface Employee {
  id: string;
  first_name: string;
  last_name: string;
  full_name?: string;
  position: string;
}

interface POSRegister {
  id: string;
  store_id: string;
  register_number: string;
  name: string;
  status: string;
  opening_balance: number;
  current_balance: number;
}

interface POSSession {
  id: string;
  store_id: string;
  register_id: string;
  employee_id: string;
  session_number: string;
  status: string;
  opening_time: string;
  closing_time: string;
  opening_balance: number;
  closing_balance: number;
  total_sales: number;
  total_transactions: number;
  employee_name?: string;
  store_name?: string;
  register_name?: string;
}

export default function StoreManagement() {
  const { user } = useAuth();
  const [companyId, setCompanyId] = useState<string>('');
  const [currency, setCurrency] = useState<string>('GNF');
  const [stores, setStores] = useState<Store[]>([]);
  const [warehouses, setWarehouses] = useState<WarehouseInfo[]>([]);
  const [registers, setRegisters] = useState<POSRegister[]>([]);
  const [sessions, setSessions] = useState<POSSession[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<'stores' | 'registers' | 'sessions'>('stores');

  const [showStoreModal, setShowStoreModal] = useState(false);
  const [showRegisterModal, setShowRegisterModal] = useState(false);
  const [editingStore, setEditingStore] = useState<Store | null>(null);
  const [editingRegister, setEditingRegister] = useState<POSRegister | null>(null);

  const [storeForm, setStoreForm] = useState({
    name: '',
    code: '',
    address: '',
    city: '',
    phone: '',
    manager_id: '',
    pos_enabled: true,
    assigned_warehouses: [] as string[]
  });

  const [registerForm, setRegisterForm] = useState({
    store_id: '',
    register_number: '',
    name: '',
    opening_balance: 0
  });

  useEffect(() => {
    loadCompanyData();
  }, [user]);

  useEffect(() => {
    if (companyId) {
      loadStores();
      loadWarehouses();
      loadRegisters();
      loadSessions();
      loadEmployees();
    }
  }, [companyId]);

  const loadCompanyData = async () => {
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
    }
  };

  const loadStores = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('warehouses')
        .select(`
          *,
          employees!warehouses_manager_id_fkey(first_name, last_name)
        `)
        .eq('company_id', companyId)
        .eq('type', 'store')
        .order('name');

      if (error) throw error;

      // Charger les assignations d'entrepôts pour chaque boutique
      const storeIds = (data || []).map(s => s.id);
      const { data: assignments } = await supabase
        .from('store_warehouse_assignments')
        .select('store_id, warehouse_id')
        .in('store_id', storeIds);

      const formattedStores = (data || []).map(store => ({
        ...store,
        manager_name: store.employees
          ? `${store.employees.first_name} ${store.employees.last_name}`
          : '',
        assigned_warehouses: (assignments || [])
          .filter(a => a.store_id === store.id)
          .map(a => a.warehouse_id)
      }));

      setStores(formattedStores);
    } catch (error) {
          } finally {
      setLoading(false);
    }
  };

  const loadWarehouses = async () => {
    try {
      const { data, error } = await supabase
        .from('warehouses')
        .select('id, name, code, city')
        .eq('company_id', companyId)
        .eq('type', 'warehouse')
        .eq('is_active', true)
        .order('name');

      if (error) throw error;
      setWarehouses(data || []);
    } catch (error) {
          }
  };

  const loadEmployees = async () => {
    try {
      const { data, error } = await supabase
        .from('employees')
        .select('id, first_name, last_name, position')
        .eq('company_id', companyId)
        .eq('status', 'active')
        .order('first_name');

      if (error) throw error;

      const formattedEmployees = (data || []).map(emp => ({
        ...emp,
        full_name: `${emp.first_name} ${emp.last_name}`
      }));

      setEmployees(formattedEmployees);
    } catch (error) {
          }
  };

  const loadRegisters = async () => {
    try {
      const { data, error } = await supabase
        .from('pos_registers')
        .select('*')
        .eq('company_id', companyId)
        .order('created_at', { ascending: false });

      if (error) {
                throw error;
      }
      setRegisters(data || []);
    } catch (error: any) {
            alert(`Erreur lors du chargement des caisses: ${error.message}`);
    }
  };

  const loadSessions = async () => {
    try {
      const { data, error } = await supabase
        .from('pos_sessions')
        .select(`
          *,
          employees!pos_sessions_employee_id_fkey(first_name, last_name),
          warehouses!pos_sessions_store_id_fkey(name),
          pos_registers!pos_sessions_register_id_fkey(name)
        `)
        .eq('company_id', companyId)
        .order('opening_time', { ascending: false })
        .limit(50);

      if (error) throw error;

      const formattedSessions = (data || []).map(session => ({
        ...session,
        employee_name: session.employees
          ? `${session.employees.first_name} ${session.employees.last_name}`
          : 'N/A',
        store_name: session.warehouses?.name,
        register_name: session.pos_registers?.name
      }));

      setSessions(formattedSessions);
    } catch (error) {
          }
  };

  const handleSaveStore = async () => {
    if (!storeForm.name || !storeForm.code) return;

    try {
      let storeId: string;

      if (editingStore) {
        const { error } = await supabase
          .from('warehouses')
          .update({
            name: storeForm.name,
            code: storeForm.code,
            address: storeForm.address,
            city: storeForm.city,
            phone: storeForm.phone,
            manager_id: storeForm.manager_id || null,
            pos_enabled: storeForm.pos_enabled,
            updated_at: new Date().toISOString()
          })
          .eq('id', editingStore.id);

        if (error) throw error;
        storeId = editingStore.id;
      } else {
        const { data, error } = await supabase
          .from('warehouses')
          .insert({
            company_id: companyId,
            name: storeForm.name,
            code: storeForm.code,
            address: storeForm.address,
            city: storeForm.city,
            phone: storeForm.phone,
            manager_id: storeForm.manager_id || null,
            type: 'store',
            pos_enabled: storeForm.pos_enabled,
            is_active: true
          })
          .select()
          .single();

        if (error) throw error;
        storeId = data.id;
      }

      // Gérer les assignations d'entrepôts
      if (storeId) {
        // Supprimer les anciennes assignations
        await supabase
          .from('store_warehouse_assignments')
          .delete()
          .eq('store_id', storeId);

        // Créer les nouvelles assignations
        if (storeForm.assigned_warehouses.length > 0) {
          const assignments = storeForm.assigned_warehouses.map((warehouseId, index) => ({
            store_id: storeId,
            warehouse_id: warehouseId,
            company_id: companyId,
            is_primary: index === 0, // Le premier est principal
            priority: index
          }));

          const { error: assignError } = await supabase
            .from('store_warehouse_assignments')
            .insert(assignments);

          if (assignError) throw assignError;
        }
      }

      loadStores();
      setShowStoreModal(false);
      resetStoreForm();
    } catch (error) {
            alert('Erreur lors de l\'enregistrement de la boutique');
    }
  };

  const handleSaveRegister = async () => {
    if (!registerForm.store_id || !registerForm.register_number || !registerForm.name) return;

    try {
      if (editingRegister) {
        const { error } = await supabase
          .from('pos_registers')
          .update({
            store_id: registerForm.store_id,
            register_number: registerForm.register_number,
            name: registerForm.name,
            updated_at: new Date().toISOString()
          })
          .eq('id', editingRegister.id);

        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('pos_registers')
          .insert({
            company_id: companyId,
            store_id: registerForm.store_id,
            register_number: registerForm.register_number,
            name: registerForm.name,
            opening_balance: registerForm.opening_balance,
            current_balance: registerForm.opening_balance,
            status: 'active'
          });

        if (error) throw error;
      }

      loadRegisters();
      setShowRegisterModal(false);
      resetRegisterForm();
    } catch (error) {
          }
  };

  const handleDeleteStore = async (id: string) => {
    if (!confirm('Êtes-vous sûr de vouloir supprimer cette boutique ?')) return;

    try {
      const { error } = await supabase
        .from('warehouses')
        .delete()
        .eq('id', id);

      if (error) throw error;
      loadStores();
    } catch (error) {
          }
  };

  const handleDeleteRegister = async (id: string) => {
    if (!confirm('Êtes-vous sûr de vouloir supprimer cette caisse ?')) return;

    try {
      const { error } = await supabase
        .from('pos_registers')
        .delete()
        .eq('id', id);

      if (error) throw error;
      loadRegisters();
    } catch (error) {
          }
  };

  const openEditStore = async (store: Store) => {
    setEditingStore(store);

    // Charger les entrepôts assignés
    const { data: assignments } = await supabase
      .from('store_warehouse_assignments')
      .select('warehouse_id')
      .eq('store_id', store.id)
      .order('priority');

    const assignedWarehouseIds = (assignments || []).map(a => a.warehouse_id);

    setStoreForm({
      name: store.name,
      code: store.code,
      address: store.address || '',
      city: store.city || '',
      phone: store.phone || '',
      manager_id: store.manager_id || '',
      pos_enabled: store.pos_enabled,
      assigned_warehouses: assignedWarehouseIds
    });
    setShowStoreModal(true);
  };

  const openEditRegister = (register: POSRegister) => {
    setEditingRegister(register);
    setRegisterForm({
      store_id: register.store_id,
      register_number: register.register_number,
      name: register.name,
      opening_balance: register.opening_balance
    });
    setShowRegisterModal(true);
  };

  const resetStoreForm = () => {
    setStoreForm({
      name: '',
      code: '',
      address: '',
      city: '',
      phone: '',
      manager_id: '',
      pos_enabled: true,
      assigned_warehouses: []
    });
    setEditingStore(null);
  };

  const resetRegisterForm = () => {
    setRegisterForm({
      store_id: '',
      register_number: '',
      name: '',
      opening_balance: 0
    });
    setEditingRegister(null);
  };

  const getStoreName = (storeId: string) => {
    const store = stores.find(s => s.id === storeId);
    return store?.name || 'Boutique inconnue';
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Gestion Multi-Boutique</h2>
          <p className="text-slate-600 mt-1">Gérez vos boutiques, caisses et sessions PDV</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 border-b border-slate-200">
        <button
          onClick={() => setActiveTab('stores')}
          className={`px-6 py-3 font-semibold transition-all ${
            activeTab === 'stores'
              ? 'text-blue-600 border-b-2 border-blue-600'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <div className="flex items-center gap-2">
            <Store size={20} />
            Boutiques ({stores.length})
          </div>
        </button>
        <button
          onClick={() => setActiveTab('registers')}
          className={`px-6 py-3 font-semibold transition-all ${
            activeTab === 'registers'
              ? 'text-blue-600 border-b-2 border-blue-600'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <div className="flex items-center gap-2">
            <Settings size={20} />
            Caisses ({registers.length})
          </div>
        </button>
        <button
          onClick={() => setActiveTab('sessions')}
          className={`px-6 py-3 font-semibold transition-all ${
            activeTab === 'sessions'
              ? 'text-blue-600 border-b-2 border-blue-600'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <div className="flex items-center gap-2">
            <Clock size={20} />
            Sessions ({sessions.length})
          </div>
        </button>
      </div>

      {/* Stores Tab */}
      {activeTab === 'stores' && (
        <div>
          <div className="flex justify-end mb-4">
            <button
              onClick={() => {
                resetStoreForm();
                setShowStoreModal(true);
              }}
              className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              <Plus size={20} />
              Nouvelle Boutique
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {stores.map((store) => (
              <div key={store.id} className="bg-white rounded-xl border border-slate-200 p-6 hover:shadow-lg transition-all">
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                      <Store className="text-blue-600" size={24} />
                    </div>
                    <div>
                      <h3 className="font-bold text-slate-900">{store.name}</h3>
                      <p className="text-sm text-slate-500">{store.code}</p>
                    </div>
                  </div>
                  <div className="flex gap-1">
                    <button
                      onClick={() => openEditStore(store)}
                      className="p-2 hover:bg-slate-100 rounded-lg transition-colors"
                    >
                      <Edit2 size={16} className="text-slate-600" />
                    </button>
                    <button
                      onClick={() => handleDeleteStore(store.id)}
                      className="p-2 hover:bg-red-100 rounded-lg transition-colors"
                    >
                      <Trash2 size={16} className="text-red-600" />
                    </button>
                  </div>
                </div>

                <div className="space-y-2 text-sm">
                  {store.city && (
                    <p className="text-slate-600">
                      <span className="font-medium">Ville:</span> {store.city}
                    </p>
                  )}
                  {store.manager_name && (
                    <p className="text-slate-600">
                      <span className="font-medium">Responsable:</span> {store.manager_name}
                    </p>
                  )}
                  {store.assigned_warehouses && store.assigned_warehouses.length > 0 && (
                    <div className="pt-1">
                      <p className="text-slate-700 font-medium mb-1 flex items-center gap-1">
                        <Warehouse size={14} />
                        Entrepôts ({store.assigned_warehouses.length}):
                      </p>
                      <div className="flex flex-wrap gap-1">
                        {store.assigned_warehouses.slice(0, 3).map((warehouseId, index) => {
                          const warehouse = warehouses.find(w => w.id === warehouseId);
                          return warehouse ? (
                            <span
                              key={warehouseId}
                              className={`px-2 py-0.5 rounded text-xs ${
                                index === 0
                                  ? 'bg-blue-100 text-blue-700 font-semibold'
                                  : 'bg-slate-100 text-slate-600'
                              }`}
                            >
                              {warehouse.name}
                            </span>
                          ) : null;
                        })}
                        {store.assigned_warehouses.length > 3 && (
                          <span className="px-2 py-0.5 rounded text-xs bg-slate-100 text-slate-600">
                            +{store.assigned_warehouses.length - 3}
                          </span>
                        )}
                      </div>
                    </div>
                  )}
                  <div className="flex items-center gap-2 pt-2">
                    <span className={`px-3 py-1 rounded-full text-xs font-semibold ${
                      store.pos_enabled
                        ? 'bg-emerald-100 text-emerald-700'
                        : 'bg-slate-100 text-slate-600'
                    }`}>
                      {store.pos_enabled ? 'PDV Actif' : 'PDV Inactif'}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {stores.length === 0 && !loading && (
            <div className="text-center py-12 bg-slate-50 rounded-xl">
              <Store size={48} className="mx-auto text-slate-300 mb-4" />
              <p className="text-slate-600 font-medium">Aucune boutique</p>
              <p className="text-sm text-slate-500 mt-1">Créez votre première boutique pour commencer</p>
            </div>
          )}
        </div>
      )}

      {/* Registers Tab */}
      {activeTab === 'registers' && (
        <div>
          <div className="flex justify-between items-center mb-4">
            {stores.length === 0 && (
              <div className="text-sm text-amber-600 bg-amber-50 px-4 py-2 rounded-lg">
                ⚠️ Vous devez d'abord créer une boutique avant de créer une caisse
              </div>
            )}
            <button
              onClick={() => {
                if (stores.length === 0) {
                  alert('Veuillez d\'abord créer une boutique dans l\'onglet "Boutiques"');
                  setActiveTab('stores');
                  return;
                }
                resetRegisterForm();
                setShowRegisterModal(true);
              }}
              disabled={stores.length === 0}
              className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed ml-auto"
            >
              <Plus size={20} />
              Nouvelle Caisse
            </button>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
            <table className="w-full">
              <thead className="bg-slate-50 border-b border-slate-200">
                <tr>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-slate-900">Caisse</th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-slate-900">Boutique</th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-slate-900">Numéro</th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-slate-900">Solde</th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-slate-900">Statut</th>
                  <th className="px-6 py-3 text-right text-sm font-semibold text-slate-900">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {registers.map((register) => (
                  <tr key={register.id} className="hover:bg-slate-50">
                    <td className="px-6 py-4">
                      <div className="font-medium text-slate-900">{register.name}</div>
                    </td>
                    <td className="px-6 py-4 text-sm text-slate-600">
                      {getStoreName(register.store_id)}
                    </td>
                    <td className="px-6 py-4 text-sm text-slate-600">
                      {register.register_number}
                    </td>
                    <td className="px-6 py-4">
                      <span className="font-semibold text-slate-900">
                        {formatCurrency(register.current_balance, currency)}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`px-3 py-1 rounded-full text-xs font-semibold ${
                        register.status === 'active'
                          ? 'bg-emerald-100 text-emerald-700'
                          : register.status === 'maintenance'
                          ? 'bg-orange-100 text-orange-700'
                          : 'bg-slate-100 text-slate-600'
                      }`}>
                        {register.status === 'active' ? 'Actif' : register.status === 'maintenance' ? 'Maintenance' : 'Inactif'}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => openEditRegister(register)}
                          className="p-2 hover:bg-slate-100 rounded-lg transition-colors"
                        >
                          <Edit2 size={16} className="text-slate-600" />
                        </button>
                        <button
                          onClick={() => handleDeleteRegister(register.id)}
                          className="p-2 hover:bg-red-100 rounded-lg transition-colors"
                        >
                          <Trash2 size={16} className="text-red-600" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {registers.length === 0 && !loading && (
              <div className="text-center py-12">
                <Settings size={48} className="mx-auto text-slate-300 mb-4" />
                <p className="text-slate-600 font-medium">Aucune caisse enregistreuse</p>
                <p className="text-sm text-slate-500 mt-2">
                  {stores.length === 0
                    ? "Créez d'abord une boutique avant de créer une caisse"
                    : "Cliquez sur 'Nouvelle Caisse' pour créer votre première caisse enregistreuse"}
                </p>
                {stores.length > 0 && (
                  <button
                    onClick={() => {
                      resetRegisterForm();
                      setShowRegisterModal(true);
                    }}
                    className="mt-4 inline-flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                  >
                    <Plus size={20} />
                    Créer ma première caisse
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Sessions Tab */}
      {activeTab === 'sessions' && (
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <table className="w-full">
            <thead className="bg-slate-50 border-b border-slate-200">
              <tr>
                <th className="px-6 py-3 text-left text-sm font-semibold text-slate-900">Session</th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-slate-900">Employé</th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-slate-900">Boutique</th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-slate-900">Ouverture</th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-slate-900">Ventes</th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-slate-900">Transactions</th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-slate-900">Statut</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {sessions.map((session) => (
                <tr key={session.id} className="hover:bg-slate-50">
                  <td className="px-6 py-4">
                    <div className="font-medium text-slate-900">{session.session_number}</div>
                    {session.register_name && (
                      <div className="text-xs text-slate-500">{session.register_name}</div>
                    )}
                  </td>
                  <td className="px-6 py-4 text-sm text-slate-600">
                    {session.employee_name || 'N/A'}
                  </td>
                  <td className="px-6 py-4 text-sm text-slate-600">
                    {session.store_name || 'N/A'}
                  </td>
                  <td className="px-6 py-4 text-sm text-slate-600">
                    {new Date(session.opening_time).toLocaleString('fr-FR')}
                  </td>
                  <td className="px-6 py-4">
                    <span className="font-semibold text-slate-900">
                      {formatCurrency(session.total_sales, currency)}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-sm text-slate-600">
                    {session.total_transactions}
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2">
                      {session.status === 'open' && <Clock size={16} className="text-emerald-600" />}
                      {session.status === 'closed' && <CheckCircle2 size={16} className="text-slate-400" />}
                      {session.status === 'suspended' && <AlertCircle size={16} className="text-orange-600" />}
                      <span className={`text-sm font-medium ${
                        session.status === 'open' ? 'text-emerald-600' :
                        session.status === 'closed' ? 'text-slate-600' :
                        'text-orange-600'
                      }`}>
                        {session.status === 'open' ? 'Ouverte' :
                         session.status === 'closed' ? 'Fermée' :
                         'Suspendue'}
                      </span>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {sessions.length === 0 && !loading && (
            <div className="text-center py-12">
              <Clock size={48} className="mx-auto text-slate-300 mb-4" />
              <p className="text-slate-600 font-medium">Aucune session</p>
              <p className="text-sm text-slate-500 mt-1">Les sessions s'afficheront ici</p>
            </div>
          )}
        </div>
      )}

      {/* Store Modal */}
      {showStoreModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-2xl">
            <div className="flex items-center justify-between p-6 border-b border-slate-200" style={{ backgroundColor: '#2362B0' }}>
              <h3 className="text-xl font-bold text-white">
                {editingStore ? 'Modifier la boutique' : 'Nouvelle boutique'}
              </h3>
              <button
                onClick={() => {
                  setShowStoreModal(false);
                  resetStoreForm();
                }}
                className="p-2 hover:bg-blue-700 rounded-lg transition-colors"
              >
                <X size={20} className="text-white" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    Nom de la boutique *
                  </label>
                  <input
                    type="text"
                    value={storeForm.name}
                    onChange={(e) => setStoreForm({ ...storeForm, name: e.target.value })}
                    className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    placeholder="ex: Boutique Centre-Ville"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    Code boutique *
                  </label>
                  <input
                    type="text"
                    value={storeForm.code}
                    onChange={(e) => setStoreForm({ ...storeForm, code: e.target.value })}
                    className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    placeholder="ex: BT-001"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Adresse
                </label>
                <input
                  type="text"
                  value={storeForm.address}
                  onChange={(e) => setStoreForm({ ...storeForm, address: e.target.value })}
                  className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  placeholder="Adresse complète"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    Ville
                  </label>
                  <input
                    type="text"
                    value={storeForm.city}
                    onChange={(e) => setStoreForm({ ...storeForm, city: e.target.value })}
                    className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    placeholder="ex: Conakry"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    Téléphone
                  </label>
                  <input
                    type="tel"
                    value={storeForm.phone}
                    onChange={(e) => setStoreForm({ ...storeForm, phone: e.target.value })}
                    className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    placeholder="+224 620 00 00 00"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Responsable
                </label>
                <select
                  value={storeForm.manager_id}
                  onChange={(e) => setStoreForm({ ...storeForm, manager_id: e.target.value })}
                  className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                >
                  <option value="">Sélectionner un responsable</option>
                  {employees.map((employee) => (
                    <option key={employee.id} value={employee.id}>
                      {employee.full_name} {employee.position ? `- ${employee.position}` : ''}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  <div className="flex items-center gap-2">
                    <Warehouse size={16} />
                    Entrepôts approvisionnant la boutique
                  </div>
                </label>
                {warehouses.length === 0 ? (
                  <div className="text-sm text-amber-600 bg-amber-50 px-4 py-3 rounded-lg">
                    Aucun entrepôt disponible. Créez d'abord un entrepôt dans "Gestion des Entrepôts".
                  </div>
                ) : (
                  <div className="border border-slate-300 rounded-lg p-3 max-h-48 overflow-y-auto space-y-2">
                    {warehouses.map((warehouse) => (
                      <label
                        key={warehouse.id}
                        className="flex items-center gap-3 p-2 hover:bg-slate-50 rounded-lg cursor-pointer transition-colors"
                      >
                        <input
                          type="checkbox"
                          checked={storeForm.assigned_warehouses.includes(warehouse.id)}
                          onChange={(e) => {
                            if (e.target.checked) {
                              setStoreForm({
                                ...storeForm,
                                assigned_warehouses: [...storeForm.assigned_warehouses, warehouse.id]
                              });
                            } else {
                              setStoreForm({
                                ...storeForm,
                                assigned_warehouses: storeForm.assigned_warehouses.filter(id => id !== warehouse.id)
                              });
                            }
                          }}
                          className="w-4 h-4 text-blue-600 rounded focus:ring-2 focus:ring-blue-500"
                        />
                        <div className="flex-1">
                          <div className="font-medium text-slate-900">{warehouse.name}</div>
                          <div className="text-xs text-slate-500">
                            {warehouse.code} {warehouse.city ? `• ${warehouse.city}` : ''}
                          </div>
                        </div>
                        {storeForm.assigned_warehouses.indexOf(warehouse.id) === 0 && storeForm.assigned_warehouses.length > 0 && (
                          <span className="text-xs bg-blue-100 text-blue-700 px-2 py-1 rounded-full font-semibold">
                            Principal
                          </span>
                        )}
                      </label>
                    ))}
                  </div>
                )}
                <p className="text-xs text-slate-500 mt-2">
                  Le premier entrepôt sélectionné sera considéré comme l'entrepôt principal
                </p>
              </div>

              <div className="flex items-center gap-3">
                <input
                  type="checkbox"
                  id="pos_enabled"
                  checked={storeForm.pos_enabled}
                  onChange={(e) => setStoreForm({ ...storeForm, pos_enabled: e.target.checked })}
                  className="w-4 h-4 text-blue-600 rounded focus:ring-2 focus:ring-blue-500"
                />
                <label htmlFor="pos_enabled" className="text-sm font-medium text-slate-700">
                  Activer le Point de Vente (PDV)
                </label>
              </div>
            </div>

            <div className="flex gap-3 p-6 border-t border-slate-200">
              <button
                onClick={() => {
                  setShowStoreModal(false);
                  resetStoreForm();
                }}
                className="flex-1 px-4 py-2 border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors"
              >
                Annuler
              </button>
              <button
                onClick={handleSaveStore}
                disabled={!storeForm.name || !storeForm.code}
                className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                <Save size={20} />
                {editingStore ? 'Mettre à jour' : 'Créer'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Register Modal */}
      {showRegisterModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-lg">
            <div className="flex items-center justify-between p-6 border-b border-slate-200">
              <h3 className="text-xl font-bold text-slate-900">
                {editingRegister ? 'Modifier la caisse' : 'Nouvelle caisse'}
              </h3>
              <button
                onClick={() => {
                  setShowRegisterModal(false);
                  resetRegisterForm();
                }}
                className="p-2 hover:bg-slate-100 rounded-lg transition-colors"
              >
                <X size={20} />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Boutique *
                </label>
                <select
                  value={registerForm.store_id}
                  onChange={(e) => setRegisterForm({ ...registerForm, store_id: e.target.value })}
                  className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  disabled={stores.length === 0}
                >
                  <option value="">
                    {stores.length === 0 ? 'Aucune boutique disponible' : 'Sélectionner une boutique'}
                  </option>
                  {stores.map((store) => (
                    <option key={store.id} value={store.id}>
                      {store.name} - {store.code}
                    </option>
                  ))}
                </select>
                {stores.length === 0 && (
                  <p className="text-sm text-amber-600 mt-2">
                    ⚠️ Aucune boutique disponible. Veuillez d'abord créer une boutique.
                  </p>
                )}
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    Numéro *
                  </label>
                  <input
                    type="text"
                    value={registerForm.register_number}
                    onChange={(e) => setRegisterForm({ ...registerForm, register_number: e.target.value })}
                    className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    placeholder="ex: C1"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    Nom *
                  </label>
                  <input
                    type="text"
                    value={registerForm.name}
                    onChange={(e) => setRegisterForm({ ...registerForm, name: e.target.value })}
                    className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    placeholder="ex: Caisse 1"
                  />
                </div>
              </div>

              {!editingRegister && (
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    Solde d'ouverture
                  </label>
                  <input
                    type="number"
                    value={registerForm.opening_balance}
                    onChange={(e) => setRegisterForm({ ...registerForm, opening_balance: parseFloat(e.target.value) || 0 })}
                    className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    placeholder="0"
                  />
                </div>
              )}
            </div>

            <div className="flex gap-3 p-6 border-t border-slate-200">
              <button
                onClick={() => {
                  setShowRegisterModal(false);
                  resetRegisterForm();
                }}
                className="flex-1 px-4 py-2 border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors"
              >
                Annuler
              </button>
              <button
                onClick={handleSaveRegister}
                disabled={!registerForm.store_id || !registerForm.register_number || !registerForm.name}
                className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                <Save size={20} />
                {editingRegister ? 'Mettre à jour' : 'Créer'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
