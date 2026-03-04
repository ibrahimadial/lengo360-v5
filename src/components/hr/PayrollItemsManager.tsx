import { useState, useEffect } from 'react';
import { Plus, Trash2, X } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';

interface PayrollItem {
  id?: string;
  allowance_type_id?: string;
  code: string;
  name: string;
  category: 'allowance' | 'bonus' | 'overtime' | 'deduction';
  quantity: number;
  rate: number;
  amount: number;
}

interface Props {
  items: PayrollItem[];
  onItemsChange: (items: PayrollItem[]) => void;
  employeeHourlyRate?: number;
  baseSalary?: number;
}

export default function PayrollItemsManager({ items, onItemsChange, employeeHourlyRate = 0, baseSalary = 0 }: Props) {
  const { user } = useAuth();
  const [allowanceTypes, setAllowanceTypes] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadAllowanceTypes();
  }, [user]);

  const loadAllowanceTypes = async () => {
    try {
      const { data: profile } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user?.id)
        .maybeSingle();

      if (!profile) return;

      // Charger les types système et ceux de l'entreprise
      const { data, error } = await supabase
        .from('payroll_allowance_types')
        .select('*')
        .or(`company_id.is.null,company_id.eq.${profile.company_id}`)
        .eq('is_active', true)
        .order('category', { ascending: true })
        .order('name', { ascending: true });

      if (error) throw error;
      setAllowanceTypes(data || []);
    } catch (error) {
          } finally {
      setLoading(false);
    }
  };

  const addItem = () => {
    const newItem: PayrollItem = {
      code: '',
      name: '',
      category: 'allowance',
      quantity: 1,
      rate: 0,
      amount: 0
    };
    onItemsChange([...items, newItem]);
  };

  const removeItem = (index: number) => {
    const newItems = items.filter((_, i) => i !== index);
    onItemsChange(newItems);
  };

  const updateItem = (index: number, field: keyof PayrollItem, value: any) => {
    const newItems = [...items];
    newItems[index] = { ...newItems[index], [field]: value };

    // Recalculer le montant si quantité ou taux change
    if (field === 'quantity' || field === 'rate') {
      newItems[index].amount = newItems[index].quantity * newItems[index].rate;
    }

    // Si le type est sélectionné depuis le catalogue
    if (field === 'allowance_type_id' && value) {
      const selectedType = allowanceTypes.find(t => t.id === value);
      if (selectedType) {
        newItems[index].code = selectedType.code;
        newItems[index].name = selectedType.name;
        newItems[index].category = selectedType.category;

        // Pour les pourcentages, utiliser le salaire de base
        if (selectedType.calculation_type === 'percentage' && selectedType.default_amount) {
          newItems[index].rate = (baseSalary * selectedType.default_amount) / 100;
          newItems[index].amount = newItems[index].quantity * newItems[index].rate;
        }
        // Pour les heures, utiliser le taux horaire
        else if (selectedType.calculation_type === 'hourly') {
          newItems[index].rate = employeeHourlyRate;
          newItems[index].amount = newItems[index].quantity * newItems[index].rate;
        }
        // Montant fixe
        else if (selectedType.default_amount) {
          newItems[index].amount = selectedType.default_amount;
          newItems[index].rate = selectedType.default_amount;
        }
      }
    }

    onItemsChange(newItems);
  };

  const getTotalByCategory = (category: string) => {
    return items
      .filter(item => item.category === category)
      .reduce((sum, item) => sum + (item.amount || 0), 0);
  };

  const categoryLabels = {
    allowance: 'Indemnités',
    bonus: 'Primes',
    overtime: 'Heures supplémentaires',
    deduction: 'Retenues'
  };

  const categoryColors = {
    allowance: 'bg-blue-50 border-blue-200',
    bonus: 'bg-green-50 border-green-200',
    overtime: 'bg-purple-50 border-purple-200',
    deduction: 'bg-red-50 border-red-200'
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center p-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  const categories: Array<'allowance' | 'bonus' | 'overtime' | 'deduction'> = ['allowance', 'bonus', 'overtime', 'deduction'];

  return (
    <div className="space-y-6">
      {categories.map(category => {
        const categoryItems = items.filter(item => item.category === category);
        const categoryTotal = getTotalByCategory(category);

        return (
          <div key={category} className={`border rounded-lg p-4 ${categoryColors[category]}`}>
            <div className="flex items-center justify-between mb-4">
              <h4 className="font-semibold text-gray-900">{categoryLabels[category]}</h4>
              <div className="flex items-center gap-3">
                <span className="text-sm font-medium text-gray-700">
                  Total: {categoryTotal.toLocaleString()} GNF
                </span>
                <button
                  type="button"
                  onClick={() => {
                    const newItem: PayrollItem = {
                      code: '',
                      name: '',
                      category,
                      quantity: 1,
                      rate: 0,
                      amount: 0
                    };
                    onItemsChange([...items, newItem]);
                  }}
                  className="text-blue-600 hover:text-blue-800"
                >
                  <Plus size={20} />
                </button>
              </div>
            </div>

            {categoryItems.length === 0 ? (
              <p className="text-sm text-gray-500 text-center py-4">
                Aucun élément dans cette catégorie
              </p>
            ) : (
              <div className="space-y-3">
                {categoryItems.map((item, itemIndex) => {
                  const globalIndex = items.indexOf(item);
                  return (
                    <div key={globalIndex} className="bg-white rounded-lg p-3 border border-gray-200">
                      <div className="grid grid-cols-12 gap-3 items-end">
                        {/* Type sélection */}
                        <div className="col-span-4">
                          <label className="block text-xs font-medium text-gray-700 mb-1">Type</label>
                          <select
                            value={item.allowance_type_id || ''}
                            onChange={(e) => updateItem(globalIndex, 'allowance_type_id', e.target.value)}
                            className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                          >
                            <option value="">Sélectionner un type</option>
                            {allowanceTypes
                              .filter(t => t.category === category)
                              .map(type => (
                                <option key={type.id} value={type.id}>
                                  {type.name}
                                </option>
                              ))
                            }
                          </select>
                        </div>

                        {/* Nom personnalisé */}
                        <div className="col-span-3">
                          <label className="block text-xs font-medium text-gray-700 mb-1">Description</label>
                          <input
                            type="text"
                            value={item.name}
                            onChange={(e) => updateItem(globalIndex, 'name', e.target.value)}
                            placeholder="Description"
                            className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                          />
                        </div>

                        {/* Quantité (heures pour overtime) */}
                        {category === 'overtime' && (
                          <div className="col-span-1">
                            <label className="block text-xs font-medium text-gray-700 mb-1">Heures</label>
                            <input
                              type="number"
                              value={item.quantity}
                              onChange={(e) => updateItem(globalIndex, 'quantity', Number(e.target.value))}
                              min="0"
                              step="0.5"
                              className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                            />
                          </div>
                        )}

                        {/* Taux */}
                        {category === 'overtime' && (
                          <div className="col-span-2">
                            <label className="block text-xs font-medium text-gray-700 mb-1">Taux horaire</label>
                            <input
                              type="number"
                              value={item.rate}
                              onChange={(e) => updateItem(globalIndex, 'rate', Number(e.target.value))}
                              min="0"
                              className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                            />
                          </div>
                        )}

                        {/* Montant */}
                        <div className={category === 'overtime' ? 'col-span-1' : 'col-span-4'}>
                          <label className="block text-xs font-medium text-gray-700 mb-1">Montant</label>
                          <input
                            type="number"
                            value={item.amount}
                            onChange={(e) => updateItem(globalIndex, 'amount', Number(e.target.value))}
                            min="0"
                            className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                          />
                        </div>

                        {/* Supprimer */}
                        <div className="col-span-1 flex justify-end">
                          <button
                            type="button"
                            onClick={() => removeItem(globalIndex)}
                            className="text-red-600 hover:text-red-800"
                          >
                            <Trash2 size={18} />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        );
      })}

      {/* Résumé des totaux */}
      <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
        <h4 className="font-semibold text-gray-900 mb-3">Résumé</h4>
        <div className="grid grid-cols-2 gap-3">
          <div className="flex justify-between">
            <span className="text-sm text-gray-700">Total Indemnités:</span>
            <span className="text-sm font-medium text-gray-900">
              {getTotalByCategory('allowance').toLocaleString()} GNF
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-sm text-gray-700">Total Primes:</span>
            <span className="text-sm font-medium text-gray-900">
              {getTotalByCategory('bonus').toLocaleString()} GNF
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-sm text-gray-700">Total Heures sup.:</span>
            <span className="text-sm font-medium text-gray-900">
              {getTotalByCategory('overtime').toLocaleString()} GNF
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-sm text-gray-700">Total Retenues:</span>
            <span className="text-sm font-medium text-red-600">
              {getTotalByCategory('deduction').toLocaleString()} GNF
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
