import { useState, useEffect } from 'react';
import { Plus, UserPlus, Briefcase, X, MapPin, Banknote, Calendar, FileText, CheckCircle, Clock, Users, Link as LinkIcon, Copy, ExternalLink, Eye, Edit, Trash2, Search, Filter, TrendingUp, AlertCircle } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';

interface JobPosting {
  id: string;
  job_title: string;
  department: string;
  location: string;
  contract_type: string;
  salary_range: string;
  description: string;
  requirements: string;
  responsibilities: string;
  status: string;
  posted_date: string;
  public_link?: string;
  company_id: string;
  created_at: string;
}

interface JobApplication {
  id: string;
  job_posting_id: string;
  first_name?: string;
  last_name?: string;
  applicant_name?: string;
  email: string;
  applicant_email?: string;
  phone: string;
  applicant_phone?: string;
  resume_url?: string;
  cover_letter?: string;
  status: string;
  created_at: string;
  job_postings?: {
    job_title: string;
  };
}

export default function RecruitmentManager() {
  const [jobPostings, setJobPostings] = useState<JobPosting[]>([]);
  const [applications, setApplications] = useState<JobApplication[]>([]);
  const [departments, setDepartments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [showLinkModal, setShowLinkModal] = useState(false);
  const [selectedJob, setSelectedJob] = useState<JobPosting | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [isEditing, setIsEditing] = useState(false);
  const { user } = useAuth();

  const [formData, setFormData] = useState({
    job_title: '',
    department: '',
    location: 'Conakry',
    contract_type: 'CDI',
    salary_range: '',
    description: '',
    requirements: '',
    responsibilities: ''
  });

  const requirementsTemplates = [
    'Diplôme universitaire en [domaine]',
    'Minimum [X] ans d\'expérience dans un poste similaire',
    'Excellente maîtrise de [compétence technique]',
    'Capacité à travailler en équipe',
    'Excellentes compétences en communication',
    'Maîtrise du français (écrit et oral)',
    'Connaissance de [logiciel/outil]',
    'Autonomie et sens de l\'organisation',
    'Esprit d\'analyse et de synthèse',
    'Disponibilité immédiate'
  ];

  const responsibilitiesTemplates = [
    'Gérer et coordonner [activité]',
    'Assurer le suivi de [processus]',
    'Développer et maintenir [système/outil]',
    'Collaborer avec l\'équipe pour [objectif]',
    'Analyser et optimiser [processus]',
    'Rédiger des rapports et documentation',
    'Participer aux réunions d\'équipe',
    'Former et accompagner les nouveaux collaborateurs',
    'Assurer la qualité des livrables',
    'Respecter les délais et objectifs fixés'
  ];

  useEffect(() => {
    fetchData();
  }, [user]);

  const fetchData = async () => {
    if (!user) return;

    try {
      const { data: profileData } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user.id)
        .maybeSingle();

      if (profileData?.company_id) {
        const { data: jobsData } = await supabase
          .from('job_postings')
          .select('*')
          .eq('company_id', profileData.company_id)
          .order('created_at', { ascending: false });

        const { data: appsData } = await supabase
          .from('job_applications')
          .select(`
            *,
            job_postings (job_title)
          `)
          .order('created_at', { ascending: false });

        const { data: depsData } = await supabase
          .from('departments')
          .select('id, name')
          .eq('company_id', profileData.company_id)
          .eq('active', true)
          .order('name');

        setJobPostings(jobsData || []);
        setApplications(appsData || []);
        setDepartments(depsData || []);
      }
    } catch (error: any) {
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      const { data: profileData } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user?.id)
        .maybeSingle();

      if (!profileData?.company_id) return;

      const jobData = {
        job_title: formData.job_title,
        department: formData.department,
        location: formData.location,
        contract_type: formData.contract_type,
        salary_range: formData.salary_range,
        description: formData.description,
        requirements: formData.requirements,
        responsibilities: formData.responsibilities,
        company_id: profileData.company_id,
        status: 'published',
        posted_date: new Date().toISOString().split('T')[0]
      };

      if (isEditing && selectedJob) {
        const { error } = await supabase
          .from('job_postings')
          .update(jobData)
          .eq('id', selectedJob.id);

        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('job_postings')
          .insert([jobData]);

        if (error) throw error;
      }

      fetchData();
      setShowForm(false);
      resetForm();
    } catch (error: any) {
      alert('Erreur: ' + error.message);
    }
  };

  const resetForm = () => {
    setFormData({
      job_title: '',
      department: '',
      location: 'Conakry',
      contract_type: 'CDI',
      salary_range: '',
      description: '',
      requirements: '',
      responsibilities: ''
    });
    setIsEditing(false);
    setSelectedJob(null);
  };

  const handleEdit = (job: JobPosting) => {
    setSelectedJob(job);
    setFormData({
      job_title: job.job_title || '',
      department: job.department || '',
      location: job.location || 'Conakry',
      contract_type: job.contract_type || 'CDI',
      salary_range: job.salary_range || '',
      description: job.description || '',
      requirements: job.requirements || '',
      responsibilities: job.responsibilities || ''
    });
    setIsEditing(true);
    setShowForm(true);
  };

  const addRequirementTemplate = (template: string) => {
    const currentReqs = formData.requirements;
    const separator = currentReqs && !currentReqs.endsWith('\n') ? '\n' : '';
    setFormData({
      ...formData,
      requirements: currentReqs + separator + '• ' + template + '\n'
    });
  };

  const addResponsibilityTemplate = (template: string) => {
    const currentResps = formData.responsibilities;
    const separator = currentResps && !currentResps.endsWith('\n') ? '\n' : '';
    setFormData({
      ...formData,
      responsibilities: currentResps + separator + '• ' + template + '\n'
    });
  };

  const handleDelete = async (jobId: string) => {
    if (!confirm('Voulez-vous supprimer cette offre d\'emploi ?')) return;

    try {
      const { error } = await supabase
        .from('job_postings')
        .delete()
        .eq('id', jobId);

      if (error) throw error;
      fetchData();
    } catch (error: any) {
      alert('Erreur: ' + error.message);
    }
  };

  const generatePublicLink = async (job: JobPosting) => {
    try {
      const publicLink = `${window.location.origin}/candidature/${job.id}`;

      const { error } = await supabase
        .from('job_postings')
        .update({ public_link: publicLink })
        .eq('id', job.id);

      if (error) throw error;

      setSelectedJob({ ...job, public_link: publicLink });
      setShowLinkModal(true);
      fetchData();
    } catch (error: any) {
      alert('Erreur: ' + error.message);
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    alert('Lien copié dans le presse-papier !');
  };

  const getApplicationsByJob = (jobId: string) => {
    return applications.filter(app => app.job_posting_id === jobId);
  };

  const getStatusBadge = (status: string) => {
    const statusConfig: Record<string, { label: string; className: string; icon: any }> = {
      published: { label: 'Publié', className: 'bg-green-100 text-green-800 border-green-200', icon: CheckCircle },
      draft: { label: 'Brouillon', className: 'bg-yellow-100 text-yellow-800 border-yellow-200', icon: Clock },
      closed: { label: 'Fermé', className: 'bg-gray-100 text-gray-800 border-gray-200', icon: AlertCircle }
    };

    const config = statusConfig[status] || statusConfig.draft;
    const StatusIcon = config.icon;

    return (
      <span className={`inline-flex items-center gap-1.5 px-3 py-1 text-xs font-bold rounded-full border ${config.className}`}>
        <StatusIcon size={12} />
        {config.label}
      </span>
    );
  };

  const getApplicationStatusBadge = (status: string) => {
    const statusConfig: Record<string, { label: string; className: string }> = {
      new: { label: 'Nouveau', className: 'bg-blue-100 text-blue-800' },
      screening: { label: 'Présélection', className: 'bg-yellow-100 text-yellow-800' },
      interview: { label: 'Entretien', className: 'bg-orange-100 text-orange-800' },
      offered: { label: 'Offre envoyée', className: 'bg-green-100 text-green-800' },
      hired: { label: 'Embauché', className: 'bg-emerald-100 text-emerald-800' },
      rejected: { label: 'Rejeté', className: 'bg-red-100 text-red-800' },
      pending: { label: 'En attente', className: 'bg-gray-100 text-gray-800' }
    };

    const config = statusConfig[status] || statusConfig.pending;

    return (
      <span className={`px-2 py-1 text-xs font-semibold rounded-full ${config.className}`}>
        {config.label}
      </span>
    );
  };

  const filteredJobs = jobPostings.filter(job => {
    const matchesSearch =
      (job.job_title || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (job.department || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (job.location || '').toLowerCase().includes(searchTerm.toLowerCase());

    const matchesStatus = statusFilter === 'all' || job.status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  const getStats = () => {
    const published = jobPostings.filter(j => j.status === 'published').length;
    const totalApplications = applications.length;
    const newApplications = applications.filter(a => a.status === 'new' || a.status === 'pending').length;

    return { total: jobPostings.length, published, totalApplications, newApplications };
  };

  const stats = getStats();

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="relative">
          <div className="w-16 h-16 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin"></div>
          <Briefcase className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 text-blue-600" size={24} />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header avec gradient et statistiques */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-blue-600 via-blue-700 to-blue-800 p-8 shadow-xl">
        <div className="absolute top-0 right-0 w-64 h-64 bg-white opacity-5 rounded-full -mr-32 -mt-32"></div>
        <div className="absolute bottom-0 left-0 w-48 h-48 bg-white opacity-5 rounded-full -ml-24 -mb-24"></div>

        <div className="relative z-10">
          <div className="flex items-start justify-between">
            <div>
              <h3 className="text-3xl font-bold text-white mb-2">
                Recrutement
              </h3>
              <p className="text-blue-100 text-lg">
                Gérez vos offres d'emploi et recevez des candidatures
              </p>
            </div>
            <button
              onClick={() => {
                resetForm();
                setShowForm(true);
              }}
              className="flex items-center gap-2 px-6 py-3 bg-white text-blue-600 rounded-xl hover:bg-blue-50 transition-all shadow-lg hover:shadow-xl transform hover:-translate-y-0.5 font-semibold"
            >
              <Plus size={20} />
              <span>Nouvelle offre</span>
            </button>
          </div>

          {/* Statistiques */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-8">
            <div className="bg-white bg-opacity-20 backdrop-blur-sm rounded-xl p-4 border border-white border-opacity-30">
              <div className="flex items-center gap-3">
                <div className="p-3 bg-white bg-opacity-20 rounded-lg">
                  <Briefcase className="text-white" size={24} />
                </div>
                <div>
                  <p className="text-blue-100 text-sm">Total offres</p>
                  <p className="text-white text-2xl font-bold">{stats.total}</p>
                </div>
              </div>
            </div>

            <div className="bg-white bg-opacity-20 backdrop-blur-sm rounded-xl p-4 border border-white border-opacity-30">
              <div className="flex items-center gap-3">
                <div className="p-3 bg-white bg-opacity-20 rounded-lg">
                  <CheckCircle className="text-white" size={24} />
                </div>
                <div>
                  <p className="text-blue-100 text-sm">Publiées</p>
                  <p className="text-white text-2xl font-bold">{stats.published}</p>
                </div>
              </div>
            </div>

            <div className="bg-white bg-opacity-20 backdrop-blur-sm rounded-xl p-4 border border-white border-opacity-30">
              <div className="flex items-center gap-3">
                <div className="p-3 bg-white bg-opacity-20 rounded-lg">
                  <Users className="text-white" size={24} />
                </div>
                <div>
                  <p className="text-blue-100 text-sm">Candidatures</p>
                  <p className="text-white text-2xl font-bold">{stats.totalApplications}</p>
                </div>
              </div>
            </div>

            <div className="bg-white bg-opacity-20 backdrop-blur-sm rounded-xl p-4 border border-white border-opacity-30">
              <div className="flex items-center gap-3">
                <div className="p-3 bg-white bg-opacity-20 rounded-lg">
                  <TrendingUp className="text-white" size={24} />
                </div>
                <div>
                  <p className="text-blue-100 text-sm">Nouvelles</p>
                  <p className="text-white text-2xl font-bold">{stats.newApplications}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Filtres */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
        <div className="flex items-center gap-2 mb-4">
          <Filter size={20} className="text-gray-600" />
          <h4 className="font-semibold text-gray-900">Filtres</h4>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
            <input
              type="text"
              placeholder="Rechercher une offre..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
          >
            <option value="all">Tous les statuts</option>
            <option value="published">Publiées</option>
            <option value="draft">Brouillons</option>
            <option value="closed">Fermées</option>
          </select>
        </div>
      </div>

      {/* Grille de cartes */}
      {filteredJobs.length > 0 ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {filteredJobs.map((job) => {
            const jobApplications = getApplicationsByJob(job.id);

            return (
              <div
                key={job.id}
                className="group bg-white rounded-xl shadow-sm hover:shadow-xl transition-all duration-300 overflow-hidden border border-gray-200"
              >
                {/* En-tête */}
                <div className="bg-gradient-to-r from-blue-500 to-blue-600 p-5 relative overflow-hidden">
                  <div className="absolute top-0 right-0 w-32 h-32 bg-white opacity-10 rounded-full -mr-16 -mt-16"></div>
                  <div className="relative z-10">
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex items-center gap-3">
                        <div className="p-2 bg-white bg-opacity-20 rounded-lg">
                          <Briefcase className="text-white" size={20} />
                        </div>
                        <h4 className="text-white font-bold text-lg line-clamp-1">
                          {job.job_title}
                        </h4>
                      </div>
                      {getStatusBadge(job.status)}
                    </div>

                    <div className="flex flex-wrap items-center gap-3 text-sm text-white">
                      {job.department && (
                        <span className="flex items-center gap-1 bg-white bg-opacity-20 px-2 py-1 rounded">
                          <FileText size={14} />
                          {job.department}
                        </span>
                      )}
                      {job.location && (
                        <span className="flex items-center gap-1 bg-white bg-opacity-20 px-2 py-1 rounded">
                          <MapPin size={14} />
                          {job.location}
                        </span>
                      )}
                      <span className="bg-white text-blue-600 px-3 py-1 rounded-full font-medium text-xs">
                        {job.contract_type}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Contenu */}
                <div className="p-5">
                  {job.salary_range && (
                    <div className="flex items-center gap-2 text-sm text-gray-600 mb-3 p-2 bg-green-50 rounded-lg">
                      <Banknote size={16} className="text-green-600" />
                      <span className="font-medium text-green-700">{job.salary_range}</span>
                    </div>
                  )}

                  <p className="text-sm text-gray-600 line-clamp-3 mb-4">
                    {job.description}
                  </p>

                  {job.posted_date && (
                    <div className="flex items-center gap-2 text-xs text-gray-500 mb-4">
                      <Calendar size={14} />
                      <span>Publié le {new Date(job.posted_date).toLocaleDateString('fr-FR')}</span>
                    </div>
                  )}

                  {/* Candidatures */}
                  {jobApplications.length > 0 && (
                    <div className="border-t border-gray-200 pt-4 mb-4">
                      <div className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-3">
                        <Users size={16} className="text-blue-600" />
                        <span>{jobApplications.length} candidature{jobApplications.length > 1 ? 's' : ''}</span>
                      </div>
                      <div className="space-y-2">
                        {jobApplications.slice(0, 2).map((app) => (
                          <div key={app.id} className="flex items-center justify-between p-2 bg-gray-50 rounded-lg">
                            <div>
                              <p className="font-medium text-gray-900 text-sm">
                                {app.first_name || app.applicant_name} {app.last_name}
                              </p>
                              <p className="text-xs text-gray-500">{app.email || app.applicant_email}</p>
                            </div>
                            {getApplicationStatusBadge(app.status)}
                          </div>
                        ))}
                      </div>
                      {jobApplications.length > 2 && (
                        <button className="w-full mt-2 py-2 text-sm text-blue-600 hover:bg-blue-50 rounded-lg font-medium transition-colors">
                          Voir toutes les candidatures ({jobApplications.length})
                        </button>
                      )}
                    </div>
                  )}

                  {/* Actions */}
                  <div className="flex flex-wrap gap-2">
                    {job.public_link ? (
                      <button
                        onClick={() => {
                          setSelectedJob(job);
                          setShowLinkModal(true);
                        }}
                        className="flex-1 flex items-center justify-center gap-2 px-3 py-2.5 text-sm font-medium text-green-600 bg-green-50 rounded-lg hover:bg-green-100 transition-colors"
                      >
                        <LinkIcon size={16} />
                        <span>Voir le lien</span>
                      </button>
                    ) : (
                      <button
                        onClick={() => generatePublicLink(job)}
                        className="flex-1 flex items-center justify-center gap-2 px-3 py-2.5 text-sm font-medium text-blue-600 bg-blue-50 rounded-lg hover:bg-blue-100 transition-colors"
                      >
                        <LinkIcon size={16} />
                        <span>Générer un lien</span>
                      </button>
                    )}

                    <button
                      onClick={() => handleEdit(job)}
                      className="p-2.5 text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
                      title="Modifier"
                    >
                      <Edit size={16} />
                    </button>

                    <button
                      onClick={() => handleDelete(job.id)}
                      className="p-2.5 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                      title="Supprimer"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="text-center py-16 bg-gradient-to-br from-gray-50 to-gray-100 rounded-2xl border-2 border-dashed border-gray-300">
          <div className="inline-flex items-center justify-center w-20 h-20 bg-white rounded-full shadow-lg mb-4">
            <Briefcase className="text-gray-400" size={40} />
          </div>
          <h3 className="text-xl font-semibold text-gray-900 mb-2">Aucune offre d'emploi</h3>
          <p className="text-gray-600 mb-6">
            {searchTerm || statusFilter !== 'all'
              ? 'Aucune offre ne correspond à vos critères.'
              : 'Commencez par créer votre première offre d\'emploi.'}
          </p>
          {!searchTerm && statusFilter === 'all' && (
            <button
              onClick={() => {
                resetForm();
                setShowForm(true);
              }}
              className="inline-flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition-all shadow-lg hover:shadow-xl transform hover:-translate-y-0.5 font-semibold"
            >
              <Plus size={20} />
              <span>Nouvelle offre</span>
            </button>
          )}
        </div>
      )}

      {/* Modal formulaire */}
      {showForm && (
        <div className="fixed inset-0 bg-black bg-opacity-60 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl max-w-3xl w-full max-h-[90vh] overflow-y-auto shadow-2xl animate-in slide-in-from-bottom duration-300">
            <div className="sticky top-0 z-10 bg-gradient-to-r from-blue-600 to-blue-700 p-6 rounded-t-2xl">
              <div className="flex items-center justify-between">
                <h3 className="text-2xl font-bold text-white">
                  {isEditing ? 'Modifier l\'offre' : 'Nouvelle offre d\'emploi'}
                </h3>
                <button
                  onClick={() => {
                    setShowForm(false);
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
                  Titre du poste *
                </label>
                <input
                  type="text"
                  required
                  value={formData.job_title}
                  onChange={(e) => setFormData({ ...formData, job_title: e.target.value })}
                  className="w-full px-4 py-3 border-2 border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all"
                  placeholder="Ex: Développeur Full Stack"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Département
                  </label>
                  <select
                    value={formData.department}
                    onChange={(e) => setFormData({ ...formData, department: e.target.value })}
                    className="w-full px-4 py-3 border-2 border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all"
                  >
                    <option value="">Sélectionner un département</option>
                    {departments.map((dept) => (
                      <option key={dept.id} value={dept.name}>
                        {dept.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Localisation
                  </label>
                  <select
                    value={formData.location}
                    onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                    className="w-full px-4 py-3 border-2 border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all"
                  >
                    <option value="Conakry">Conakry</option>
                    <option value="Labé">Labé</option>
                    <option value="Kankan">Kankan</option>
                    <option value="N'Zérékoré">N'Zérékoré</option>
                    <option value="Kindia">Kindia</option>
                    <option value="Mamou">Mamou</option>
                    <option value="Boké">Boké</option>
                    <option value="Faranah">Faranah</option>
                    <option value="Télétravail">Télétravail</option>
                    <option value="Hybride">Hybride</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Type de contrat *
                  </label>
                  <select
                    required
                    value={formData.contract_type}
                    onChange={(e) => setFormData({ ...formData, contract_type: e.target.value })}
                    className="w-full px-4 py-3 border-2 border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all"
                  >
                    <option value="CDI">CDI</option>
                    <option value="CDD">CDD</option>
                    <option value="Stage">Stage</option>
                    <option value="Freelance">Freelance</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Fourchette salariale
                  </label>
                  <input
                    type="text"
                    value={formData.salary_range}
                    onChange={(e) => setFormData({ ...formData, salary_range: e.target.value })}
                    className="w-full px-4 py-3 border-2 border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all"
                    placeholder="Ex: 5 000 000 - 8 000 000 GNF"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Description du poste *
                </label>
                <textarea
                  required
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  rows={4}
                  className="w-full px-4 py-3 border-2 border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all resize-none"
                  placeholder="Décrivez le poste et les missions principales..."
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Exigences et qualifications
                </label>
                <div className="mb-2">
                  <select
                    onChange={(e) => {
                      if (e.target.value) {
                        addRequirementTemplate(e.target.value);
                        e.target.value = '';
                      }
                    }}
                    className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all"
                  >
                    <option value="">+ Ajouter une exigence prédéfinie</option>
                    {requirementsTemplates.map((template, index) => (
                      <option key={index} value={template}>
                        {template}
                      </option>
                    ))}
                  </select>
                </div>
                <textarea
                  value={formData.requirements}
                  onChange={(e) => setFormData({ ...formData, requirements: e.target.value })}
                  rows={5}
                  className="w-full px-4 py-3 border-2 border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all resize-none"
                  placeholder="• Diplôme universitaire...&#10;• Minimum X ans d'expérience...&#10;• Maîtrise de..."
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Responsabilités
                </label>
                <div className="mb-2">
                  <select
                    onChange={(e) => {
                      if (e.target.value) {
                        addResponsibilityTemplate(e.target.value);
                        e.target.value = '';
                      }
                    }}
                    className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all"
                  >
                    <option value="">+ Ajouter une responsabilité prédéfinie</option>
                    {responsibilitiesTemplates.map((template, index) => (
                      <option key={index} value={template}>
                        {template}
                      </option>
                    ))}
                  </select>
                </div>
                <textarea
                  value={formData.responsibilities}
                  onChange={(e) => setFormData({ ...formData, responsibilities: e.target.value })}
                  rows={5}
                  className="w-full px-4 py-3 border-2 border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all resize-none"
                  placeholder="• Gérer et coordonner...&#10;• Assurer le suivi de...&#10;• Développer et maintenir..."
                />
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-gray-200">
                <button
                  type="button"
                  onClick={() => {
                    setShowForm(false);
                    resetForm();
                  }}
                  className="px-6 py-3 text-gray-700 bg-gray-100 rounded-xl hover:bg-gray-200 font-semibold transition-all"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="px-6 py-3 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-xl hover:from-blue-700 hover:to-blue-800 flex items-center gap-2 font-semibold shadow-lg hover:shadow-xl transition-all"
                >
                  {isEditing ? 'Mettre à jour' : 'Publier l\'offre'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal lien public */}
      {showLinkModal && selectedJob && selectedJob.public_link && (
        <div className="fixed inset-0 bg-black bg-opacity-60 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl max-w-2xl w-full shadow-2xl animate-in slide-in-from-bottom duration-300">
            <div className="bg-gradient-to-r from-blue-600 to-blue-700 p-6 rounded-t-2xl">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-white bg-opacity-20 rounded-lg">
                    <LinkIcon className="text-white" size={24} />
                  </div>
                  <h3 className="text-2xl font-bold text-white">Lien de candidature</h3>
                </div>
                <button
                  onClick={() => setShowLinkModal(false)}
                  className="text-white hover:bg-white hover:bg-opacity-20 p-2 rounded-lg transition-colors"
                >
                  <X size={24} />
                </button>
              </div>
            </div>

            <div className="p-6 space-y-6">
              <div className="bg-gradient-to-br from-blue-50 to-blue-100 p-6 rounded-xl border-2 border-blue-200">
                <p className="text-sm font-semibold text-blue-900 mb-3">
                  Partagez ce lien pour permettre aux candidats de postuler :
                </p>
                <div className="flex items-center gap-2 bg-white p-4 rounded-lg border border-blue-200">
                  <input
                    type="text"
                    value={selectedJob.public_link}
                    readOnly
                    className="flex-1 bg-transparent text-sm text-gray-700 outline-none"
                  />
                  <button
                    onClick={() => copyToClipboard(selectedJob.public_link!)}
                    className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                    title="Copier"
                  >
                    <Copy size={20} />
                  </button>
                </div>
              </div>

              <div className="flex gap-3">
                <button
                  onClick={() => window.open(selectedJob.public_link, '_blank')}
                  className="flex-1 flex items-center justify-center gap-2 px-6 py-3 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-xl hover:from-blue-700 hover:to-blue-800 font-semibold shadow-lg hover:shadow-xl transition-all"
                >
                  <ExternalLink size={20} />
                  <span>Ouvrir le formulaire</span>
                </button>

                <button
                  onClick={() => setShowLinkModal(false)}
                  className="px-6 py-3 text-gray-700 bg-gray-100 rounded-xl hover:bg-gray-200 font-semibold transition-all"
                >
                  Fermer
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
