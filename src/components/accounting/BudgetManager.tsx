import { useState, useEffect } from 'react';
import {
  TrendingUp,
  TrendingDown,
  DollarSign,
  Calendar,
  AlertTriangle,
  PieChart,
  BarChart3,
  Plus,
  Edit,
  Trash2,
  Eye,
  Filter,
  Search,
  ArrowUpRight,
  ArrowDownRight,
  Target,
  Briefcase,
  Clock,
  CheckCircle2,
  XCircle,
  AlertCircle
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { formatCurrency } from '../../utils/formatCurrency';
import { useSubMenuPermissions } from '../../hooks/useSubMenuPermissions';

interface Budget {
  id: string;
  name: string;
  description: string;
  fiscal_year: number;
  period_type: 'monthly' | 'quarterly' | 'annual';
  period_start: string;
  period_end: string;
  status: 'draft' | 'active' | 'closed' | 'archived';
  total_allocated: number;
  total_spent: number;
  total_forecasted: number;
  currency: string;
  created_at: string;
}

interface BudgetLine {
  id: string;
  budget_id: string;
  category_id: string;
  name: string;
  description: string;
  allocated_amount: number;
  spent_amount: number;
  committed_amount: number;
  available_amount: number;
  variance_amount: number;
  is_locked: boolean;
  category?: {
    name: string;
    color: string;
    icon: string;
  };
}

interface BudgetAlert {
  id: string;
  alert_type: string;
  severity: 'info' | 'warning' | 'critical';
  message: string;
  is_read: boolean;
  created_at: string;
}

export default function BudgetManager() {
  const { user } = useAuth();
  const { canView, canCreate, canUpdate, canDelete, loading: permissionsLoading } = useSubMenuPermissions();
  const [companyId, setCompanyId] = useState<string | null>(null);
  const [activeView, setActiveView] = useState<'overview' | 'budgets' | 'lines' | 'alerts'>('overview');
  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [selectedBudget, setSelectedBudget] = useState<Budget | null>(null);
  const [budgetLines, setBudgetLines] = useState<BudgetLine[]>([]);
  const [alerts, setAlerts] = useState<BudgetAlert[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [showNewBudgetModal, setShowNewBudgetModal] = useState(false);
  const [saving, setSaving] = useState(false);

  // Form state
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    fiscal_year: new Date().getFullYear(),
    period_type: 'annual' as 'monthly' | 'quarterly' | 'annual',
    period_start: new Date().toISOString().split('T')[0],
    period_end: new Date(new Date().getFullYear(), 11, 31).toISOString().split('T')[0],
    currency: 'GNF',
    notes: ''
  });

  const handleNewBudget = () => {
    setShowNewBudgetModal(true);
  };

  const handleSaveBudget = async () => {
    if (!companyId || !user) return;

    if (!formData.name.trim()) {
      alert('Veuillez saisir un nom pour le budget');
      return;
    }

    setSaving(true);
    try {
      const { data, error } = await supabase
        .from('budgets')
        .insert({
          company_id: companyId,
          name: formData.name,
          description: formData.description,
          fiscal_year: formData.fiscal_year,
          period_type: formData.period_type,
          period_start: formData.period_start,
          period_end: formData.period_end,
          status: 'draft',
          currency: formData.currency,
          notes: formData.notes,
          created_by: user.id
        })
        .select()
        .single();

      if (error) throw error;

      setBudgets([data, ...budgets]);
      setSelectedBudget(data);
      setShowNewBudgetModal(false);

      // Reset form
      setFormData({
        name: '',
        description: '',
        fiscal_year: new Date().getFullYear(),
        period_type: 'annual',
        period_start: new Date().toISOString().split('T')[0],
        period_end: new Date(new Date().getFullYear(), 11, 31).toISOString().split('T')[0],
        currency: 'GNF',
        notes: ''
      });
    } catch (error) {
            alert('Erreur lors de la création du budget');
    } finally {
      setSaving(false);
    }
  };

  useEffect(() => {
    const loadCompanyId = async () => {
      if (!user) {
        setLoading(false);
        return;
      }

      try {
        const { data: profile } = await supabase
          .from('profiles')
          .select('company_id')
          .eq('id', user.id)
          .single();

        if (profile?.company_id) {
          setCompanyId(profile.company_id);
        } else {
          setLoading(false);
        }
      } catch (error) {
                setLoading(false);
      }
    };

    loadCompanyId();
  }, [user]);

  useEffect(() => {
    if (companyId) {
      fetchBudgets();
      fetchAlerts();
    }
  }, [companyId]);

  useEffect(() => {
    if (selectedBudget) {
      fetchBudgetLines(selectedBudget.id);
    }
  }, [selectedBudget]);

  const fetchBudgets = async () => {
    if (!companyId) {
      setLoading(false);
      return;
    }

    try {
      const { data, error } = await supabase
        .from('budgets')
        .select('*')
        .eq('company_id', companyId)
        .order('created_at', { ascending: false });

      if (error) {
                setBudgets([]);
      } else {
        setBudgets(data || []);
        if (data && data.length > 0 && !selectedBudget) {
          setSelectedBudget(data[0]);
        }
      }
    } catch (error) {
            setBudgets([]);
    } finally {
      setLoading(false);
    }
  };

  const fetchBudgetLines = async (budgetId: string) => {
    try {
      const { data, error } = await supabase
        .from('budget_lines')
        .select(`
          *,
          category:budget_categories(name, color, icon)
        `)
        .eq('budget_id', budgetId);

      if (error) throw error;
      setBudgetLines(data || []);
    } catch (error) {
          }
  };

  const fetchAlerts = async () => {
    if (!companyId) {
      return;
    }

    try {
      const { data, error } = await supabase
        .from('budget_alerts')
        .select('*')
        .eq('company_id', companyId)
        .eq('is_read', false)
        .order('created_at', { ascending: false })
        .limit(10);

      if (error) {
                setAlerts([]);
      } else {
        setAlerts(data || []);
      }
    } catch (error) {
            setAlerts([]);
    }
  };

  const calculatePercentage = (spent: number, allocated: number): number => {
    if (allocated === 0) return 0;
    return (spent / allocated) * 100;
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active': return 'bg-green-100 text-green-800';
      case 'draft': return 'bg-gray-100 text-gray-800';
      case 'closed': return 'bg-blue-100 text-blue-800';
      case 'archived': return 'bg-orange-100 text-orange-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'critical': return 'bg-red-100 text-red-800 border-red-200';
      case 'warning': return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'info': return 'bg-blue-100 text-blue-800 border-blue-200';
      default: return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const totalAllocated = budgetLines.reduce((sum, line) => sum + (line.allocated_amount || 0), 0);
  const totalSpent = budgetLines.reduce((sum, line) => sum + (line.spent_amount || 0), 0);
  const totalAvailable = budgetLines.reduce((sum, line) => sum + (line.available_amount || 0), 0);

  const overallPercentage = calculatePercentage(totalSpent, totalAllocated);

  if (loading || permissionsLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  // Check permissions
  if (!canView('accounting_budget')) {
    return (
      <div className="flex items-center justify-center h-[600px]">
        <div className="text-center max-w-md">
          <div className="mx-auto w-20 h-20 bg-red-100 rounded-full flex items-center justify-center mb-4">
            <XCircle className="h-10 w-10 text-red-600" />
          </div>
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Accès Refusé</h2>
          <p className="text-gray-600 mb-4">
            Vous n'avez pas les permissions nécessaires pour accéder au module Budget.
          </p>
          <p className="text-sm text-gray-500">
            Ce module est réservé aux rôles suivants :
          </p>
          <div className="mt-3 space-y-1 text-sm font-medium text-gray-700">
            <div>• Super Administrateur</div>
            <div>• Directeur Général</div>
            <div>• Directeur Financier</div>
            <div>• Comptable</div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header avec gradient */}
      <div className="bg-gradient-to-br from-blue-600 via-blue-700 to-blue-800 rounded-2xl shadow-xl overflow-hidden">
        <div className="p-8">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="p-4 bg-white/10 backdrop-blur-sm rounded-xl">
                <Target className="h-10 w-10 text-white" />
              </div>
              <div>
                <h1 className="text-3xl font-bold text-white mb-1">Gestion Budgétaire</h1>
                <p className="text-blue-100">Suivi et pilotage de vos budgets</p>
              </div>
            </div>

            {canCreate('accounting_budget') && (
              <button
                onClick={() => handleNewBudget()}
                className="px-6 py-3 bg-white text-blue-600 rounded-xl font-medium hover:bg-blue-50 transition-all duration-200 shadow-lg hover:shadow-xl flex items-center gap-2"
              >
                <Plus className="h-5 w-5" />
                Nouveau Budget
              </button>
            )}
          </div>

          {/* Quick Stats */}
          <div className="mt-8 grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="bg-white/10 backdrop-blur-sm rounded-xl p-4 border border-white/20">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-white/20 rounded-lg">
                  <DollarSign className="h-6 w-6 text-white" />
                </div>
                <div>
                  <p className="text-blue-100 text-sm">Budget Total</p>
                  <p className="text-white text-xl font-bold">
                    {formatCurrency(totalAllocated)}
                  </p>
                </div>
              </div>
            </div>

            <div className="bg-white/10 backdrop-blur-sm rounded-xl p-4 border border-white/20">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-white/20 rounded-lg">
                  <TrendingDown className="h-6 w-6 text-white" />
                </div>
                <div>
                  <p className="text-blue-100 text-sm">Dépensé</p>
                  <p className="text-white text-xl font-bold">
                    {formatCurrency(totalSpent)}
                  </p>
                </div>
              </div>
            </div>

            <div className="bg-white/10 backdrop-blur-sm rounded-xl p-4 border border-white/20">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-white/20 rounded-lg">
                  <TrendingUp className="h-6 w-6 text-white" />
                </div>
                <div>
                  <p className="text-blue-100 text-sm">Disponible</p>
                  <p className="text-white text-xl font-bold">
                    {formatCurrency(totalAvailable)}
                  </p>
                </div>
              </div>
            </div>

            <div className="bg-white/10 backdrop-blur-sm rounded-xl p-4 border border-white/20">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-white/20 rounded-lg">
                  <PieChart className="h-6 w-6 text-white" />
                </div>
                <div>
                  <p className="text-blue-100 text-sm">Consommation</p>
                  <p className="text-white text-xl font-bold">
                    {overallPercentage.toFixed(1)}%
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="bg-white/5 backdrop-blur-sm border-t border-white/10">
          <div className="flex gap-1 p-2">
            {[
              { id: 'overview', label: 'Vue d\'ensemble', icon: PieChart },
              { id: 'budgets', label: 'Budgets', icon: Briefcase },
              { id: 'lines', label: 'Lignes Budgétaires', icon: BarChart3 },
              { id: 'alerts', label: 'Alertes', icon: AlertTriangle, count: alerts.length }
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveView(tab.id as any)}
                className={`flex-1 px-4 py-3 rounded-lg font-medium transition-all duration-200 flex items-center justify-center gap-2 ${
                  activeView === tab.id
                    ? 'bg-white text-blue-600 shadow-lg'
                    : 'text-white hover:bg-white/10'
                }`}
              >
                <tab.icon className="h-5 w-5" />
                {tab.label}
                {tab.count !== undefined && tab.count > 0 && (
                  <span className="ml-2 px-2 py-0.5 bg-red-500 text-white text-xs rounded-full">
                    {tab.count}
                  </span>
                )}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Progress Bar Global */}
      {!loading && selectedBudget && (
        <div className="bg-white rounded-xl shadow-lg p-6 border border-gray-100">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-lg font-semibold text-gray-900">{selectedBudget.name}</h3>
              <p className="text-sm text-gray-500">
                {new Date(selectedBudget.period_start).toLocaleDateString('fr-FR')} - {new Date(selectedBudget.period_end).toLocaleDateString('fr-FR')}
              </p>
            </div>
            <span className={`px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(selectedBudget.status)}`}>
              {selectedBudget.status === 'active' ? 'Actif' : selectedBudget.status === 'draft' ? 'Brouillon' : selectedBudget.status === 'closed' ? 'Clôturé' : 'Archivé'}
            </span>
          </div>

          <div className="relative pt-1">
            <div className="flex mb-2 items-center justify-between">
              <div>
                <span className="text-xs font-semibold inline-block text-blue-600">
                  Progression
                </span>
              </div>
              <div className="text-right">
                <span className="text-xs font-semibold inline-block text-blue-600">
                  {overallPercentage.toFixed(1)}%
                </span>
              </div>
            </div>
            <div className="overflow-hidden h-3 mb-4 text-xs flex rounded-full bg-blue-100">
              <div
                style={{ width: `${Math.min(overallPercentage, 100)}%` }}
                className={`shadow-none flex flex-col text-center whitespace-nowrap text-white justify-center transition-all duration-500 ${
                  overallPercentage >= 100
                    ? 'bg-red-500'
                    : overallPercentage >= 80
                    ? 'bg-yellow-500'
                    : 'bg-blue-600'
                }`}
              ></div>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4 mt-4">
            <div className="text-center">
              <p className="text-sm text-gray-500">Alloué</p>
              <p className="text-lg font-bold text-gray-900">{formatCurrency(totalAllocated)}</p>
            </div>
            <div className="text-center">
              <p className="text-sm text-gray-500">Dépensé</p>
              <p className="text-lg font-bold text-blue-600">{formatCurrency(totalSpent)}</p>
            </div>
            <div className="text-center">
              <p className="text-sm text-gray-500">Disponible</p>
              <p className="text-lg font-bold text-green-600">{formatCurrency(totalAvailable)}</p>
            </div>
          </div>
        </div>
      )}

      {/* État vide */}
      {!loading && budgets.length === 0 && (
        <div className="bg-white rounded-xl shadow-lg border border-gray-100 p-12">
          <div className="text-center">
            <div className="inline-flex items-center justify-center w-16 h-16 bg-blue-100 rounded-full mb-4">
              <Target className="h-8 w-8 text-blue-600" />
            </div>
            <h3 className="text-xl font-bold text-gray-900 mb-2">Aucun budget configuré</h3>
            <p className="text-gray-600 mb-6 max-w-md mx-auto">
              Commencez par créer votre premier budget pour suivre et piloter vos finances efficacement.
            </p>
            <button
              onClick={() => handleNewBudget()}
              className="px-6 py-3 bg-blue-600 text-white rounded-xl font-medium hover:bg-blue-700 transition-all duration-200 shadow-lg hover:shadow-xl inline-flex items-center gap-2"
            >
              <Plus className="h-5 w-5" />
              Créer mon premier budget
            </button>
          </div>
        </div>
      )}

      {/* Content Area */}
      {!loading && budgets.length > 0 && (
        <div className="bg-white rounded-xl shadow-lg border border-gray-100">
        {activeView === 'overview' && (
          <div className="p-6">
            <h2 className="text-xl font-bold text-gray-900 mb-6">Analyse Budgétaire</h2>

            {budgetLines.length === 0 ? (
              <div className="text-center py-12">
                <PieChart className="h-16 w-16 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-500 mb-4">Aucune ligne budgétaire configurée</p>
                <button className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700">
                  Créer une ligne budgétaire
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {budgetLines.slice(0, 6).map((line) => {
                  const percentage = calculatePercentage(line.spent_amount, line.allocated_amount);
                  const isOverBudget = percentage >= 100;
                  const isWarning = percentage >= 80 && percentage < 100;

                  return (
                    <div key={line.id} className="border border-gray-200 rounded-xl p-5 hover:shadow-lg transition-shadow duration-200">
                      <div className="flex items-start justify-between mb-4">
                        <div className="flex items-center gap-3">
                          <div
                            className="p-2 rounded-lg"
                            style={{ backgroundColor: `${line.category?.color}20` }}
                          >
                            <div
                              className="h-5 w-5"
                              style={{ color: line.category?.color }}
                            >
                              <BarChart3 />
                            </div>
                          </div>
                          <div>
                            <h3 className="font-semibold text-gray-900">{line.name}</h3>
                            <p className="text-sm text-gray-500">{line.category?.name}</p>
                          </div>
                        </div>
                        {isOverBudget ? (
                          <XCircle className="h-5 w-5 text-red-500" />
                        ) : isWarning ? (
                          <AlertCircle className="h-5 w-5 text-yellow-500" />
                        ) : (
                          <CheckCircle2 className="h-5 w-5 text-green-500" />
                        )}
                      </div>

                      <div className="space-y-2">
                        <div className="flex justify-between text-sm">
                          <span className="text-gray-600">Budget</span>
                          <span className="font-semibold">{formatCurrency(line.allocated_amount)}</span>
                        </div>
                        <div className="flex justify-between text-sm">
                          <span className="text-gray-600">Dépensé</span>
                          <span className={`font-semibold ${isOverBudget ? 'text-red-600' : 'text-blue-600'}`}>
                            {formatCurrency(line.spent_amount)}
                          </span>
                        </div>
                        <div className="flex justify-between text-sm">
                          <span className="text-gray-600">Disponible</span>
                          <span className="font-semibold text-green-600">{formatCurrency(line.available_amount)}</span>
                        </div>
                      </div>

                      <div className="mt-4">
                        <div className="flex justify-between text-xs text-gray-600 mb-1">
                          <span>Progression</span>
                          <span>{percentage.toFixed(1)}%</span>
                        </div>
                        <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                          <div
                            className={`h-full transition-all duration-500 ${
                              isOverBudget
                                ? 'bg-red-500'
                                : isWarning
                                ? 'bg-yellow-500'
                                : 'bg-green-500'
                            }`}
                            style={{ width: `${Math.min(percentage, 100)}%` }}
                          ></div>
                        </div>
                      </div>

                      {line.variance_amount !== 0 && (
                        <div className={`mt-3 flex items-center gap-2 text-sm ${
                          line.variance_amount > 0 ? 'text-green-600' : 'text-red-600'
                        }`}>
                          {line.variance_amount > 0 ? (
                            <ArrowUpRight className="h-4 w-4" />
                          ) : (
                            <ArrowDownRight className="h-4 w-4" />
                          )}
                          <span>
                            {line.variance_amount > 0 ? 'Économie' : 'Dépassement'} : {formatCurrency(Math.abs(line.variance_amount))}
                          </span>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {activeView === 'budgets' && (
          <div className="p-6">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold text-gray-900">Tous les Budgets</h2>
              <div className="flex items-center gap-3">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
                  <input
                    type="text"
                    placeholder="Rechercher..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>
                <button className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 flex items-center gap-2">
                  <Filter className="h-5 w-5" />
                  Filtrer
                </button>
              </div>
            </div>

            <div className="space-y-4">
              {budgets.map((budget) => (
                <div
                  key={budget.id}
                  onClick={() => setSelectedBudget(budget)}
                  className={`border rounded-xl p-6 cursor-pointer transition-all duration-200 hover:shadow-lg ${
                    selectedBudget?.id === budget.id
                      ? 'border-blue-500 bg-blue-50/50'
                      : 'border-gray-200 hover:border-blue-300'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <h3 className="text-lg font-semibold text-gray-900">{budget.name}</h3>
                        <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(budget.status)}`}>
                          {budget.status === 'active' ? 'Actif' : budget.status === 'draft' ? 'Brouillon' : budget.status === 'closed' ? 'Clôturé' : 'Archivé'}
                        </span>
                      </div>
                      <p className="text-sm text-gray-600 mb-3">{budget.description}</p>
                      <div className="flex items-center gap-6 text-sm text-gray-500">
                        <div className="flex items-center gap-1">
                          <Calendar className="h-4 w-4" />
                          {new Date(budget.period_start).toLocaleDateString('fr-FR')} - {new Date(budget.period_end).toLocaleDateString('fr-FR')}
                        </div>
                        <div className="flex items-center gap-1">
                          <Clock className="h-4 w-4" />
                          {budget.period_type === 'annual' ? 'Annuel' : budget.period_type === 'quarterly' ? 'Trimestriel' : 'Mensuel'}
                        </div>
                      </div>
                    </div>

                    <div className="text-right">
                      <p className="text-sm text-gray-500 mb-1">Budget Total</p>
                      <p className="text-2xl font-bold text-gray-900">{formatCurrency(budget.total_allocated)}</p>
                      <p className="text-sm text-gray-500 mt-2">
                        Dépensé : <span className="font-semibold text-blue-600">{formatCurrency(budget.total_spent)}</span>
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeView === 'lines' && (
          <div className="p-6">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold text-gray-900">Lignes Budgétaires</h2>
              <button className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center gap-2">
                <Plus className="h-5 w-5" />
                Nouvelle Ligne
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-gray-200 bg-gray-50">
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Ligne Budgétaire
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Catégorie
                    </th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Alloué
                    </th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Dépensé
                    </th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Disponible
                    </th>
                    <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Progression
                    </th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {budgetLines.map((line) => {
                    const percentage = calculatePercentage(line.spent_amount, line.allocated_amount);
                    return (
                      <tr key={line.id} className="hover:bg-gray-50">
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="text-sm font-medium text-gray-900">{line.name}</div>
                          {line.description && (
                            <div className="text-sm text-gray-500">{line.description}</div>
                          )}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="flex items-center gap-2">
                            <div
                              className="w-3 h-3 rounded-full"
                              style={{ backgroundColor: line.category?.color }}
                            ></div>
                            <span className="text-sm text-gray-900">{line.category?.name}</span>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-right text-sm text-gray-900">
                          {formatCurrency(line.allocated_amount)}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-right text-sm text-blue-600 font-medium">
                          {formatCurrency(line.spent_amount)}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-right text-sm text-green-600 font-medium">
                          {formatCurrency(line.available_amount)}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="flex items-center justify-center gap-2">
                            <div className="flex-1 max-w-[100px]">
                              <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                                <div
                                  className={`h-full transition-all ${
                                    percentage >= 100
                                      ? 'bg-red-500'
                                      : percentage >= 80
                                      ? 'bg-yellow-500'
                                      : 'bg-green-500'
                                  }`}
                                  style={{ width: `${Math.min(percentage, 100)}%` }}
                                ></div>
                              </div>
                            </div>
                            <span className="text-xs text-gray-600 min-w-[45px] text-right">
                              {percentage.toFixed(1)}%
                            </span>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-right text-sm">
                          <div className="flex items-center justify-end gap-2">
                            <button className="p-1 hover:bg-gray-100 rounded" title="Voir les détails">
                              <Eye className="h-4 w-4 text-gray-600" />
                            </button>
                            {canUpdate('accounting_budget') && (
                              <button className="p-1 hover:bg-gray-100 rounded" title="Modifier">
                                <Edit className="h-4 w-4 text-gray-600" />
                              </button>
                            )}
                            {canDelete('accounting_budget') && (
                              <button className="p-1 hover:bg-gray-100 rounded" title="Supprimer">
                                <Trash2 className="h-4 w-4 text-red-600" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {activeView === 'alerts' && (
          <div className="p-6">
            <h2 className="text-xl font-bold text-gray-900 mb-6">Alertes Budgétaires</h2>

            {alerts.length === 0 ? (
              <div className="text-center py-12">
                <CheckCircle2 className="h-16 w-16 text-green-500 mx-auto mb-4" />
                <p className="text-gray-500">Aucune alerte active</p>
              </div>
            ) : (
              <div className="space-y-3">
                {alerts.map((alert) => (
                  <div
                    key={alert.id}
                    className={`p-4 rounded-xl border-2 ${getSeverityColor(alert.severity)}`}
                  >
                    <div className="flex items-start gap-4">
                      <div className="mt-0.5">
                        {alert.severity === 'critical' ? (
                          <XCircle className="h-6 w-6" />
                        ) : alert.severity === 'warning' ? (
                          <AlertTriangle className="h-6 w-6" />
                        ) : (
                          <AlertCircle className="h-6 w-6" />
                        )}
                      </div>
                      <div className="flex-1">
                        <p className="font-medium mb-1">{alert.message}</p>
                        <p className="text-sm opacity-75">
                          {new Date(alert.created_at).toLocaleString('fr-FR')}
                        </p>
                      </div>
                      <button className="text-sm font-medium hover:underline">
                        Marquer comme lu
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
        </div>
      )}

      {/* Modal Nouveau Budget */}
      {showNewBudgetModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between">
              <h2 className="text-2xl font-bold text-gray-900">Nouveau Budget</h2>
              <button
                onClick={() => setShowNewBudgetModal(false)}
                className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
              >
                <XCircle className="h-6 w-6 text-gray-500" />
              </button>
            </div>

            <div className="p-6 space-y-6">
              {/* Nom du budget */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Nom du budget <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="Ex: Budget 2026, Budget Marketing Q1..."
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>

              {/* Description */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Description
                </label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Description du budget..."
                  rows={3}
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>

              {/* Année fiscale et Type de période */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Année fiscale <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="number"
                    value={formData.fiscal_year}
                    onChange={(e) => setFormData({ ...formData, fiscal_year: parseInt(e.target.value) })}
                    className="w-full px-4 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Type de période <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={formData.period_type}
                    onChange={(e) => setFormData({ ...formData, period_type: e.target.value as any })}
                    className="w-full px-4 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    <option value="monthly">Mensuel</option>
                    <option value="quarterly">Trimestriel</option>
                    <option value="annual">Annuel</option>
                  </select>
                </div>
              </div>

              {/* Dates */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Date de début <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="date"
                    value={formData.period_start}
                    onChange={(e) => setFormData({ ...formData, period_start: e.target.value })}
                    className="w-full px-4 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Date de fin <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="date"
                    value={formData.period_end}
                    onChange={(e) => setFormData({ ...formData, period_end: e.target.value })}
                    className="w-full px-4 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>
              </div>

              {/* Devise */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Devise
                </label>
                <select
                  value={formData.currency}
                  onChange={(e) => setFormData({ ...formData, currency: e.target.value })}
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="GNF">Franc Guinéen (GNF)</option>
                  <option value="USD">Dollar ($)</option>
                  <option value="EUR">Euro (€)</option>
                  <option value="XOF">Franc CFA (XOF)</option>
                </select>
              </div>

              {/* Notes */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Notes
                </label>
                <textarea
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  placeholder="Notes additionnelles..."
                  rows={3}
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
            </div>

            {/* Footer */}
            <div className="sticky bottom-0 bg-gray-50 border-t border-gray-200 px-6 py-4 flex items-center justify-end gap-3">
              <button
                onClick={() => setShowNewBudgetModal(false)}
                disabled={saving}
                className="px-6 py-2.5 border border-gray-300 text-gray-700 rounded-xl font-medium hover:bg-gray-50 transition-colors disabled:opacity-50"
              >
                Annuler
              </button>
              <button
                onClick={handleSaveBudget}
                disabled={saving || !formData.name.trim()}
                className="px-6 py-2.5 bg-blue-600 text-white rounded-xl font-medium hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
              >
                {saving ? (
                  <>
                    <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                    Création...
                  </>
                ) : (
                  <>
                    <Plus className="h-5 w-5" />
                    Créer le budget
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
