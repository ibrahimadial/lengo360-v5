import { useState, useEffect } from 'react';
import { Users, Plus, X, Calendar, UserCheck, Briefcase, Building, FolderKanban, Clock, Eye, Edit, Trash2, Search, Filter, ArrowRight, TrendingUp, CheckCircle, Activity } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';

interface Assignment {
  id: string;
  employee_id: string;
  employee_name?: string;
  assignment_type: string;
  from_value: string | null;
  to_value: string;
  start_date: string;
  end_date: string | null;
  reason: string | null;
  notes: string | null;
  status: string;
  created_at: string;
}

interface Employee {
  id: string;
  first_name: string;
  last_name: string;
  employee_number: string;
  position: string;
  department_id: string;
}

interface AssignmentsManagerProps {
  isEmployeeView?: boolean;
}

export default function AssignmentsManager({ isEmployeeView = false }: AssignmentsManagerProps) {
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('active');
  const [showModal, setShowModal] = useState(false);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [selectedAssignment, setSelectedAssignment] = useState<Assignment | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const { user } = useAuth();

  const [formData, setFormData] = useState({
    employee_id: '',
    assignment_type: 'position',
    from_value: '',
    to_value: '',
    start_date: new Date().toISOString().split('T')[0],
    end_date: '',
    reason: '',
    notes: '',
    status: 'active'
  });

  const assignmentTypes = [
    { value: 'position', label: 'Poste', icon: Briefcase, color: 'from-blue-500 to-blue-600', bgLight: 'bg-blue-50', textColor: 'text-blue-700', borderColor: 'border-blue-200' },
    { value: 'department', label: 'Département', icon: Building, color: 'from-green-500 to-green-600', bgLight: 'bg-green-50', textColor: 'text-green-700', borderColor: 'border-green-200' },
    { value: 'project', label: 'Projet', icon: FolderKanban, color: 'from-purple-500 to-purple-600', bgLight: 'bg-purple-50', textColor: 'text-purple-700', borderColor: 'border-purple-200' },
    { value: 'team', label: 'Équipe', icon: Users, color: 'from-orange-500 to-orange-600', bgLight: 'bg-orange-50', textColor: 'text-orange-700', borderColor: 'border-orange-200' },
    { value: 'temporary', label: 'Temporaire', icon: Clock, color: 'from-yellow-500 to-yellow-600', bgLight: 'bg-yellow-50', textColor: 'text-yellow-700', borderColor: 'border-yellow-200' }
  ];

  useEffect(() => {
    if (user) {
      fetchEmployees();
      fetchAssignments();
    }
  }, [user]);

  const fetchEmployees = async () => {
    try {
      const { data: profile } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user?.id)
        .single();

      if (!profile?.company_id) return;

      const { data, error } = await supabase
        .from('employees')
        .select('id, first_name, last_name, employee_number, position, department_id')
        .eq('company_id', profile.company_id)
        .eq('status', 'active')
        .order('first_name');

      if (error) throw error;
      setEmployees(data || []);
    } catch (error) {
    }
  };

  const fetchAssignments = async () => {
    try {
      setLoading(true);
      const { data: profile } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user?.id)
        .single();

      if (!profile?.company_id) return;

      const { data, error } = await supabase
        .from('employee_assignments')
        .select(`
          *,
          employees!inner(
            first_name,
            last_name,
            employee_number,
            company_id
          )
        `)
        .eq('company_id', profile.company_id)
        .order('start_date', { ascending: false });

      if (error) throw error;

      const formattedData = data?.map(assignment => ({
        ...assignment,
        employee_name: `${assignment.employees.first_name} ${assignment.employees.last_name}`
      })) || [];

      setAssignments(formattedData);
    } catch (error) {
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      const { data: profile } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user?.id)
        .single();

      if (!profile?.company_id) return;

      const { data: employee } = await supabase
        .from('employees')
        .select('id')
        .eq('user_id', user.id)
        .eq('company_id', profile.company_id)
        .maybeSingle();

      const assignmentData = {
        company_id: profile.company_id,
        employee_id: formData.employee_id,
        assignment_type: formData.assignment_type,
        from_value: formData.from_value || null,
        to_value: formData.to_value,
        start_date: formData.start_date,
        end_date: formData.end_date || null,
        reason: formData.reason || null,
        notes: formData.notes || null,
        status: formData.status,
        assigned_by: employee?.id || null
      };

      if (isEditing && selectedAssignment) {
        const { error } = await supabase
          .from('employee_assignments')
          .update(assignmentData)
          .eq('id', selectedAssignment.id);

        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('employee_assignments')
          .insert(assignmentData);

        if (error) throw error;
      }

      setShowModal(false);
      resetForm();
      fetchAssignments();
    } catch (error) {
      alert('Erreur lors de l\'enregistrement de l\'affectation');
    }
  };

  const handleEdit = (assignment: Assignment) => {
    setSelectedAssignment(assignment);
    setFormData({
      employee_id: assignment.employee_id,
      assignment_type: assignment.assignment_type,
      from_value: assignment.from_value || '',
      to_value: assignment.to_value,
      start_date: assignment.start_date,
      end_date: assignment.end_date || '',
      reason: assignment.reason || '',
      notes: assignment.notes || '',
      status: assignment.status
    });
    setIsEditing(true);
    setShowModal(true);
  };

  const handleDelete = async (assignmentId: string) => {
    if (!confirm('Voulez-vous supprimer cette affectation ?')) return;

    try {
      const { error } = await supabase
        .from('employee_assignments')
        .delete()
        .eq('id', assignmentId);

      if (error) throw error;
      fetchAssignments();
    } catch (error) {
    }
  };

  const handleComplete = async (assignmentId: string) => {
    try {
      const { error } = await supabase
        .from('employee_assignments')
        .update({
          status: 'completed',
          end_date: new Date().toISOString().split('T')[0]
        })
        .eq('id', assignmentId);

      if (error) throw error;
      fetchAssignments();
    } catch (error) {
    }
  };

  const resetForm = () => {
    setFormData({
      employee_id: '',
      assignment_type: 'position',
      from_value: '',
      to_value: '',
      start_date: new Date().toISOString().split('T')[0],
      end_date: '',
      reason: '',
      notes: '',
      status: 'active'
    });
    setIsEditing(false);
    setSelectedAssignment(null);
  };

  const filteredAssignments = assignments.filter(assignment => {
    const matchesSearch =
      assignment.employee_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      assignment.to_value.toLowerCase().includes(searchTerm.toLowerCase()) ||
      assignment.from_value?.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesType = typeFilter === 'all' || assignment.assignment_type === typeFilter;
    const matchesStatus = statusFilter === 'all' || assignment.status === statusFilter;

    return matchesSearch && matchesType && matchesStatus;
  });

  const getTypeInfo = (type: string) => {
    return assignmentTypes.find(t => t.value === type) || {
      label: type,
      icon: Users,
      color: 'from-gray-500 to-gray-600',
      bgLight: 'bg-gray-50',
      textColor: 'text-gray-700',
      borderColor: 'border-gray-200'
    };
  };

  const getStatusBadge = (status: string) => {
    const statusConfig: Record<string, { label: string; className: string; icon: any }> = {
      active: { label: 'En cours', className: 'bg-green-100 text-green-800 border-green-200', icon: Activity },
      completed: { label: 'Terminée', className: 'bg-blue-100 text-blue-800 border-blue-200', icon: CheckCircle },
      cancelled: { label: 'Annulée', className: 'bg-red-100 text-red-800 border-red-200', icon: X }
    };

    const config = statusConfig[status] || { label: status, className: 'bg-gray-100 text-gray-800 border-gray-200', icon: Activity };
    const StatusIcon = config.icon;

    return (
      <span className={`inline-flex items-center gap-1.5 px-3 py-1 text-xs font-bold rounded-full border ${config.className}`}>
        <StatusIcon size={12} />
        {config.label}
      </span>
    );
  };

  const getStats = () => {
    const activeAssignments = assignments.filter(a => a.status === 'active').length;
    const completedAssignments = assignments.filter(a => a.status === 'completed').length;
    const byType = assignmentTypes.map(type => ({
      ...type,
      count: assignments.filter(a => a.assignment_type === type.value).length
    }));
    return { total: assignments.length, active: activeAssignments, completed: completedAssignments, byType };
  };

  const stats = getStats();

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="relative">
          <div className="w-16 h-16 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin"></div>
          <Users className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 text-blue-600" size={24} />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header avec gradient et statistiques */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-green-600 via-green-700 to-green-800 p-8 shadow-xl">
        <div className="absolute top-0 right-0 w-64 h-64 bg-white opacity-5 rounded-full -mr-32 -mt-32"></div>
        <div className="absolute bottom-0 left-0 w-48 h-48 bg-white opacity-5 rounded-full -ml-24 -mb-24"></div>

        <div className="relative z-10">
          <div className="flex items-start justify-between">
            <div>
              <h3 className="text-3xl font-bold text-white mb-2">
                Affectations des Employés
              </h3>
              <p className="text-green-100 text-lg">
                {isEmployeeView ? 'Consulter vos affectations' : 'Historique des mutations et affectations'}
              </p>
            </div>
            {!isEmployeeView && (
              <button
                onClick={() => {
                  resetForm();
                  setShowModal(true);
                }}
                className="flex items-center gap-2 px-6 py-3 bg-white text-green-600 rounded-xl hover:bg-green-50 transition-all shadow-lg hover:shadow-xl transform hover:-translate-y-0.5 font-semibold"
              >
                <Plus size={20} />
                <span>Nouvelle affectation</span>
              </button>
            )}
          </div>

          {/* Statistiques */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-8">
            <div className="bg-white bg-opacity-20 backdrop-blur-sm rounded-xl p-4 border border-white border-opacity-30">
              <div className="flex items-center gap-3">
                <div className="p-3 bg-white bg-opacity-20 rounded-lg">
                  <Users className="text-white" size={24} />
                </div>
                <div>
                  <p className="text-green-100 text-sm">Total</p>
                  <p className="text-white text-2xl font-bold">{stats.total}</p>
                </div>
              </div>
            </div>

            <div className="bg-white bg-opacity-20 backdrop-blur-sm rounded-xl p-4 border border-white border-opacity-30">
              <div className="flex items-center gap-3">
                <div className="p-3 bg-white bg-opacity-20 rounded-lg">
                  <Activity className="text-white" size={24} />
                </div>
                <div>
                  <p className="text-green-100 text-sm">En cours</p>
                  <p className="text-white text-2xl font-bold">{stats.active}</p>
                </div>
              </div>
            </div>

            <div className="bg-white bg-opacity-20 backdrop-blur-sm rounded-xl p-4 border border-white border-opacity-30">
              <div className="flex items-center gap-3">
                <div className="p-3 bg-white bg-opacity-20 rounded-lg">
                  <CheckCircle className="text-white" size={24} />
                </div>
                <div>
                  <p className="text-green-100 text-sm">Terminées</p>
                  <p className="text-white text-2xl font-bold">{stats.completed}</p>
                </div>
              </div>
            </div>

            <div className="bg-white bg-opacity-20 backdrop-blur-sm rounded-xl p-4 border border-white border-opacity-30">
              <div className="flex items-center gap-3">
                <div className="p-3 bg-white bg-opacity-20 rounded-lg">
                  <TrendingUp className="text-white" size={24} />
                </div>
                <div>
                  <p className="text-green-100 text-sm">Promotions</p>
                  <p className="text-white text-2xl font-bold">{stats.byType.find(t => t.value === 'position')?.count || 0}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Filtres modernes */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
        <div className="flex items-center gap-2 mb-4">
          <Filter size={20} className="text-gray-600" />
          <h4 className="font-semibold text-gray-900">Filtres</h4>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
            <input
              type="text"
              placeholder="Rechercher un employé..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all"
            />
          </div>

          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all"
          >
            <option value="all">Tous les types</option>
            {assignmentTypes.map(type => (
              <option key={type.value} value={type.value}>{type.label}</option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all"
          >
            <option value="all">Tous les statuts</option>
            <option value="active">En cours</option>
            <option value="completed">Terminées</option>
            <option value="cancelled">Annulées</option>
          </select>
        </div>
      </div>

      {/* Grille de cartes modernes */}
      {filteredAssignments.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredAssignments.map((assignment) => {
            const typeInfo = getTypeInfo(assignment.assignment_type);
            const TypeIcon = typeInfo.icon;

            return (
              <div
                key={assignment.id}
                className="group bg-white rounded-xl shadow-sm hover:shadow-xl transition-all duration-300 overflow-hidden border border-gray-200"
              >
                {/* En-tête coloré */}
                <div className={`bg-gradient-to-r ${typeInfo.color} p-4 relative overflow-hidden`}>
                  <div className="absolute top-0 right-0 w-32 h-32 bg-white opacity-10 rounded-full -mr-16 -mt-16"></div>
                  <div className="relative z-10">
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <div className="p-2 bg-white bg-opacity-20 rounded-lg">
                          <TypeIcon className="text-white" size={20} />
                        </div>
                        <span className="text-white font-bold text-sm">{typeInfo.label}</span>
                      </div>
                      {getStatusBadge(assignment.status)}
                    </div>
                    <h4 className="text-white font-bold text-lg line-clamp-1">{assignment.employee_name}</h4>
                  </div>
                </div>

                {/* Contenu */}
                <div className="p-5">
                  {/* Transition */}
                  <div className="mb-4 p-3 bg-gradient-to-r from-gray-50 to-gray-100 rounded-lg">
                    <div className="flex items-center justify-between text-sm">
                      {assignment.from_value && (
                        <>
                          <span className="text-gray-600 font-medium line-clamp-1 flex-1">{assignment.from_value}</span>
                          <ArrowRight className="text-gray-400 mx-2 flex-shrink-0" size={16} />
                        </>
                      )}
                      <span className="text-gray-900 font-bold line-clamp-1 flex-1">{assignment.to_value}</span>
                    </div>
                  </div>

                  {/* Détails */}
                  <div className="space-y-3">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-gray-500 flex items-center gap-2">
                        <Calendar size={14} />
                        Début
                      </span>
                      <span className="font-medium text-gray-900">
                        {new Date(assignment.start_date).toLocaleDateString('fr-FR')}
                      </span>
                    </div>

                    {assignment.end_date && (
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-gray-500 flex items-center gap-2">
                          <Calendar size={14} />
                          Fin
                        </span>
                        <span className="font-medium text-gray-900">
                          {new Date(assignment.end_date).toLocaleDateString('fr-FR')}
                        </span>
                      </div>
                    )}

                    {assignment.reason && (
                      <div className="pt-2 border-t border-gray-200">
                        <p className="text-xs text-gray-500 mb-1">Raison</p>
                        <p className="text-sm text-gray-700 line-clamp-2">{assignment.reason}</p>
                      </div>
                    )}
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-2 pt-4 mt-4 border-t border-gray-200">
                    <button
                      onClick={() => {
                        setSelectedAssignment(assignment);
                        setShowDetailsModal(true);
                      }}
                      className="flex-1 flex items-center justify-center gap-2 px-3 py-2.5 text-sm font-medium text-blue-600 bg-blue-50 rounded-lg hover:bg-blue-100 transition-colors"
                    >
                      <Eye size={16} />
                      <span>Détails</span>
                    </button>

                    {!isEmployeeView && (
                      <div className="flex gap-1">
                        {assignment.status === 'active' && (
                          <>
                            <button
                              onClick={() => handleEdit(assignment)}
                              className="p-2.5 text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
                              title="Modifier"
                            >
                              <Edit size={16} />
                            </button>

                            <button
                              onClick={() => handleComplete(assignment.id)}
                              className="p-2.5 text-green-600 hover:bg-green-50 rounded-lg transition-colors"
                              title="Terminer"
                            >
                              <UserCheck size={16} />
                            </button>
                          </>
                        )}

                        <button
                          onClick={() => handleDelete(assignment.id)}
                          className="p-2.5 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                          title="Supprimer"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="text-center py-16 bg-gradient-to-br from-gray-50 to-gray-100 rounded-2xl border-2 border-dashed border-gray-300">
          <div className="inline-flex items-center justify-center w-20 h-20 bg-white rounded-full shadow-lg mb-4">
            <Users className="text-gray-400" size={40} />
          </div>
          <h3 className="text-xl font-semibold text-gray-900 mb-2">Aucune affectation trouvée</h3>
          <p className="text-gray-600 mb-6">
            {searchTerm || typeFilter !== 'all' || statusFilter !== 'all'
              ? 'Aucune affectation ne correspond à vos critères de recherche.'
              : 'Commencez par créer votre première affectation.'}
          </p>
          {!isEmployeeView && !searchTerm && typeFilter === 'all' && statusFilter === 'all' && (
            <button
              onClick={() => {
                resetForm();
                setShowModal(true);
              }}
              className="inline-flex items-center gap-2 px-6 py-3 bg-green-600 text-white rounded-xl hover:bg-green-700 transition-all shadow-lg hover:shadow-xl transform hover:-translate-y-0.5 font-semibold"
            >
              <Plus size={20} />
              <span>Nouvelle affectation</span>
            </button>
          )}
        </div>
      )}

      {/* Modal d'ajout/édition moderne */}
      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-60 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl animate-in slide-in-from-bottom duration-300">
            <div className="sticky top-0 z-10 bg-gradient-to-r from-green-600 to-green-700 p-6 rounded-t-2xl">
              <div className="flex items-center justify-between">
                <h3 className="text-2xl font-bold text-white">
                  {isEditing ? 'Modifier l\'affectation' : 'Nouvelle affectation'}
                </h3>
                <button
                  onClick={() => {
                    setShowModal(false);
                    resetForm();
                  }}
                  className="text-white hover:bg-white hover:bg-opacity-20 p-2 rounded-lg transition-colors"
                >
                  <X size={24} />
                </button>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-5">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Employé *
                </label>
                <select
                  required
                  value={formData.employee_id}
                  onChange={(e) => setFormData({ ...formData, employee_id: e.target.value })}
                  className="w-full px-4 py-3 border-2 border-gray-300 rounded-xl focus:ring-2 focus:ring-green-500 focus:border-green-500 transition-all"
                >
                  <option value="">Sélectionner un employé</option>
                  {employees.map(emp => (
                    <option key={emp.id} value={emp.id}>
                      {emp.first_name} {emp.last_name} - {emp.employee_number}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Type d'affectation *
                </label>
                <select
                  required
                  value={formData.assignment_type}
                  onChange={(e) => setFormData({ ...formData, assignment_type: e.target.value })}
                  className="w-full px-4 py-3 border-2 border-gray-300 rounded-xl focus:ring-2 focus:ring-green-500 focus:border-green-500 transition-all"
                >
                  {assignmentTypes.map(type => (
                    <option key={type.value} value={type.value}>
                      {type.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    De (ancienne valeur)
                  </label>
                  <input
                    type="text"
                    value={formData.from_value}
                    onChange={(e) => setFormData({ ...formData, from_value: e.target.value })}
                    placeholder="Ex: Comptable"
                    className="w-full px-4 py-3 border-2 border-gray-300 rounded-xl focus:ring-2 focus:ring-green-500 focus:border-green-500 transition-all"
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Vers (nouvelle valeur) *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.to_value}
                    onChange={(e) => setFormData({ ...formData, to_value: e.target.value })}
                    placeholder="Ex: Chef comptable"
                    className="w-full px-4 py-3 border-2 border-gray-300 rounded-xl focus:ring-2 focus:ring-green-500 focus:border-green-500 transition-all"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Date de début *
                  </label>
                  <input
                    type="date"
                    required
                    value={formData.start_date}
                    onChange={(e) => setFormData({ ...formData, start_date: e.target.value })}
                    className="w-full px-4 py-3 border-2 border-gray-300 rounded-xl focus:ring-2 focus:ring-green-500 focus:border-green-500 transition-all"
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Date de fin
                  </label>
                  <input
                    type="date"
                    value={formData.end_date}
                    onChange={(e) => setFormData({ ...formData, end_date: e.target.value })}
                    className="w-full px-4 py-3 border-2 border-gray-300 rounded-xl focus:ring-2 focus:ring-green-500 focus:border-green-500 transition-all"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Raison du changement
                </label>
                <input
                  type="text"
                  value={formData.reason}
                  onChange={(e) => setFormData({ ...formData, reason: e.target.value })}
                  placeholder="Ex: Promotion, Restructuration, etc."
                  className="w-full px-4 py-3 border-2 border-gray-300 rounded-xl focus:ring-2 focus:ring-green-500 focus:border-green-500 transition-all"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Notes
                </label>
                <textarea
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  rows={3}
                  className="w-full px-4 py-3 border-2 border-gray-300 rounded-xl focus:ring-2 focus:ring-green-500 focus:border-green-500 transition-all resize-none"
                  placeholder="Notes ou remarques supplémentaires"
                />
              </div>

              {isEditing && (
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Statut
                  </label>
                  <select
                    value={formData.status}
                    onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                    className="w-full px-4 py-3 border-2 border-gray-300 rounded-xl focus:ring-2 focus:ring-green-500 focus:border-green-500 transition-all"
                  >
                    <option value="active">En cours</option>
                    <option value="completed">Terminée</option>
                    <option value="cancelled">Annulée</option>
                  </select>
                </div>
              )}

              <div className="flex justify-end gap-3 pt-4 border-t border-gray-200">
                <button
                  type="button"
                  onClick={() => {
                    setShowModal(false);
                    resetForm();
                  }}
                  className="px-6 py-3 text-gray-700 bg-gray-100 rounded-xl hover:bg-gray-200 font-semibold transition-all"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="px-6 py-3 bg-gradient-to-r from-green-600 to-green-700 text-white rounded-xl hover:from-green-700 hover:to-green-800 flex items-center gap-2 font-semibold shadow-lg hover:shadow-xl transition-all"
                >
                  {isEditing ? 'Mettre à jour' : 'Créer'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal de détails moderne */}
      {showDetailsModal && selectedAssignment && (
        <div className="fixed inset-0 bg-black bg-opacity-60 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl max-w-2xl w-full shadow-2xl animate-in slide-in-from-bottom duration-300">
            <div className="bg-gradient-to-r from-green-600 to-green-700 p-6 rounded-t-2xl">
              <div className="flex items-center justify-between">
                <h3 className="text-2xl font-bold text-white">Détails de l'affectation</h3>
                <button
                  onClick={() => setShowDetailsModal(false)}
                  className="text-white hover:bg-white hover:bg-opacity-20 p-2 rounded-lg transition-colors"
                >
                  <X size={24} />
                </button>
              </div>
            </div>

            <div className="p-6 space-y-5">
              <div className="bg-gray-50 p-4 rounded-xl">
                <label className="text-sm font-semibold text-gray-500 block mb-1">Employé</label>
                <p className="text-gray-900 font-semibold text-lg">{selectedAssignment.employee_name}</p>
              </div>

              <div className="bg-gradient-to-r from-gray-50 to-gray-100 p-4 rounded-xl">
                <label className="text-sm font-semibold text-gray-500 block mb-2">Type d'affectation</label>
                <div className="flex items-center gap-2">
                  {(() => {
                    const typeInfo = getTypeInfo(selectedAssignment.assignment_type);
                    const TypeIcon = typeInfo.icon;
                    return (
                      <>
                        <div className={`p-2 ${typeInfo.bgLight} rounded-lg`}>
                          <TypeIcon className={typeInfo.textColor} size={20} />
                        </div>
                        <span className="text-gray-900 font-medium text-lg">{typeInfo.label}</span>
                      </>
                    );
                  })()}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className={`p-4 rounded-xl ${selectedAssignment.from_value ? 'bg-orange-50 border border-orange-200' : 'bg-gray-50'}`}>
                  <label className="text-sm font-semibold text-gray-500 block mb-1">De</label>
                  <p className="text-gray-900 font-medium">{selectedAssignment.from_value || 'Non spécifié'}</p>
                </div>

                <div className="bg-green-50 p-4 rounded-xl border border-green-200">
                  <label className="text-sm font-semibold text-gray-500 block mb-1">Vers</label>
                  <p className="text-green-900 font-bold">{selectedAssignment.to_value}</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="bg-blue-50 p-4 rounded-xl">
                  <label className="text-sm font-semibold text-blue-700 block mb-1">Date de début</label>
                  <p className="text-blue-900 font-bold">
                    {new Date(selectedAssignment.start_date).toLocaleDateString('fr-FR', {
                      day: 'numeric',
                      month: 'long',
                      year: 'numeric'
                    })}
                  </p>
                </div>

                <div className="bg-gray-50 p-4 rounded-xl">
                  <label className="text-sm font-semibold text-gray-500 block mb-1">Date de fin</label>
                  <p className="text-gray-900 font-medium">
                    {selectedAssignment.end_date
                      ? new Date(selectedAssignment.end_date).toLocaleDateString('fr-FR', {
                          day: 'numeric',
                          month: 'long',
                          year: 'numeric'
                        })
                      : 'En cours'
                    }
                  </p>
                </div>
              </div>

              {selectedAssignment.reason && (
                <div className="bg-yellow-50 p-4 rounded-xl border border-yellow-200">
                  <label className="text-sm font-semibold text-yellow-700 block mb-1">Raison</label>
                  <p className="text-yellow-900">{selectedAssignment.reason}</p>
                </div>
              )}

              {selectedAssignment.notes && (
                <div className="bg-gray-50 p-4 rounded-xl">
                  <label className="text-sm font-semibold text-gray-500 block mb-1">Notes</label>
                  <p className="text-gray-700">{selectedAssignment.notes}</p>
                </div>
              )}

              <div className="bg-gradient-to-r from-gray-50 to-gray-100 p-4 rounded-xl">
                <label className="text-sm font-semibold text-gray-500 block mb-2">Statut</label>
                <div>{getStatusBadge(selectedAssignment.status)}</div>
              </div>
            </div>

            <div className="flex justify-end gap-3 p-6 border-t border-gray-200 bg-gray-50 rounded-b-2xl">
              <button
                onClick={() => setShowDetailsModal(false)}
                className="px-6 py-3 text-gray-700 bg-white border-2 border-gray-300 rounded-xl hover:bg-gray-50 font-semibold transition-all"
              >
                Fermer
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
