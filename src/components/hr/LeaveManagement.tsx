import { useState, useEffect } from 'react';
import { Calendar, CalendarCheck, Plus, Edit2, Trash2, Clock, CheckCircle, XCircle, AlertCircle, Info, History, FileText } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { useCompanyCurrency } from '../../hooks/useCompanyCurrency';

interface Employee {
  id: string;
  first_name: string;
  last_name: string;
  employee_number: string;
  position: string;
}

interface LeaveBalance {
  id: string;
  employee_id: string;
  year: number;
  leave_entitlement: number;
  leave_taken: number;
  leave_balance: number;
  employee_name?: string;
  employee_number?: string;
}

interface LeaveRequest {
  id: string;
  employee_id: string;
  leave_type: string;
  start_date: string;
  end_date: string;
  duration_days: number;
  is_half_day: boolean;
  status: string;
  reason: string;
  approved_by?: string;
  approval_date?: string;
  affects_salary: boolean;
  employee_name?: string;
  created_at: string;
}

interface LeaveAdjustment {
  id: string;
  employee_id: string;
  year: number;
  adjustment_type: string;
  amount: number;
  reason: string;
  adjusted_by: string;
  created_at: string;
  employee_name?: string;
  adjuster_name?: string;
}

const LEAVE_TYPES = {
  annual_leave: 'Congé annuel',
  sick_leave: 'Congé maladie',
  unpaid_leave: 'Congé sans solde',
  maternity_leave: 'Congé maternité',
  paternity_leave: 'Congé paternité',
  study_leave: 'Congé formation',
  compassionate_leave: 'Congé compassionnel',
  other: 'Autre'
};

