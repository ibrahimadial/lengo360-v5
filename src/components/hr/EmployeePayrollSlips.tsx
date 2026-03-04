import { useState, useEffect } from 'react';
import { FileText, Download, Eye, Search, Calendar, DollarSign, AlertCircle, Loader } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import PayrollSlipPDFViewer from './PayrollSlipPDFViewer';

interface PayrollSlip {
  id: string;
  slip_number: string;
  period_month: number;
  period_year: number;
  gross_salary: number;
  net_salary: number;
  status: string;
  created_at: string;
  employee_name: string;
  position: string;
}

export default function EmployeePayrollSlips() {
  const { user } = useAuth();
  const [slips, setSlips] = useState<PayrollSlip[]>([]);
  const [filteredSlips, setFilteredSlips] = useState<PayrollSlip[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedYear, setSelectedYear] = useState<number>(new Date().getFullYear());
  const [viewingSlipId, setViewingSlipId] = useState<string | null>(null);

  const monthNames = [
    'Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin',
    'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre'
  ];

  const statusColors = {
    draft: 'bg-gray-100 text-gray-800',
    validated: 'bg-blue-100 text-blue-800',
    paid: 'bg-green-100 text-green-800'
  };

  const statusLabels = {
    draft: 'Brouillon',
    validated: 'Validé',
    paid: 'Payé'
  };

  useEffect(() => {
    fetchPayrollSlips();
  }, [user]);

  useEffect(() => {
    filterSlips();
  }, [slips, searchTerm, selectedYear]);

  const fetchPayrollSlips = async () => {
    if (!user) return;

    try {
      setLoading(true);
      setError('');

      // Récupérer l'employé lié au user_id
      const { data: employee, error: employeeError } = await supabase
        .from('employees')
        .select('id')
        .eq('user_id', user.id)
        .maybeSingle();

      if (employeeError) throw employeeError;

      if (!employee) {
        setError('Aucun profil employé trouvé');
        setLoading(false);
        return;
      }

      // Récupérer les bulletins de paie de l'employé
      const { data, error: slipsError } = await supabase
        .from('payroll_slips')
        .select('*')
        .eq('employee_id', employee.id)
        .order('period_year', { ascending: false })
        .order('period_month', { ascending: false });

      if (slipsError) throw slipsError;

      setSlips(data || []);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const filterSlips = () => {
    let filtered = [...slips];

    if (selectedYear) {
      filtered = filtered.filter(slip => slip.period_year === selectedYear);
    }

    if (searchTerm) {
      const search = searchTerm.toLowerCase();
      filtered = filtered.filter(slip =>
        slip.slip_number.toLowerCase().includes(search) ||
        monthNames[slip.period_month - 1].toLowerCase().includes(search)
      );
    }

    setFilteredSlips(filtered);
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('fr-FR', {
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(amount);
  };

  const getAvailableYears = () => {
    const years = [...new Set(slips.map(slip => slip.period_year))];
    return years.sort((a, b) => b - a);
  };

  const handleDownload = async (slip: PayrollSlip) => {
    setViewingSlipId(slip.id);
  };

  const handleView = async (slip: PayrollSlip) => {
    setViewingSlipId(slip.id);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader className="animate-spin text-blue-600" size={32} />
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-lg p-4">
        <div className="flex items-center gap-3">
          <AlertCircle className="text-red-600 flex-shrink-0" size={20} />
          <p className="text-red-800">{error}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* En-tête avec filtres */}
      <div className="bg-gradient-to-br from-blue-50 to-indigo-50 rounded-lg p-6 border border-blue-100">
        <div className="flex items-center gap-3 mb-4">
          <div className="p-3 bg-blue-600 rounded-lg">
            <FileText className="text-white" size={24} />
          </div>
          <div>
            <h3 className="text-xl font-bold text-gray-900">Mes Bulletins de Paie</h3>
            <p className="text-sm text-gray-600">Consultez et téléchargez vos bulletins de paie</p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Recherche */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Rechercher par numéro ou mois..."
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>

          {/* Filtre par année */}
          <div className="relative">
            <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
            <select
              value={selectedYear || ''}
              onChange={(e) => setSelectedYear(e.target.value ? parseInt(e.target.value) : 0)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent appearance-none"
            >
              <option value="">Toutes les années</option>
              {getAvailableYears().map(year => (
                <option key={year} value={year}>{year}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Statistiques */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-4">
          <div className="bg-white rounded-lg p-4 border border-gray-200">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Total bulletins</p>
                <p className="text-2xl font-bold text-gray-900">{filteredSlips.length}</p>
              </div>
              <FileText className="text-blue-600" size={32} />
            </div>
          </div>

          <div className="bg-white rounded-lg p-4 border border-gray-200">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Salaire moyen</p>
                <p className="text-2xl font-bold text-gray-900">
                  {filteredSlips.length > 0
                    ? formatCurrency(
                        filteredSlips.reduce((sum, slip) => sum + slip.net_salary, 0) / filteredSlips.length
                      )
                    : '0'}
                </p>
              </div>
              <DollarSign className="text-green-600" size={32} />
            </div>
          </div>

          <div className="bg-white rounded-lg p-4 border border-gray-200">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Payés</p>
                <p className="text-2xl font-bold text-gray-900">
                  {filteredSlips.filter(s => s.status === 'paid').length}
                </p>
              </div>
              <FileText className="text-green-600" size={32} />
            </div>
          </div>
        </div>
      </div>

      {/* Liste des bulletins */}
      {filteredSlips.length === 0 ? (
        <div className="bg-white rounded-lg border border-gray-200 p-12 text-center">
          <FileText className="mx-auto text-gray-300 mb-4" size={48} />
          <h3 className="text-lg font-semibold text-gray-900 mb-2">Aucun bulletin de paie</h3>
          <p className="text-gray-600">
            {searchTerm || selectedYear
              ? 'Aucun bulletin ne correspond à vos critères de recherche'
              : 'Vous n\'avez pas encore de bulletins de paie'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredSlips.map((slip) => (
            <div
              key={slip.id}
              className="bg-white rounded-lg border border-gray-200 hover:shadow-lg transition-shadow p-6"
            >
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-blue-100 rounded-lg">
                    <FileText className="text-blue-600" size={20} />
                  </div>
                  <div>
                    <p className="font-semibold text-gray-900">{slip.slip_number}</p>
                    <p className="text-sm text-gray-600">
                      {monthNames[slip.period_month - 1]} {slip.period_year}
                    </p>
                  </div>
                </div>
                <span className={`px-2 py-1 rounded-full text-xs font-medium ${statusColors[slip.status as keyof typeof statusColors]}`}>
                  {statusLabels[slip.status as keyof typeof statusLabels]}
                </span>
              </div>

              <div className="space-y-2 mb-4">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-600">Salaire brut:</span>
                  <span className="font-semibold text-gray-900">{formatCurrency(slip.gross_salary)} GNF</span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-600">Salaire net:</span>
                  <span className="font-bold text-green-600 text-lg">{formatCurrency(slip.net_salary)} GNF</span>
                </div>
              </div>

              <div className="flex items-center gap-2 pt-4 border-t border-gray-100">
                <button
                  onClick={() => handleView(slip)}
                  className="flex-1 px-3 py-2 bg-blue-50 text-blue-600 rounded-lg hover:bg-blue-100 transition-colors flex items-center justify-center gap-2 text-sm font-medium"
                >
                  <Eye size={16} />
                  Voir
                </button>
                <button
                  onClick={() => handleDownload(slip)}
                  className="flex-1 px-3 py-2 bg-green-50 text-green-600 rounded-lg hover:bg-green-100 transition-colors flex items-center justify-center gap-2 text-sm font-medium"
                >
                  <Download size={16} />
                  Télécharger
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal de visualisation PDF */}
      {viewingSlipId && (
        <PayrollSlipPDFViewer
          slipId={viewingSlipId}
          onClose={() => setViewingSlipId(null)}
        />
      )}
    </div>
  );
}
