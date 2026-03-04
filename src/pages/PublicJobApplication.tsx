import { useState, useEffect } from 'react';
import { Briefcase, MapPin, Banknote, Calendar, FileText, Upload, CheckCircle, AlertCircle, ArrowLeft, Building } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useNavigate } from '../hooks/useNavigate';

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
  company_id: string;
  companies?: {
    name: string;
    logo_url?: string;
  };
}

export default function PublicJobApplication() {
  const navigate = useNavigate();
  const jobId = window.location.pathname.split('/').pop();
  const [job, setJob] = useState<JobPosting | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');

  const [formData, setFormData] = useState({
    first_name: '',
    last_name: '',
    email: '',
    phone: '',
    cover_letter: '',
    resume_url: ''
  });

  useEffect(() => {
    fetchJob();
  }, [jobId]);

  const fetchJob = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('job_postings')
        .select(`
          *,
          companies (name, logo_url)
        `)
        .eq('id', jobId)
        .eq('status', 'published')
        .maybeSingle();

      if (error) throw error;

      if (!data) {
        setError('Cette offre d\'emploi n\'existe pas ou n\'est plus disponible.');
        return;
      }

      setJob(data);
    } catch (err: any) {
      setError('Erreur lors du chargement de l\'offre d\'emploi.');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');

    try {
      if (!job) return;

      const { error: submitError } = await supabase
        .from('job_applications')
        .insert([{
          job_posting_id: job.id,
          company_id: job.company_id,
          first_name: formData.first_name,
          last_name: formData.last_name,
          applicant_name: `${formData.first_name} ${formData.last_name}`,
          email: formData.email,
          applicant_email: formData.email,
          phone: formData.phone,
          applicant_phone: formData.phone,
          cover_letter: formData.cover_letter,
          resume_url: formData.resume_url,
          status: 'new'
        }]);

      if (submitError) throw submitError;

      setSuccess(true);
      setFormData({
        first_name: '',
        last_name: '',
        email: '',
        phone: '',
        cover_letter: '',
        resume_url: ''
      });
    } catch (err: any) {
      setError(err.message || 'Erreur lors de la soumission de votre candidature.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-blue-50 flex items-center justify-center">
        <div className="relative">
          <div className="w-16 h-16 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin"></div>
          <Briefcase className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 text-blue-600" size={24} />
        </div>
      </div>
    );
  }

  if (error && !job) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-blue-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-xl p-8 max-w-md w-full text-center">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-red-100 rounded-full mb-4">
            <AlertCircle className="text-red-600" size={32} />
          </div>
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Offre non disponible</h2>
          <p className="text-gray-600 mb-6">{error}</p>
          <button
            onClick={() => navigate('/')}
            className="inline-flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition-all font-semibold"
          >
            <ArrowLeft size={20} />
            <span>Retour à l'accueil</span>
          </button>
        </div>
      </div>
    );
  }

  if (success) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-blue-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-xl p-8 max-w-md w-full text-center">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-green-100 rounded-full mb-4">
            <CheckCircle className="text-green-600" size={32} />
          </div>
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Candidature envoyée !</h2>
          <p className="text-gray-600 mb-6">
            Votre candidature a été envoyée avec succès. Nous vous contacterons prochainement.
          </p>
          <button
            onClick={() => navigate('/')}
            className="inline-flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition-all font-semibold"
          >
            <ArrowLeft size={20} />
            <span>Retour à l'accueil</span>
          </button>
        </div>
      </div>
    );
  }

  if (!job) return null;

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-blue-50 py-12 px-4">
      <div className="max-w-4xl mx-auto">
        {/* En-tête avec logo entreprise */}
        <div className="bg-white rounded-2xl shadow-xl overflow-hidden mb-8">
          <div className="bg-gradient-to-r from-blue-600 to-blue-700 p-8 relative overflow-hidden">
            <div className="absolute top-0 right-0 w-64 h-64 bg-white opacity-5 rounded-full -mr-32 -mt-32"></div>
            <div className="absolute bottom-0 left-0 w-48 h-48 bg-white opacity-5 rounded-full -ml-24 -mb-24"></div>

            <div className="relative z-10">
              {job.companies?.logo_url && (
                <div className="mb-6">
                  <img
                    src={job.companies.logo_url}
                    alt={job.companies.name}
                    className="h-16 w-auto"
                  />
                </div>
              )}

              <div className="flex items-start gap-4">
                <div className="p-3 bg-white bg-opacity-20 rounded-xl">
                  <Briefcase className="text-white" size={32} />
                </div>
                <div className="flex-1">
                  <h1 className="text-3xl font-bold text-white mb-2">
                    {job.job_title}
                  </h1>
                  {job.companies?.name && (
                    <div className="flex items-center gap-2 text-white text-lg mb-3">
                      <Building size={20} />
                      <span>{job.companies.name}</span>
                    </div>
                  )}
                  <div className="flex flex-wrap items-center gap-3 text-sm">
                    {job.department && (
                      <span className="flex items-center gap-1 bg-white bg-opacity-20 text-white px-3 py-1.5 rounded-lg">
                        <FileText size={16} />
                        {job.department}
                      </span>
                    )}
                    {job.location && (
                      <span className="flex items-center gap-1 bg-white bg-opacity-20 text-white px-3 py-1.5 rounded-lg">
                        <MapPin size={16} />
                        {job.location}
                      </span>
                    )}
                    <span className="bg-white text-blue-600 px-3 py-1.5 rounded-full font-bold">
                      {job.contract_type}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Détails de l'offre */}
          <div className="p-8">
            {job.salary_range && (
              <div className="flex items-center gap-3 p-4 bg-green-50 border border-green-200 rounded-xl mb-6">
                <Banknote className="text-green-600" size={24} />
                <div>
                  <p className="text-sm text-green-700 font-medium">Rémunération</p>
                  <p className="text-green-900 font-bold">{job.salary_range}</p>
                </div>
              </div>
            )}

            {job.posted_date && (
              <div className="flex items-center gap-2 text-sm text-gray-500 mb-6">
                <Calendar size={16} />
                <span>Publié le {new Date(job.posted_date).toLocaleDateString('fr-FR', {
                  day: 'numeric',
                  month: 'long',
                  year: 'numeric'
                })}</span>
              </div>
            )}

            <div className="space-y-6">
              <div>
                <h2 className="text-xl font-bold text-gray-900 mb-3 flex items-center gap-2">
                  <FileText className="text-blue-600" size={20} />
                  Description du poste
                </h2>
                <p className="text-gray-700 whitespace-pre-line">{job.description}</p>
              </div>

              {job.requirements && (
                <div>
                  <h2 className="text-xl font-bold text-gray-900 mb-3 flex items-center gap-2">
                    <CheckCircle className="text-blue-600" size={20} />
                    Exigences et qualifications
                  </h2>
                  <p className="text-gray-700 whitespace-pre-line">{job.requirements}</p>
                </div>
              )}

              {job.responsibilities && (
                <div>
                  <h2 className="text-xl font-bold text-gray-900 mb-3 flex items-center gap-2">
                    <Briefcase className="text-blue-600" size={20} />
                    Responsabilités
                  </h2>
                  <p className="text-gray-700 whitespace-pre-line">{job.responsibilities}</p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Formulaire de candidature */}
        <div className="bg-white rounded-2xl shadow-xl p-8">
          <h2 className="text-2xl font-bold text-gray-900 mb-6">Postuler à cette offre</h2>

          {error && (
            <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-xl flex items-start gap-3">
              <AlertCircle className="text-red-600 flex-shrink-0 mt-0.5" size={20} />
              <p className="text-red-800 text-sm">{error}</p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Prénom *
                </label>
                <input
                  type="text"
                  required
                  value={formData.first_name}
                  onChange={(e) => setFormData({ ...formData, first_name: e.target.value })}
                  className="w-full px-4 py-3 border-2 border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all"
                  placeholder="Votre prénom"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Nom *
                </label>
                <input
                  type="text"
                  required
                  value={formData.last_name}
                  onChange={(e) => setFormData({ ...formData, last_name: e.target.value })}
                  className="w-full px-4 py-3 border-2 border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all"
                  placeholder="Votre nom"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Email *
              </label>
              <input
                type="email"
                required
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                className="w-full px-4 py-3 border-2 border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all"
                placeholder="votre.email@exemple.com"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Téléphone *
              </label>
              <input
                type="tel"
                required
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                className="w-full px-4 py-3 border-2 border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all"
                placeholder="+224 XXX XX XX XX"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Lien vers votre CV (Google Drive, Dropbox, etc.)
              </label>
              <div className="relative">
                <Upload className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
                <input
                  type="url"
                  value={formData.resume_url}
                  onChange={(e) => setFormData({ ...formData, resume_url: e.target.value })}
                  className="w-full pl-10 pr-4 py-3 border-2 border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all"
                  placeholder="https://..."
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Lettre de motivation
              </label>
              <textarea
                value={formData.cover_letter}
                onChange={(e) => setFormData({ ...formData, cover_letter: e.target.value })}
                rows={6}
                className="w-full px-4 py-3 border-2 border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all resize-none"
                placeholder="Parlez-nous de vous et de votre motivation..."
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-4 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-xl hover:from-blue-700 hover:to-blue-800 font-bold text-lg shadow-lg hover:shadow-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {submitting ? 'Envoi en cours...' : 'Envoyer ma candidature'}
            </button>
          </form>
        </div>

        {/* Bouton retour */}
        <div className="mt-8 text-center">
          <button
            onClick={() => navigate('/')}
            className="inline-flex items-center gap-2 text-gray-600 hover:text-blue-600 transition-colors font-medium"
          >
            <ArrowLeft size={20} />
            <span>Retour à l'accueil</span>
          </button>
        </div>
      </div>
    </div>
  );
}
