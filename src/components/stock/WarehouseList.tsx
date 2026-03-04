import { Edit2, Trash2, Warehouse as WarehouseIcon, MapPin, User, Package2, TrendingUp } from 'lucide-react';

interface Warehouse {
  id: string;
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

interface WarehouseListProps {
  warehouses: Warehouse[];
  onEdit: (warehouse: Warehouse) => void;
  onDelete: (warehouse: Warehouse) => void;
}

export default function WarehouseList({ warehouses, onEdit, onDelete }: WarehouseListProps) {
  if (warehouses.length === 0) {
    return (
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="text-center py-20 px-6">
          <div className="w-24 h-24 bg-gradient-to-br from-gray-100 to-gray-50 rounded-3xl flex items-center justify-center mx-auto mb-6 shadow-inner">
            <WarehouseIcon className="text-gray-400" size={48} strokeWidth={1.5} />
          </div>
          <h3 className="text-xl font-bold text-gray-900 mb-2">Aucun entrepôt</h3>
          <p className="text-gray-500 mb-6 max-w-md mx-auto">
            Commencez par créer votre premier entrepôt pour organiser votre stock
          </p>
          <div className="inline-flex items-center gap-2 text-sm text-gray-400">
            <Package2 size={16} />
            <span>Gestion centralisée de vos espaces de stockage</span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div>
      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 hover:shadow-md transition-all duration-300">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600 mb-1">Total Entrepôts</p>
              <p className="text-3xl font-bold text-gray-900">{warehouses.length}</p>
            </div>
            <div className="w-14 h-14 bg-gradient-to-br from-blue-500 to-blue-600 rounded-2xl flex items-center justify-center shadow-lg shadow-blue-500/30">
              <WarehouseIcon className="text-white" size={28} strokeWidth={2} />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 hover:shadow-md transition-all duration-300">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600 mb-1">Entrepôts Actifs</p>
              <p className="text-3xl font-bold text-green-600">
                {warehouses.filter(w => w.status === 'active').length}
              </p>
            </div>
            <div className="w-14 h-14 bg-gradient-to-br from-green-500 to-green-600 rounded-2xl flex items-center justify-center shadow-lg shadow-green-500/30">
              <TrendingUp className="text-white" size={28} strokeWidth={2} />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 hover:shadow-md transition-all duration-300">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600 mb-1">Capacité Totale</p>
              <p className="text-3xl font-bold text-gray-900">
                {warehouses.reduce((sum, w) => sum + (w.capacity || 0), 0).toLocaleString('fr-FR')}
                <span className="text-base font-normal text-gray-500 ml-1">m³</span>
              </p>
            </div>
            <div className="w-14 h-14 bg-gradient-to-br from-purple-500 to-purple-600 rounded-2xl flex items-center justify-center shadow-lg shadow-purple-500/30">
              <Package2 className="text-white" size={28} strokeWidth={2} />
            </div>
          </div>
        </div>
      </div>

      {/* Warehouses Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {warehouses.map((warehouse) => (
          <div
            key={warehouse.id}
            className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden hover:shadow-xl hover:scale-[1.02] transition-all duration-300 group"
          >
            {/* Header avec gradient */}
            <div className="relative h-24 bg-gradient-to-br from-blue-500/10 via-purple-500/10 to-blue-500/10 border-b border-gray-100">
              <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/5 to-transparent group-hover:translate-x-full transition-transform duration-1000"></div>
              <div className="relative h-full flex items-center justify-between px-6">
                <div className="flex items-center gap-4">
                  <div className="w-14 h-14 rounded-2xl flex items-center justify-center shadow-lg" style={{ backgroundColor: '#2362B0' }}>
                    <WarehouseIcon className="text-white" size={28} strokeWidth={2} />
                  </div>
                  <div>
                    <h3 className="font-bold text-gray-900 text-lg leading-tight">{warehouse.name}</h3>
                    <p className="text-xs text-gray-500 font-medium mt-0.5">Code: {warehouse.code}</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Status Badge */}
            <div className="px-6 pt-4">
              <span
                className={`inline-flex items-center px-3 py-1.5 text-xs font-semibold rounded-full ${
                  warehouse.status === 'active'
                    ? 'bg-green-100 text-green-700 ring-1 ring-green-600/20'
                    : 'bg-gray-100 text-gray-700 ring-1 ring-gray-600/20'
                }`}
              >
                <span className={`w-1.5 h-1.5 rounded-full mr-2 ${
                  warehouse.status === 'active' ? 'bg-green-500' : 'bg-gray-500'
                }`}></span>
                {warehouse.status === 'active' ? 'Actif' : 'Inactif'}
              </span>
            </div>

            {/* Content */}
            <div className="px-6 py-5 space-y-4">
              {/* Location */}
              {warehouse.address && (
                <div className="flex items-start gap-3">
                  <div className="w-9 h-9 rounded-xl bg-blue-50 flex items-center justify-center flex-shrink-0 mt-0.5">
                    <MapPin size={18} className="text-blue-600" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-900 mb-0.5">Localisation</p>
                    <p className="text-sm text-gray-600 leading-relaxed">{warehouse.address}</p>
                    {warehouse.city && (
                      <p className="text-sm text-gray-500 mt-1">
                        {warehouse.city}
                        {warehouse.region && `, ${warehouse.region}`}
                        {warehouse.country && `, ${warehouse.country}`}
                      </p>
                    )}
                  </div>
                </div>
              )}

              {/* Manager */}
              {warehouse.manager_name && (
                <div className="flex items-start gap-3">
                  <div className="w-9 h-9 rounded-xl bg-purple-50 flex items-center justify-center flex-shrink-0">
                    <User size={18} className="text-purple-600" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-900 mb-0.5">Responsable</p>
                    <p className="text-sm text-gray-600">{warehouse.manager_name}</p>
                  </div>
                </div>
              )}

              {/* Capacity */}
              {warehouse.capacity > 0 && (
                <div className="flex items-start gap-3">
                  <div className="w-9 h-9 rounded-xl bg-green-50 flex items-center justify-center flex-shrink-0">
                    <Package2 size={18} className="text-green-600" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-900 mb-0.5">Capacité</p>
                    <p className="text-sm text-gray-600">
                      {warehouse.capacity.toLocaleString('fr-FR')} m³
                    </p>
                  </div>
                </div>
              )}

              {/* Notes */}
              {warehouse.notes && (
                <div className="mt-4 p-4 bg-gradient-to-br from-gray-50 to-gray-50/50 rounded-xl border border-gray-100">
                  <p className="text-xs text-gray-600 leading-relaxed line-clamp-3">{warehouse.notes}</p>
                </div>
              )}
            </div>

            {/* Actions */}
            <div className="px-6 py-4 bg-gray-50/50 border-t border-gray-100 flex gap-3">
              <button
                onClick={() => onEdit(warehouse)}
                className="flex-1 px-4 py-2.5 text-sm font-semibold rounded-xl transition-all duration-200 flex items-center justify-center gap-2 hover:scale-[1.02]"
                style={{ backgroundColor: '#2362B0', color: 'white' }}
                onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#1a4d8a'}
                onMouseLeave={(e) => e.currentTarget.style.backgroundColor = '#2362B0'}
              >
                <Edit2 size={16} strokeWidth={2.5} />
                Modifier
              </button>
              <button
                onClick={() => onDelete(warehouse)}
                className="flex-1 px-4 py-2.5 bg-red-600 text-white text-sm font-semibold rounded-xl hover:bg-red-700 transition-all duration-200 flex items-center justify-center gap-2 hover:scale-[1.02]"
              >
                <Trash2 size={16} strokeWidth={2.5} />
                Supprimer
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
