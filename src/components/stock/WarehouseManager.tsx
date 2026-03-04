import { useState, useEffect } from 'react';
import { Plus, Warehouse as WarehouseIcon } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import WarehouseForm from './WarehouseForm';
import WarehouseList from './WarehouseList';

interface Warehouse {
  id?: string;
  name: string;
  code: string;
  address: string;
  city: string;
  country: string;
  region?: string;
  phone: string;
  email: string;
  manager_name: string;
  manager_id?: string;
  capacity: number;
  status: string;
  notes: string;
}

export default function WarehouseManager() {
  const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingWarehouse, setEditingWarehouse] = useState<Warehouse | null>(null);

  useEffect(() => {
    fetchWarehouses();
  }, []);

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

      const { data, error } = await supabase
        .from('warehouses')
        .select('*')
        .eq('company_id', profile.company_id)
        .eq('type', 'warehouse')
        .order('name');

      if (error) throw error;
      setWarehouses(data || []);
    } catch (error) {
      alert('Erreur lors du chargement des entrepôts');
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async (warehouse: Warehouse) => {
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

      if (editingWarehouse?.id) {
        const { error } = await supabase
          .from('warehouses')
          .update({
            name: warehouse.name,
            code: warehouse.code,
            address: warehouse.address,
            city: warehouse.city,
            country: warehouse.country,
            region: warehouse.region,
            manager_name: warehouse.manager_name,
            manager_id: warehouse.manager_id || null,
            capacity: warehouse.capacity,
            status: warehouse.status,
            notes: warehouse.notes,
            updated_at: new Date().toISOString()
          })
          .eq('id', editingWarehouse.id);

        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('warehouses')
          .insert([{
            company_id: profile.company_id,
            type: 'warehouse',
            name: warehouse.name,
            code: warehouse.code,
            address: warehouse.address,
            city: warehouse.city,
            country: warehouse.country,
            region: warehouse.region,
            manager_name: warehouse.manager_name,
            manager_id: warehouse.manager_id || null,
            capacity: warehouse.capacity,
            status: warehouse.status,
            notes: warehouse.notes
          }]);

        if (error) throw error;
      }

      await fetchWarehouses();
      setShowForm(false);
      setEditingWarehouse(null);
    } catch (error: any) {
      alert(error.message || 'Erreur lors de l\'enregistrement de l\'entrepôt');
    }
  };

  const handleEdit = (warehouse: Warehouse) => {
    setEditingWarehouse(warehouse);
    setShowForm(true);
  };

  const handleDelete = async (warehouse: Warehouse) => {
    if (!confirm(`Êtes-vous sûr de vouloir supprimer l'entrepôt "${warehouse.name}" ?`)) {
      return;
    }

    try {
      const { error } = await supabase
        .from('warehouses')
        .delete()
        .eq('id', warehouse.id);

      if (error) throw error;
      await fetchWarehouses();
    } catch (error: any) {
      alert(error.message || 'Erreur lors de la suppression de l\'entrepôt');
    }
  };

  const handleCancel = () => {
    setShowForm(false);
    setEditingWarehouse(null);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-gray-500">Chargement...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-blue-50/30 to-gray-50">
      {/* Hero Header Section */}
      <div className="bg-white border-b border-gray-100 shadow-sm">
        <div className="max-w-7xl mx-auto px-6 py-8">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
            <div className="flex items-start gap-4">
              <div className="w-16 h-16 rounded-2xl flex items-center justify-center shadow-lg" style={{ backgroundColor: '#2362B0' }}>
                <WarehouseIcon className="text-white" size={32} strokeWidth={2} />
              </div>
              <div>
                <h1 className="text-3xl font-extrabold text-gray-900 tracking-tight">
                  Gestion des Entrepôts
                </h1>
                <p className="text-gray-600 mt-2 text-base">
                  Gérez et organisez vos espaces de stockage de manière efficace
                </p>
              </div>
            </div>
            <button
              onClick={() => setShowForm(true)}
              disabled={loading}
              className="inline-flex items-center gap-2 px-6 py-3 text-white rounded-xl transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed shadow-lg hover:shadow-xl hover:scale-[1.02]"
              style={{ backgroundColor: '#2362B0' }}
              onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#1a4d8a'}
              onMouseLeave={(e) => e.currentTarget.style.backgroundColor = '#2362B0'}
            >
              <Plus className="w-5 h-5" strokeWidth={2.5} />
              <span className="font-semibold">Nouvel entrepôt</span>
            </button>
          </div>
        </div>
      </div>

      {/* Content Section */}
      <div className="max-w-7xl mx-auto px-6 py-8">
        <WarehouseList
          warehouses={warehouses}
          onEdit={handleEdit}
          onDelete={handleDelete}
        />
      </div>

      {showForm && (
        <WarehouseForm
          warehouse={editingWarehouse}
          onSave={handleSave}
          onCancel={handleCancel}
        />
      )}
    </div>
  );
}
