import { useState, useEffect } from 'react';
import { Calendar, DollarSign, User, FolderOpen, Briefcase, FileText, Receipt, Sparkles } from 'lucide-react';
import LeaveRequestsManager from './LeaveRequestsManager';
import ExpenseReportsManager from './ExpenseReportsManager';
import EmployeeDocumentsManager from './EmployeeDocumentsManager';
import AssignmentsManager from './AssignmentsManager';
import HRDocumentsManager from './HRDocumentsManager';
import EmployeePayrollSlips from './EmployeePayrollSlips';
import { useAuth } from '../../contexts/AuthContext';
import { supabase } from '../../lib/supabase';

export default function HREmployeeView() {
  const { profile } = useAuth();
  const [selectedTab, setSelectedTab] = useState<'leave' | 'expenses' | 'documents' | 'assignments' | 'hr-docs' | 'payroll'>('leave');
  const [totalRequests, setTotalRequests] = useState(0);
  const [pendingRequests, setPendingRequests] = useState(0);

  useEffect(() => {
    if (!profile?.id) return;

    const fetchRequestsCount = async () => {
      try {
        const { data: leaveRequests } = await supabase
          .from('leave_requests')
          .select('status')
          .eq('employee_id', profile.id);

        const { data: expenseReports } = await supabase
          .from('expense_reports')
          .select('status')
          .eq('employee_id', profile.id);

        const { data: breakRequests } = await supabase
          .from('break_requests')
          .select('status')
          .eq('employee_id', profile.id);

        const allRequests = [
          ...(leaveRequests || []),
          ...(expenseReports || []),
          ...(breakRequests || [])
        ];

        const pending = allRequests.filter(req => req.status === 'pending').length;

        setTotalRequests(allRequests.length);
        setPendingRequests(pending);
      } catch (error) {
              }
    };

    fetchRequestsCount();
  }, [profile?.id]);

  const tabs = [
    {
      id: 'leave' as const,
      label: 'Congés',
      description: 'Demandes et soldes',
      icon: Calendar,
      color: 'from-blue-500 to-blue-600',
      bgColor: 'bg-blue-50',
      textColor: 'text-blue-600',
      hoverColor: 'hover:bg-blue-100'
    },
    {
      id: 'expenses' as const,
      label: 'Notes de frais',
      description: 'Remboursements',
      icon: DollarSign,
      color: 'from-green-500 to-green-600',
      bgColor: 'bg-green-50',
      textColor: 'text-green-600',
      hoverColor: 'hover:bg-green-100'
    },
    {
      id: 'payroll' as const,
      label: 'Bulletins de Paie',
      description: 'Historique salaires',
      icon: Receipt,
      color: 'from-orange-500 to-orange-600',
      bgColor: 'bg-orange-50',
      textColor: 'text-orange-600',
      hoverColor: 'hover:bg-orange-100'
    },
    {
      id: 'documents' as const,
      label: 'Mes Documents',
      description: 'Dossiers & Contrats',
      icon: FolderOpen,
      color: 'from-violet-500 to-violet-600',
      bgColor: 'bg-violet-50',
      textColor: 'text-violet-600',
      hoverColor: 'hover:bg-violet-100'
    },
    {
      id: 'assignments' as const,
      label: 'Affectations',
      description: 'Missions & Projets',
      icon: Briefcase,
      color: 'from-cyan-500 to-cyan-600',
      bgColor: 'bg-cyan-50',
      textColor: 'text-cyan-600',
      hoverColor: 'hover:bg-cyan-100'
    },
    {
      id: 'hr-docs' as const,
      label: 'Docs Administratifs',
      description: 'Formulaires RH',
      icon: FileText,
      color: 'from-pink-500 to-pink-600',
      bgColor: 'bg-pink-50',
      textColor: 'text-pink-600',
      hoverColor: 'hover:bg-pink-100'
    }
  ];

  const currentTab = tabs.find(tab => tab.id === selectedTab);

  return (
    <div className="space-y-6 pb-8">
      {/* Header Section avec dégradé moderne */}
      <div className="relative overflow-hidden">
        {/* Background avec motif */}
        <div className="absolute inset-0 bg-gradient-to-br from-blue-600 via-blue-700 to-blue-900 opacity-95"></div>
        <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAgMCA2MCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZyBmaWxsPSJub25lIiBmaWxsLXJ1bGU9ImV2ZW5vZGQiPjxnIGZpbGw9IiNmZmYiIGZpbGwtb3BhY2l0eT0iMC4wNSI+PHBhdGggZD0iTTM2IDE2YzAtMS4xLS45LTItMi0yaC04Yy0xLjEgMC0yIC45LTIgMnYyOGMwIDEuMS45IDIgMiAyaDhjMS4xIDAgMi0uOSAyLTJWMTZ6Ii8+PC9nPjwvZz48L3N2Zz4=')] opacity-30"></div>

        {/* Contenu du header */}
        <div className="relative px-8 py-10">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-5">
              <div className="relative">
                <div className="absolute inset-0 bg-white opacity-20 blur-xl rounded-full"></div>
                <div className="relative p-4 bg-white/10 backdrop-blur-sm rounded-2xl border border-white/20">
                  <User className="text-white" size={32} />
                </div>
              </div>
              <div>
                <div className="flex items-center gap-3 mb-2">
                  <h1 className="text-3xl font-bold text-white">Mon Espace RH</h1>
                  <Sparkles className="text-yellow-300" size={24} />
                </div>
                <p className="text-blue-100 text-lg">
                  Bienvenue {profile?.full_name || 'Employé'}
                </p>
                <p className="text-blue-200/80 text-sm mt-1">
                  Gérez vos informations personnelles et vos demandes
                </p>
              </div>
            </div>

            {/* Quick stats */}
            <div className="hidden lg:flex items-center gap-4">
              <div className="px-6 py-4 bg-white/10 backdrop-blur-sm rounded-xl border border-white/20">
                <p className="text-blue-100 text-sm mb-1">Mes demandes</p>
                <p className="text-white text-2xl font-bold">{totalRequests}</p>
              </div>
              <div className="px-6 py-4 bg-white/10 backdrop-blur-sm rounded-xl border border-white/20">
                <p className="text-blue-100 text-sm mb-1">En attente</p>
                <p className="text-white text-2xl font-bold">{pendingRequests}</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Navigation par cartes modernes */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 px-1">
        {tabs.map((tab) => {
          const isSelected = selectedTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setSelectedTab(tab.id)}
              className={`group relative overflow-hidden rounded-2xl border-2 transition-all duration-300 ${
                isSelected
                  ? 'border-blue-500 shadow-xl shadow-blue-500/20 scale-[1.02]'
                  : 'border-gray-200 hover:border-gray-300 hover:shadow-lg'
              }`}
            >
              {/* Background gradient pour la carte sélectionnée */}
              {isSelected && (
                <div className={`absolute inset-0 bg-gradient-to-br ${tab.color} opacity-5`}></div>
              )}

              {/* Contenu de la carte */}
              <div className="relative p-6">
                <div className="flex items-start gap-4">
                  <div className={`p-3 rounded-xl transition-all duration-300 ${
                    isSelected
                      ? `${tab.bgColor} ${tab.textColor} ring-2 ring-offset-2 ring-blue-400`
                      : `${tab.bgColor} ${tab.textColor} ${tab.hoverColor}`
                  }`}>
                    <tab.icon size={24} />
                  </div>
                  <div className="flex-1 text-left">
                    <h3 className={`font-bold text-lg mb-1 transition-colors ${
                      isSelected ? 'text-blue-600' : 'text-gray-900 group-hover:text-gray-700'
                    }`}>
                      {tab.label}
                    </h3>
                    <p className="text-sm text-gray-600">{tab.description}</p>
                  </div>

                  {/* Indicateur de sélection */}
                  {isSelected && (
                    <div className="flex-shrink-0">
                      <div className="w-3 h-3 rounded-full bg-blue-500 animate-pulse"></div>
                    </div>
                  )}
                </div>
              </div>

              {/* Barre de sélection en bas */}
              {isSelected && (
                <div className={`absolute bottom-0 left-0 right-0 h-1 bg-gradient-to-r ${tab.color}`}></div>
              )}
            </button>
          );
        })}
      </div>

      {/* Section de contenu avec animation */}
      <div className="relative">
        {/* Décoration de titre de section */}
        <div className="mb-6">
          <div className="flex items-center gap-3 px-6">
            <div className={`p-2 rounded-lg ${currentTab?.bgColor}`}>
              {currentTab && <currentTab.icon className={currentTab.textColor} size={20} />}
            </div>
            <div>
              <h2 className="text-xl font-bold text-gray-900">{currentTab?.label}</h2>
              <p className="text-sm text-gray-600">{currentTab?.description}</p>
            </div>
          </div>
          <div className="mt-4 h-px bg-gradient-to-r from-transparent via-gray-300 to-transparent"></div>
        </div>

        {/* Contenu avec effet de transition */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6 min-h-[500px] transition-all duration-300">
          <div className="animate-fadeIn">
            {selectedTab === 'leave' && <LeaveRequestsManager isEmployeeView={true} />}
            {selectedTab === 'expenses' && <ExpenseReportsManager />}
            {selectedTab === 'payroll' && <EmployeePayrollSlips />}
            {selectedTab === 'documents' && <EmployeeDocumentsManager isEmployeeView={true} />}
            {selectedTab === 'assignments' && <AssignmentsManager isEmployeeView={true} />}
            {selectedTab === 'hr-docs' && <HRDocumentsManager isEmployeeView={true} />}
          </div>
        </div>
      </div>
    </div>
  );
}