export default function LeaveManagement() {
  const { user } = useAuth();
  const { currency } = useCompanyCurrency();
  const [activeTab, setActiveTab] = useState<'balances' | 'requests' | 'history' | 'adjustments'>('balances');
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [leaveBalances, setLeaveBalances] = useState<LeaveBalance[]>([]);
  const [leaveRequests, setLeaveRequests] = useState<LeaveRequest[]>([]);
  const [leaveAdjustments, setLeaveAdjustments] = useState<LeaveAdjustment[]>([]);
  const [loading, setLoading] = useState(true);
  const [showBalanceModal, setShowBalanceModal] = useState(false);
  const [showRequestModal, setShowRequestModal] = useState(false);
  const [showAdjustmentModal, setShowAdjustmentModal] = useState(false);
  const [selectedYear] = useState(new Date().getFullYear());

  const [balanceForm, setBalanceForm] = useState({
    employee_id: '',
    year: new Date().getFullYear(),
    leave_entitlement: 26.00
  });

  const [requestForm, setRequestForm] = useState({
    employee_id: '',
    leave_type: 'annual_leave',
    start_date: '',
    end_date: '',
    duration_days: 1.00,
    is_half_day: false,
    reason: '',
    affects_salary: false
  });

  const [adjustmentForm, setAdjustmentForm] = useState({
    employee_id: '',
    year: new Date().getFullYear(),
    adjustment_type: 'add',
    amount: 1.00,
    reason: ''
  });

  useEffect(() => {
    fetchData();
  }, [user, selectedYear]);

  const fetchData = async () => {
    if (!user) return;

    try {
      setLoading(true);

      const { data: profile } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user.id)
        .single();

      if (!profile?.company_id) return;

      // Fetch employees
      const { data: empData } = await supabase
        .from('employees')
        .select('*')
        .eq('company_id', profile.company_id)
        .eq('status', 'active')
        .order('first_name');

      setEmployees(empData || []);

      // Fetch leave balances
      const { data: balances } = await supabase
        .from('employee_leave_balance')
        .select(`
          *,
          employees!inner(first_name, last_name, employee_number)
        `)
        .eq('company_id', profile.company_id)
        .eq('year', selectedYear);

      const formattedBalances = (balances || []).map((b: any) => ({
        ...b,
        employee_name: `${b.employees.first_name} ${b.employees.last_name}`,
        employee_number: b.employees.employee_number
      }));

      setLeaveBalances(formattedBalances);

      // Fetch leave requests
      const { data: requests } = await supabase
        .from('leave_history')
        .select(`
          *,
          employees!inner(first_name, last_name)
        `)
        .eq('company_id', profile.company_id)
        .order('created_at', { ascending: false })
        .limit(50);

      const formattedRequests = (requests || []).map((r: any) => ({
        ...r,
        employee_name: `${r.employees.first_name} ${r.employees.last_name}`
      }));

      setLeaveRequests(formattedRequests);

      // Fetch adjustments
      const { data: adjustments } = await supabase
        .from('leave_adjustments')
        .select(`
          *,
          employees!inner(first_name, last_name),
          adjuster:profiles!leave_adjustments_adjusted_by_fkey(full_name)
        `)
        .eq('company_id', profile.company_id)
        .order('created_at', { ascending: false })
        .limit(50);

      const formattedAdjustments = (adjustments || []).map((a: any) => ({
        ...a,
        employee_name: `${a.employees.first_name} ${a.employees.last_name}`,
        adjuster_name: a.adjuster?.full_name || 'Inconnu'
      }));

      setLeaveAdjustments(formattedAdjustments);

    } catch (error) {
          } finally {
      setLoading(false);
    }
  };

  const handleCreateBalance = async () => {
    if (!user || !balanceForm.employee_id) return;

    try {
      const { data: profile } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user.id)
        .single();

      if (!profile?.company_id) return;

      const { error } = await supabase
        .from('employee_leave_balance')
        .upsert({
          company_id: profile.company_id,
          employee_id: balanceForm.employee_id,
          year: balanceForm.year,
          leave_entitlement: balanceForm.leave_entitlement,
          leave_taken: 0
        });

      if (error) throw error;

      setShowBalanceModal(false);
      setBalanceForm({
        employee_id: '',
        year: new Date().getFullYear(),
        leave_entitlement: 26.00
      });
      fetchData();
    } catch (error: any) {
      alert('Erreur: ' + error.message);
    }
  };

  const handleCreateRequest = async () => {
    if (!user || !requestForm.employee_id) return;

    try {
      const { data: profile } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user.id)
        .single();

      if (!profile?.company_id) return;

      const { error } = await supabase
        .from('leave_history')
        .insert({
          company_id: profile.company_id,
          employee_id: requestForm.employee_id,
          leave_type: requestForm.leave_type,
          start_date: requestForm.start_date,
          end_date: requestForm.end_date,
          duration_days: requestForm.duration_days,
          is_half_day: requestForm.is_half_day,
          reason: requestForm.reason,
          affects_salary: requestForm.affects_salary,
          status: 'pending'
        });

      if (error) throw error;

      setShowRequestModal(false);
      setRequestForm({
        employee_id: '',
        leave_type: 'annual_leave',
        start_date: '',
        end_date: '',
        duration_days: 1.00,
        is_half_day: false,
        reason: '',
        affects_salary: false
      });
      fetchData();
    } catch (error: any) {
      alert('Erreur: ' + error.message);
    }
  };

  const handleApproveRequest = async (requestId: string) => {
    try {
      const { error } = await supabase
        .from('leave_history')
        .update({
          status: 'approved',
          approved_by: user?.id,
          approval_date: new Date().toISOString()
        })
        .eq('id', requestId);

      if (error) throw error;
      fetchData();
    } catch (error: any) {
      alert('Erreur: ' + error.message);
    }
  };

  const handleRejectRequest = async (requestId: string, reason: string) => {
    try {
      const { error } = await supabase
        .from('leave_history')
        .update({
          status: 'rejected',
          rejection_reason: reason
        })
        .eq('id', requestId);

      if (error) throw error;
      fetchData();
    } catch (error: any) {
      alert('Erreur: ' + error.message);
    }
  };

  const handleCreateAdjustment = async () => {
    if (!user || !adjustmentForm.employee_id) return;

    try {
      const { error } = await supabase.rpc('apply_leave_adjustment', {
        p_employee_id: adjustmentForm.employee_id,
        p_year: adjustmentForm.year,
        p_adjustment_type: adjustmentForm.adjustment_type,
        p_amount: adjustmentForm.amount,
        p_reason: adjustmentForm.reason,
        p_adjusted_by: user.id
      });

      if (error) throw error;

      setShowAdjustmentModal(false);
      setAdjustmentForm({
        employee_id: '',
        year: new Date().getFullYear(),
        adjustment_type: 'add',
        amount: 1.00,
        reason: ''
      });
      fetchData();
    } catch (error: any) {
      alert('Erreur: ' + error.message);
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'approved':
        return <CheckCircle size={16} className="text-green-600" />;
      case 'rejected':
        return <XCircle size={16} className="text-red-600" />;
      case 'pending':
        return <Clock size={16} className="text-yellow-600" />;
      default:
        return <AlertCircle size={16} className="text-gray-600" />;
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'approved':
        return 'Approuvé';
      case 'rejected':
        return 'Refusé';
      case 'pending':
        return 'En attente';
      case 'cancelled':
        return 'Annulé';
      default:
        return status;
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Chargement...</p>
        </div>
      </div>
    );
  }

  const totalRequests = leaveRequests.length;
  const pendingRequests = leaveRequests.filter(r => r.status === 'pending').length;
  const approvedRequests = leaveRequests.filter(r => r.status === 'approved').length;
  const totalDaysTaken = leaveBalances.reduce((sum, b) => sum + Number(b.leave_taken), 0);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Gestion des Congés</h2>
          <p className="text-gray-600 mt-1">Suivez et gérez les congés de vos employés</p>
        </div>
      </div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Total demandes</p>
              <p className="text-2xl font-bold text-gray-900 mt-1">{totalRequests}</p>
            </div>
            <FileText className="text-blue-500" size={32} />
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">En attente</p>
              <p className="text-2xl font-bold text-yellow-600 mt-1">{pendingRequests}</p>
            </div>
            <Clock className="text-yellow-500" size={32} />
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Approuvées</p>
              <p className="text-2xl font-bold text-green-600 mt-1">{approvedRequests}</p>
            </div>
            <CheckCircle className="text-green-500" size={32} />
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Jours pris</p>
              <p className="text-2xl font-bold text-orange-600 mt-1">{totalDaysTaken.toFixed(1)}</p>
            </div>
            <CalendarCheck className="text-orange-500" size={32} />
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Employés actifs</p>
              <p className="text-2xl font-bold text-blue-600 mt-1">{employees.length}</p>
            </div>
            <Calendar className="text-blue-500" size={32} />
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="border-b border-gray-200">
        <nav className="-mb-px flex space-x-8">
          <button
            onClick={() => setActiveTab('balances')}
            className={`py-4 px-1 border-b-2 font-medium text-sm ${
              activeTab === 'balances'
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            <div className="flex items-center gap-2">
              <CalendarCheck size={18} />
              Soldes de congés
            </div>
          </button>
          <button
            onClick={() => setActiveTab('requests')}
            className={`py-4 px-1 border-b-2 font-medium text-sm ${
              activeTab === 'requests'
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            <div className="flex items-center gap-2">
              <Calendar size={18} />
              Demandes de congés
            </div>
          </button>
          <button
            onClick={() => setActiveTab('adjustments')}
            className={`py-4 px-1 border-b-2 font-medium text-sm ${
              activeTab === 'adjustments'
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            <div className="flex items-center gap-2">
              <History size={18} />
              Ajustements
            </div>
          </button>
        </nav>
      </div>

      {/* Soldes de congés */}
      {activeTab === 'balances' && (
        <div className="space-y-4">
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 mb-4">
            <div className="flex items-center gap-2 text-sm text-blue-900">
              <Info size={18} className="text-blue-600 flex-shrink-0" />
              <div>
                <p className="font-semibold mb-1">Système de calcul des congés :</p>
                <p className="text-blue-800">
                  <span className="font-medium">1 jour = 1.00</span> |
                  <span className="font-medium ml-2">½ journée = 0.50</span> |
                  <span className="font-medium ml-2">Balance = Droit - Pris</span>
                </p>
                <p className="text-xs text-blue-700 mt-1">
                  Exemple : 3.50 = 3 jours + une demi-journée
                </p>
              </div>
            </div>
          </div>

          <div className="flex justify-end">
            <button
              onClick={() => setShowBalanceModal(true)}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center gap-2"
            >
              <Plus size={18} />
              Définir des droits
            </button>
          </div>

          <div className="bg-white rounded-lg shadow overflow-hidden">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Employé</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Matricule</th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Droit (jours)</th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Pris (jours)</th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Balance (jours)</th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Statut</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {leaveBalances.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-6 py-12 text-center text-gray-500">
                      Aucun solde de congés défini pour {selectedYear}
                    </td>
                  </tr>
                ) : (
                  leaveBalances.map((balance) => (
                    <tr key={balance.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="font-medium text-gray-900">{balance.employee_name}</div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                        {balance.employee_number}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-right font-medium text-blue-600">
                        {Number(balance.leave_entitlement).toFixed(2)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-right font-medium text-orange-600">
                        {Number(balance.leave_taken).toFixed(2)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-right font-bold text-lg">
                        <span className={
                          Number(balance.leave_balance) > 0
                            ? 'text-green-600'
                            : Number(balance.leave_balance) === 0
                            ? 'text-gray-600'
                            : 'text-red-600'
                        }>
                          {Number(balance.leave_balance).toFixed(2)}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-right">
                        {Number(balance.leave_balance) < 0 ? (
                          <span className="px-2 py-1 text-xs rounded-full bg-red-100 text-red-800">
                            Dépassé
                          </span>
                        ) : Number(balance.leave_balance) === 0 ? (
                          <span className="px-2 py-1 text-xs rounded-full bg-gray-100 text-gray-800">
                            Épuisé
                          </span>
                        ) : (
                          <span className="px-2 py-1 text-xs rounded-full bg-green-100 text-green-800">
                            Disponible
                          </span>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Demandes de congés */}
      {activeTab === 'requests' && (
        <div className="space-y-4">
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 mb-4">
            <div className="flex items-center gap-2 text-sm text-blue-900">
              <Info size={18} className="text-blue-600 flex-shrink-0" />
              <div>
                <p className="font-semibold mb-1">Système de calcul des congés :</p>
                <p className="text-blue-800">
                  <span className="font-medium">1 jour = 1.00</span> |
                  <span className="font-medium ml-2">½ journée = 0.50</span> |
                  <span className="font-medium ml-2">Balance = Droit - Pris</span>
                </p>
              </div>
            </div>
          </div>

          <div className="flex justify-end">
            <button
              onClick={() => setShowRequestModal(true)}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center gap-2"
            >
              <Plus size={18} />
              Nouvelle demande
            </button>
          </div>

          <div className="space-y-3">
            {leaveRequests.length === 0 ? (
              <div className="text-center py-12 bg-white rounded-lg">
                <Calendar size={48} className="mx-auto text-gray-400 mb-3" />
                <p className="text-gray-500">Aucune demande de congé</p>
              </div>
            ) : (
              leaveRequests.map((request) => (
                <div key={request.id} className="bg-white rounded-lg shadow p-6">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        {getStatusIcon(request.status)}
                        <h3 className="font-semibold text-gray-900">{request.employee_name}</h3>
                        <span className="px-2 py-1 text-xs rounded-full bg-blue-100 text-blue-800">
                          {LEAVE_TYPES[request.leave_type as keyof typeof LEAVE_TYPES]}
                        </span>
                      </div>
                      <div className="grid grid-cols-2 gap-4 text-sm text-gray-600 mt-3">
                        <div>
                          <span className="font-medium">Du:</span> {new Date(request.start_date).toLocaleDateString('fr-FR')}
                        </div>
                        <div>
                          <span className="font-medium">Au:</span> {new Date(request.end_date).toLocaleDateString('fr-FR')}
                        </div>
                        <div>
                          <span className="font-medium">Durée:</span> {request.duration_days.toFixed(2)} jour(s)
                          {request.is_half_day && ' (demi-journée)'}
                        </div>
                        <div>
                          <span className="font-medium">Statut:</span> {getStatusText(request.status)}
                        </div>
                      </div>
                      {request.reason && (
                        <div className="mt-3 text-sm text-gray-600">
                          <span className="font-medium">Motif:</span> {request.reason}
                        </div>
                      )}
                      {request.affects_salary && (
                        <div className="mt-2 text-sm text-red-600 font-medium">
                          ⚠️ Affecte le salaire
                        </div>
                      )}
                    </div>
                    {request.status === 'pending' && (
                      <div className="flex gap-2">
                        <button
                          onClick={() => handleApproveRequest(request.id)}
                          className="px-3 py-1 bg-green-600 text-white rounded-lg hover:bg-green-700 text-sm"
                        >
                          Approuver
                        </button>
                        <button
                          onClick={() => {
                            const reason = prompt('Raison du refus:');
                            if (reason) handleRejectRequest(request.id, reason);
                          }}
                          className="px-3 py-1 bg-red-600 text-white rounded-lg hover:bg-red-700 text-sm"
                        >
                          Refuser
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* Ajustements */}
      {activeTab === 'adjustments' && (
        <div className="space-y-4">
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 mb-4">
            <div className="flex items-center gap-2 text-sm text-blue-900">
              <Info size={18} className="text-blue-600 flex-shrink-0" />
              <div>
                <p className="font-semibold mb-1">Système de calcul des congés :</p>
                <p className="text-blue-800">
                  <span className="font-medium">1 jour = 1.00</span> |
                  <span className="font-medium ml-2">½ journée = 0.50</span> |
                  <span className="font-medium ml-2">Balance = Droit - Pris</span>
                </p>
              </div>
            </div>
          </div>

          <div className="flex justify-end">
            <button
              onClick={() => setShowAdjustmentModal(true)}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center gap-2"
            >
              <Plus size={18} />
              Ajustement manuel
            </button>
          </div>

          <div className="bg-white rounded-lg shadow overflow-hidden">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Date</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Employé</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Type</th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Montant</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Motif</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Par</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {leaveAdjustments.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-6 py-12 text-center text-gray-500">
                      Aucun ajustement
                    </td>
                  </tr>
                ) : (
                  leaveAdjustments.map((adj) => (
                    <tr key={adj.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                        {new Date(adj.created_at).toLocaleDateString('fr-FR')}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap font-medium text-gray-900">
                        {adj.employee_name}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`px-2 py-1 text-xs rounded-full ${
                          adj.adjustment_type === 'add'
                            ? 'bg-green-100 text-green-800'
                            : 'bg-red-100 text-red-800'
                        }`}>
                          {adj.adjustment_type === 'add' ? 'Ajout' : 'Retrait'}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-right font-medium">
                        <span className={adj.adjustment_type === 'add' ? 'text-green-600' : 'text-red-600'}>
                          {adj.adjustment_type === 'add' ? '+' : '-'}{adj.amount.toFixed(2)}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-600">
                        {adj.reason}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                        {adj.adjuster_name}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal: Define Balance */}
      {showBalanceModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg max-w-md w-full p-6">
            <h3 className="text-lg font-semibold mb-4">Définir les droits aux congés</h3>

            <div className="bg-green-50 border border-green-200 rounded-lg p-3 mb-4">
              <div className="flex items-center gap-2 text-xs text-green-900">
                <Info size={16} className="text-green-600 flex-shrink-0" />
                <div>
                  <p className="font-semibold">Système de calcul :</p>
                  <p className="text-green-800">1 jour = 1.00 | ½ journée = 0.50 | Balance = Droit - Pris</p>
                </div>
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Employé *</label>
                <select
                  value={balanceForm.employee_id}
                  onChange={(e) => setBalanceForm({ ...balanceForm, employee_id: e.target.value })}
                  className="w-full px-4 py-2 border rounded-lg"
                  required
                >
                  <option value="">Sélectionner un employé</option>
                  {employees.map((emp) => (
                    <option key={emp.id} value={emp.id}>
                      {emp.first_name} {emp.last_name} - {emp.employee_number}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Année</label>
                <input
                  type="number"
                  value={balanceForm.year}
                  onChange={(e) => setBalanceForm({ ...balanceForm, year: Number(e.target.value) })}
                  className="w-full px-4 py-2 border rounded-lg"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Droit aux congés (jours)
                </label>
                <input
                  type="number"
                  step="0.50"
                  min="0"
                  value={balanceForm.leave_entitlement}
                  onChange={(e) => setBalanceForm({ ...balanceForm, leave_entitlement: Number(e.target.value) })}
                  className="w-full px-4 py-2 border rounded-lg"
                  required
                />
                <p className="text-xs text-gray-500 mt-1">Ex: 26.00 = 26 jours, 2.50 = 2 jours et demi</p>
              </div>
            </div>

            <div className="flex gap-2 mt-6">
              <button
                onClick={() => setShowBalanceModal(false)}
                className="flex-1 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
              >
                Annuler
              </button>
              <button
                onClick={handleCreateBalance}
                className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
              >
                Enregistrer
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Create Request */}
      {showRequestModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg max-w-2xl w-full p-6 max-h-[90vh] overflow-y-auto">
            <h3 className="text-lg font-semibold mb-4">Nouvelle demande de congé</h3>

            <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 mb-4">
              <div className="flex items-center gap-2 text-xs text-blue-900">
                <Info size={16} className="text-blue-600 flex-shrink-0" />
                <div>
                  <p className="font-semibold">Système de calcul :</p>
                  <p className="text-blue-800">1 jour = 1.00 | ½ journée = 0.50 | Balance = Droit - Pris</p>
                </div>
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Employé *</label>
                <select
                  value={requestForm.employee_id}
                  onChange={(e) => setRequestForm({ ...requestForm, employee_id: e.target.value })}
                  className="w-full px-4 py-2 border rounded-lg"
                  required
                >
                  <option value="">Sélectionner un employé</option>
                  {employees.map((emp) => (
                    <option key={emp.id} value={emp.id}>
                      {emp.first_name} {emp.last_name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Type de congé</label>
                <select
                  value={requestForm.leave_type}
                  onChange={(e) => setRequestForm({ ...requestForm, leave_type: e.target.value })}
                  className="w-full px-4 py-2 border rounded-lg"
                >
                  {Object.entries(LEAVE_TYPES).map(([key, label]) => (
                    <option key={key} value={key}>{label}</option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Date de début</label>
                  <input
                    type="date"
                    value={requestForm.start_date}
                    onChange={(e) => setRequestForm({ ...requestForm, start_date: e.target.value })}
                    className="w-full px-4 py-2 border rounded-lg"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Date de fin</label>
                  <input
                    type="date"
                    value={requestForm.end_date}
                    onChange={(e) => setRequestForm({ ...requestForm, end_date: e.target.value })}
                    className="w-full px-4 py-2 border rounded-lg"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Durée (jours)</label>
                <input
                  type="number"
                  step="0.50"
                  min="0.50"
                  value={requestForm.duration_days}
                  onChange={(e) => setRequestForm({ ...requestForm, duration_days: Number(e.target.value) })}
                  className="w-full px-4 py-2 border rounded-lg"
                  required
                />
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="is_half_day"
                  checked={requestForm.is_half_day}
                  onChange={(e) => setRequestForm({ ...requestForm, is_half_day: e.target.checked })}
                  className="rounded"
                />
                <label htmlFor="is_half_day" className="text-sm text-gray-700">
                  Demi-journée (0.50)
                </label>
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="affects_salary"
                  checked={requestForm.affects_salary}
                  onChange={(e) => setRequestForm({ ...requestForm, affects_salary: e.target.checked })}
                  className="rounded"
                />
                <label htmlFor="affects_salary" className="text-sm text-gray-700">
                  Affecte le salaire (congé non payé)
                </label>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Motif</label>
                <textarea
                  value={requestForm.reason}
                  onChange={(e) => setRequestForm({ ...requestForm, reason: e.target.value })}
                  rows={3}
                  className="w-full px-4 py-2 border rounded-lg"
                />
              </div>
            </div>

            <div className="flex gap-2 mt-6">
              <button
                onClick={() => setShowRequestModal(false)}
                className="flex-1 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
              >
                Annuler
              </button>
              <button
                onClick={handleCreateRequest}
                className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
              >
                Créer
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Create Adjustment */}
      {showAdjustmentModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg max-w-md w-full p-6">
            <h3 className="text-lg font-semibold mb-4">Ajustement manuel</h3>

            <div className="bg-orange-50 border border-orange-200 rounded-lg p-3 mb-4">
              <div className="flex items-center gap-2 text-xs text-orange-900">
                <Info size={16} className="text-orange-600 flex-shrink-0" />
                <div>
                  <p className="font-semibold">Système de calcul :</p>
                  <p className="text-orange-800">1 jour = 1.00 | ½ journée = 0.50 | Balance = Droit - Pris</p>
                </div>
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Employé *</label>
                <select
                  value={adjustmentForm.employee_id}
                  onChange={(e) => setAdjustmentForm({ ...adjustmentForm, employee_id: e.target.value })}
                  className="w-full px-4 py-2 border rounded-lg"
                  required
                >
                  <option value="">Sélectionner un employé</option>
                  {employees.map((emp) => (
                    <option key={emp.id} value={emp.id}>
                      {emp.first_name} {emp.last_name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Type</label>
                <select
                  value={adjustmentForm.adjustment_type}
                  onChange={(e) => setAdjustmentForm({ ...adjustmentForm, adjustment_type: e.target.value })}
                  className="w-full px-4 py-2 border rounded-lg"
                >
                  <option value="add">Ajout</option>
                  <option value="subtract">Retrait</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Montant (jours)</label>
                <input
                  type="number"
                  step="0.50"
                  min="0.50"
                  value={adjustmentForm.amount}
                  onChange={(e) => setAdjustmentForm({ ...adjustmentForm, amount: Number(e.target.value) })}
                  className="w-full px-4 py-2 border rounded-lg"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Motif *</label>
                <textarea
                  value={adjustmentForm.reason}
                  onChange={(e) => setAdjustmentForm({ ...adjustmentForm, reason: e.target.value })}
                  rows={3}
                  className="w-full px-4 py-2 border rounded-lg"
                  required
                />
              </div>
            </div>

            <div className="flex gap-2 mt-6">
              <button
                onClick={() => setShowAdjustmentModal(false)}
                className="flex-1 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
              >
                Annuler
              </button>
              <button
                onClick={handleCreateAdjustment}
                className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
              >
                Appliquer
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
