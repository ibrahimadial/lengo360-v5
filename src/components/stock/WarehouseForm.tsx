import { useState, useEffect } from 'react';
import { X, Save, RefreshCw } from 'lucide-react';
import { supabase } from '../../lib/supabase';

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

interface WarehouseFormProps {
  warehouse?: Warehouse | null;
  onSave: (warehouse: Warehouse) => void;
  onCancel: () => void;
}

interface Employee {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
}

export default function WarehouseForm({ warehouse, onSave, onCancel }: WarehouseFormProps) {
  const generateWarehouseCode = () => {
    const timestamp = Date.now().toString(36).toUpperCase();
    const random = Math.random().toString(36).substring(2, 5).toUpperCase();
    return `ENT-${timestamp.slice(-4)}${random}`;
  };

  const [formData, setFormData] = useState<Warehouse>({
    name: '',
    code: generateWarehouseCode(),
    address: '',
    city: '',
    country: '',
    region: '',
    phone: '',
    email: '',
    manager_name: '',
    manager_id: '',
    capacity: 0,
    status: 'active',
    notes: ''
  });

  const [companyCountry, setCompanyCountry] = useState('');
  const [regions, setRegions] = useState<string[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadInitialData();
  }, []);

  useEffect(() => {
    if (warehouse) {
      setFormData(warehouse);
    } else {
      setFormData(prev => ({
        ...prev,
        code: generateWarehouseCode(),
        country: companyCountry
      }));
    }
  }, [warehouse, companyCountry]);

  const loadInitialData = async () => {
    try {
      setLoading(true);

      // Charger le pays de l'entreprise
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data: profile } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user.id)
        .single();

      if (!profile?.company_id) return;

      const { data: company } = await supabase
        .from('companies')
        .select('country')
        .eq('id', profile.company_id)
        .single();

      if (company?.country) {
        setCompanyCountry(company.country);

        // Charger les régions du pays
        const { data: countryData } = await supabase
          .from('active_countries')
          .select('regions')
          .eq('name', company.country)
          .maybeSingle();

        if (countryData?.regions) {
          setRegions(countryData.regions as string[]);
        }
      }

      // Charger les employés
      const { data: employeesData } = await supabase
        .from('employees')
        .select('id, first_name, last_name, email')
        .eq('company_id', profile.company_id)
        .order('first_name');

      if (employeesData) {
        setEmployees(employeesData);
      }
    } catch (error) {
          } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    // S'assurer que le pays est défini
    const dataToSave = {
      ...formData,
      country: formData.country || companyCountry
    };
    onSave(dataToSave);
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-in fade-in duration-200">
      <div className="bg-white rounded-3xl max-w-4xl w-full max-h-[90vh] overflow-hidden shadow-2xl animate-in zoom-in-95 duration-300">
        <div className="flex items-center justify-between px-8 py-6" style={{ backgroundColor: '#2362B0' }}>
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-white/20 rounded-2xl flex items-center justify-center backdrop-blur-sm">
              <Save className="w-6 h-6 text-white" strokeWidth={2.5} />
            </div>
            <h3 className="text-2xl font-bold text-white tracking-tight">
              {warehouse?.id ? 'Modifier l\'entrepôt' : 'Nouvel entrepôt'}
            </h3>
          </div>
          <button
            onClick={onCancel}
            className="text-white hover:bg-white/20 p-3 rounded-xl transition-all duration-200 hover:scale-110"
          >
            <X size={24} strokeWidth={2.5} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="overflow-y-auto max-h-[calc(90vh-88px)]">
          <div className="p-8">
          {/* Section Identification */}
          <div className="mb-8">
            <h4 className="text-lg font-bold text-gray-900 mb-6 flex items-center gap-2">
              <div className="w-2 h-6 rounded-full" style={{ backgroundColor: '#2362B0' }}></div>
              Identification
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Nom de l'entrepôt *
                </label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 transition-all duration-200"
                  placeholder="Ex: Entrepôt Principal"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Code * {!warehouse?.id && <span className="text-xs font-normal text-gray-500">(généré automatiquement)</span>}
                </label>
                <div className="flex gap-3">
                  <input
                    type="text"
                    value={formData.code}
                    readOnly
                    className="flex-1 px-4 py-3 border-2 border-gray-200 rounded-xl bg-gray-50 text-gray-600 cursor-not-allowed font-mono text-sm"
                    required
                  />
                  {!warehouse?.id && (
                    <button
                      type="button"
                      onClick={() => setFormData({ ...formData, code: generateWarehouseCode() })}
                      className="px-4 py-3 border-2 border-gray-200 text-gray-700 rounded-xl hover:bg-gray-50 hover:border-gray-300 transition-all duration-200"
                      title="Régénérer le code"
                    >
                      <RefreshCw size={20} />
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Section Localisation */}
          <div className="mb-8">
            <h4 className="text-lg font-bold text-gray-900 mb-6 flex items-center gap-2">
              <div className="w-2 h-6 rounded-full" style={{ backgroundColor: '#2362B0' }}></div>
              Localisation
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Pays
                </label>
                <input
                  type="text"
                  value={formData.country || companyCountry}
                  disabled
                  className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl bg-gray-50 text-gray-600 cursor-not-allowed"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Région
                </label>
                <select
                  value={formData.region || ''}
                  onChange={(e) => setFormData({ ...formData, region: e.target.value })}
                  className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                  disabled={loading || regions.length === 0}
                >
                  <option value="">Sélectionner une région</option>
                  {regions.map((region) => (
                    <option key={region} value={region}>
                      {region}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Ville
                </label>
                <input
                  type="text"
                  value={formData.city}
                  onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                  className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 transition-all duration-200"
                  placeholder="Ex: Conakry"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Adresse complète
                </label>
                <input
                  type="text"
                  value={formData.address}
                  onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                  className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 transition-all duration-200"
                  placeholder="Ex: Rue du Commerce"
                />
              </div>
            </div>
          </div>

          {/* Section Gestion */}
          <div className="mb-8">
            <h4 className="text-lg font-bold text-gray-900 mb-6 flex items-center gap-2">
              <div className="w-2 h-6 rounded-full" style={{ backgroundColor: '#2362B0' }}></div>
              Gestion
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Responsable de l'entrepôt
                </label>
                <select
                  value={formData.manager_id || ''}
                  onChange={(e) => {
                    const selectedEmployee = employees.find(emp => emp.id === e.target.value);
                    setFormData({
                      ...formData,
                      manager_id: e.target.value,
                      manager_name: selectedEmployee
                        ? `${selectedEmployee.first_name} ${selectedEmployee.last_name}`
                        : ''
                    });
                  }}
                  className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                  disabled={loading || employees.length === 0}
                >
                  <option value="">Sélectionner un employé</option>
                  {employees.map((employee) => (
                    <option key={employee.id} value={employee.id}>
                      {employee.first_name} {employee.last_name} {employee.email ? `(${employee.email})` : ''}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Capacité (m³)
                </label>
                <input
                  type="number"
                  value={formData.capacity}
                  onChange={(e) => setFormData({ ...formData, capacity: parseFloat(e.target.value) || 0 })}
                  className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 transition-all duration-200"
                  min="0"
                  step="0.01"
                  placeholder="0.00"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Statut
                </label>
                <select
                  value={formData.status}
                  onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                  className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 transition-all duration-200"
                >
                  <option value="active">Actif</option>
                  <option value="inactive">Inactif</option>
                </select>
              </div>
            </div>
          </div>

          {/* Section Notes */}
          <div className="mb-8">
            <h4 className="text-lg font-bold text-gray-900 mb-6 flex items-center gap-2">
              <div className="w-2 h-6 rounded-full" style={{ backgroundColor: '#2362B0' }}></div>
              Informations complémentaires
            </h4>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Notes
              </label>
              <textarea
                value={formData.notes}
                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                rows={4}
                className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 transition-all duration-200 resize-none"
                placeholder="Ajoutez des notes ou des informations supplémentaires..."
              />
            </div>
          </div>

          {/* Actions */}
          <div className="sticky bottom-0 bg-white border-t-2 border-gray-100 px-8 py-6 flex justify-end gap-4">
            <button
              type="button"
              onClick={onCancel}
              className="px-6 py-3 border-2 border-gray-300 text-gray-700 font-semibold rounded-xl hover:bg-gray-50 hover:border-gray-400 transition-all duration-200"
            >
              Annuler
            </button>
            <button
              type="submit"
              className="px-6 py-3 text-white font-semibold rounded-xl hover:shadow-xl transition-all duration-200 flex items-center gap-2 hover:scale-[1.02]"
              style={{ backgroundColor: '#2362B0' }}
              onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#1a4d8a'}
              onMouseLeave={(e) => e.currentTarget.style.backgroundColor = '#2362B0'}
            >
              <Save size={20} strokeWidth={2.5} />
              Enregistrer
            </button>
          </div>
          </div>
        </form>
      </div>
    </div>
  );
}
