import { useState, useEffect } from 'react';
import { FileText, Upload, Download, Trash2, Search, Plus, X, Archive, Eye, Edit, AlertCircle, Calendar, FileCheck, FolderOpen, Clock, Filter } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';

interface HRDocument {
  id: string;
  document_category: string;
  title: string;
  description: string | null;
  document_url: string;
  file_size: number | null;
  file_type: string | null;
  version: string;
  effective_date: string;
  expiry_date: string | null;
  is_active: boolean;
  uploaded_by: string | null;
  created_at: string;
  updated_at: string;
}

interface HRDocumentsManagerProps {
  isEmployeeView?: boolean;
}

export default function HRDocumentsManager({ isEmployeeView = false }: HRDocumentsManagerProps) {
  const [documents, setDocuments] = useState<HRDocument[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [showActiveOnly, setShowActiveOnly] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [selectedDocument, setSelectedDocument] = useState<HRDocument | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [uploading, setUploading] = useState(false);
  const { user } = useAuth();

  const [formData, setFormData] = useState({
    document_category: 'regulation',
    title: '',
    description: '',
    version: '1.0',
    effective_date: new Date().toISOString().split('T')[0],
    expiry_date: '',
    file: null as File | null
  });

  const documentCategories = [
    { value: 'regulation', label: 'Règlement intérieur', icon: '📋', color: 'from-blue-500 to-blue-600', bgLight: 'bg-blue-50', textColor: 'text-blue-700' },
    { value: 'procedure', label: 'Procédure', icon: '📝', color: 'from-green-500 to-green-600', bgLight: 'bg-green-50', textColor: 'text-green-700' },
    { value: 'template', label: 'Modèle de document', icon: '📄', color: 'from-amber-500 to-amber-600', bgLight: 'bg-amber-50', textColor: 'text-amber-700' },
    { value: 'policy', label: 'Politique RH', icon: '📜', color: 'from-violet-500 to-violet-600', bgLight: 'bg-violet-50', textColor: 'text-violet-700' },
    { value: 'legal', label: 'Document légal', icon: '⚖️', color: 'from-red-500 to-red-600', bgLight: 'bg-red-50', textColor: 'text-red-700' },
    { value: 'other', label: 'Autre', icon: '📁', color: 'from-gray-500 to-gray-600', bgLight: 'bg-gray-50', textColor: 'text-gray-700' }
  ];

  useEffect(() => {
    if (user) {
      fetchDocuments();
    }
  }, [user]);

  const fetchDocuments = async () => {
    try {
      setLoading(true);
      const { data: profile } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user?.id)
        .single();

      if (!profile?.company_id) return;

      const { data, error } = await supabase
        .from('hr_administrative_documents')
        .select('*')
        .eq('company_id', profile.company_id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setDocuments(data || []);
    } catch (error) {
    } finally {
      setLoading(false);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setFormData({ ...formData, file: e.target.files[0] });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      setUploading(true);

      const { data: profile } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user?.id)
        .single();

      if (!profile?.company_id) throw new Error('Company not found');

      let documentUrl = selectedDocument?.document_url || '';

      if (formData.file) {
        const fileExt = formData.file.name.split('.').pop();
        const fileName = `${profile.company_id}/hr-docs/${Date.now()}.${fileExt}`;

        const { error: uploadError } = await supabase.storage
          .from('company-assets')
          .upload(fileName, formData.file);

        if (uploadError) throw uploadError;

        const { data: { publicUrl } } = supabase.storage
          .from('company-assets')
          .getPublicUrl(fileName);

        documentUrl = publicUrl;
      }

      const documentData = {
        company_id: profile.company_id,
        document_category: formData.document_category,
        title: formData.title,
        description: formData.description || null,
        document_url: documentUrl,
        file_size: formData.file?.size || selectedDocument?.file_size || null,
        file_type: formData.file?.type || selectedDocument?.file_type || null,
        version: formData.version,
        effective_date: formData.effective_date,
        expiry_date: formData.expiry_date || null,
        uploaded_by: user?.id
      };

      if (isEditing && selectedDocument) {
        const { error } = await supabase
          .from('hr_administrative_documents')
          .update(documentData)
          .eq('id', selectedDocument.id);

        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('hr_administrative_documents')
          .insert(documentData);

        if (error) throw error;
      }

      setShowModal(false);
      resetForm();
      fetchDocuments();
    } catch (error) {
      alert('Erreur lors de l\'enregistrement du document');
    } finally {
      setUploading(false);
    }
  };

  const handleEdit = (doc: HRDocument) => {
    setSelectedDocument(doc);
    setFormData({
      document_category: doc.document_category,
      title: doc.title,
      description: doc.description || '',
      version: doc.version,
      effective_date: doc.effective_date,
      expiry_date: doc.expiry_date || '',
      file: null
    });
    setIsEditing(true);
    setShowModal(true);
  };

  const handleArchive = async (documentId: string, isActive: boolean) => {
    try {
      const { error } = await supabase
        .from('hr_administrative_documents')
        .update({ is_active: !isActive })
        .eq('id', documentId);

      if (error) throw error;
      fetchDocuments();
    } catch (error) {
    }
  };

  const handleDelete = async (documentId: string) => {
    if (!confirm('Voulez-vous supprimer définitivement ce document ?')) return;

    try {
      const { error } = await supabase
        .from('hr_administrative_documents')
        .delete()
        .eq('id', documentId);

      if (error) throw error;
      fetchDocuments();
    } catch (error) {
    }
  };

  const resetForm = () => {
    setFormData({
      document_category: 'regulation',
      title: '',
      description: '',
      version: '1.0',
      effective_date: new Date().toISOString().split('T')[0],
      expiry_date: '',
      file: null
    });
    setIsEditing(false);
    setSelectedDocument(null);
  };

  const filteredDocuments = documents.filter(doc => {
    const matchesSearch =
      doc.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      doc.description?.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesCategory = categoryFilter === 'all' || doc.document_category === categoryFilter;
    const matchesActive = !showActiveOnly || doc.is_active;

    return matchesSearch && matchesCategory && matchesActive;
  });

  const getCategoryInfo = (category: string) => {
    return documentCategories.find(c => c.value === category) || {
      label: category,
      icon: '📁',
      color: 'from-gray-500 to-gray-600',
      bgLight: 'bg-gray-50',
      textColor: 'text-gray-700'
    };
  };

  const isExpiringSoon = (expiryDate: string | null) => {
    if (!expiryDate) return false;
    const today = new Date();
    const expiry = new Date(expiryDate);
    const daysUntilExpiry = Math.floor((expiry.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
    return daysUntilExpiry <= 30 && daysUntilExpiry >= 0;
  };

  const isExpired = (expiryDate: string | null) => {
    if (!expiryDate) return false;
    return new Date(expiryDate) < new Date();
  };

  const formatFileSize = (bytes: number | null) => {
    if (!bytes) return '-';
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  };

  const getStats = () => {
    const activeDocuments = documents.filter(d => d.is_active).length;
    const expiringSoon = documents.filter(d => isExpiringSoon(d.expiry_date)).length;
    const expired = documents.filter(d => isExpired(d.expiry_date)).length;
    return { total: documents.length, active: activeDocuments, expiringSoon, expired };
  };

  const stats = getStats();

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="relative">
          <div className="w-16 h-16 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin"></div>
          <FileText className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 text-blue-600" size={24} />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header avec gradient */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-blue-600 via-blue-700 to-blue-800 p-8 shadow-xl">
        <div className="absolute top-0 right-0 w-64 h-64 bg-white opacity-5 rounded-full -mr-32 -mt-32"></div>
        <div className="absolute bottom-0 left-0 w-48 h-48 bg-white opacity-5 rounded-full -ml-24 -mb-24"></div>

        <div className="relative z-10">
          <div className="flex items-start justify-between">
            <div>
              <h3 className="text-3xl font-bold text-white mb-2">
                Documents Administratifs RH
              </h3>
              <p className="text-blue-100 text-lg">
                {isEmployeeView ? 'Consulter les documents administratifs' : 'Règlements, procédures, modèles et politiques'}
              </p>
            </div>
            {!isEmployeeView && (
              <button
                onClick={() => {
                  resetForm();
                  setShowModal(true);
                }}
                className="flex items-center gap-2 px-6 py-3 bg-white text-blue-600 rounded-xl hover:bg-blue-50 transition-all shadow-lg hover:shadow-xl transform hover:-translate-y-0.5 font-semibold"
              >
                <Plus size={20} />
                <span>Ajouter un document</span>
              </button>
            )}
          </div>

          {/* Statistiques */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-8">
            <div className="bg-white bg-opacity-20 backdrop-blur-sm rounded-xl p-4 border border-white border-opacity-30">
              <div className="flex items-center gap-3">
                <div className="p-3 bg-white bg-opacity-20 rounded-lg">
                  <FileText className="text-white" size={24} />
                </div>
                <div>
                  <p className="text-blue-100 text-sm">Total</p>
                  <p className="text-white text-2xl font-bold">{stats.total}</p>
                </div>
              </div>
            </div>

            <div className="bg-white bg-opacity-20 backdrop-blur-sm rounded-xl p-4 border border-white border-opacity-30">
              <div className="flex items-center gap-3">
                <div className="p-3 bg-white bg-opacity-20 rounded-lg">
                  <FileCheck className="text-white" size={24} />
                </div>
                <div>
                  <p className="text-blue-100 text-sm">Actifs</p>
                  <p className="text-white text-2xl font-bold">{stats.active}</p>
                </div>
              </div>
            </div>

            <div className="bg-white bg-opacity-20 backdrop-blur-sm rounded-xl p-4 border border-white border-opacity-30">
              <div className="flex items-center gap-3">
                <div className="p-3 bg-white bg-opacity-20 rounded-lg">
                  <Clock className="text-white" size={24} />
                </div>
                <div>
                  <p className="text-blue-100 text-sm">À expirer</p>
                  <p className="text-white text-2xl font-bold">{stats.expiringSoon}</p>
                </div>
              </div>
            </div>

            <div className="bg-white bg-opacity-20 backdrop-blur-sm rounded-xl p-4 border border-white border-opacity-30">
              <div className="flex items-center gap-3">
                <div className="p-3 bg-white bg-opacity-20 rounded-lg">
                  <AlertCircle className="text-white" size={24} />
                </div>
                <div>
                  <p className="text-blue-100 text-sm">Expirés</p>
                  <p className="text-white text-2xl font-bold">{stats.expired}</p>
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
              placeholder="Rechercher un document..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
            />
          </div>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
          >
            <option value="all">Toutes les catégories</option>
            {documentCategories.map(cat => (
              <option key={cat.value} value={cat.value}>{cat.icon} {cat.label}</option>
            ))}
          </select>

          <label className="flex items-center gap-3 px-4 py-3 border border-gray-300 rounded-xl cursor-pointer hover:bg-gray-50 transition-all">
            <input
              type="checkbox"
              checked={showActiveOnly}
              onChange={(e) => setShowActiveOnly(e.target.checked)}
              className="rounded border-gray-300 text-blue-600 focus:ring-blue-500 w-5 h-5"
            />
            <span className="text-gray-700 font-medium">Documents actifs uniquement</span>
          </label>
        </div>
      </div>

      {/* Grille de documents moderne */}
      {filteredDocuments.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredDocuments.map((doc) => {
            const categoryInfo = getCategoryInfo(doc.document_category);
            const expiringSoon = isExpiringSoon(doc.expiry_date);
            const expired = isExpired(doc.expiry_date);

            return (
              <div
                key={doc.id}
                className={`group bg-white rounded-xl shadow-sm hover:shadow-xl transition-all duration-300 overflow-hidden border ${
                  !doc.is_active ? 'opacity-60' : ''
                } ${expired ? 'border-red-300 bg-red-50' : expiringSoon ? 'border-yellow-300 bg-yellow-50' : 'border-gray-200'}`}
              >
                {/* En-tête coloré avec gradient */}
                <div className={`bg-gradient-to-r ${categoryInfo.color} p-4 relative overflow-hidden`}>
                  <div className="absolute top-0 right-0 w-32 h-32 bg-white opacity-10 rounded-full -mr-16 -mt-16"></div>
                  <div className="relative z-10 flex items-start justify-between">
                    <div className="flex items-center gap-3">
                      <span className="text-3xl">{categoryInfo.icon}</span>
                      <div>
                        <h4 className="font-bold text-white text-lg line-clamp-1">{doc.title}</h4>
                        <p className="text-white text-opacity-90 text-sm">{categoryInfo.label}</p>
                      </div>
                    </div>
                    {!doc.is_active && (
                      <span className="px-3 py-1 text-xs font-bold rounded-full bg-white bg-opacity-30 text-white backdrop-blur-sm">
                        Archivé
                      </span>
                    )}
                  </div>
                </div>

                {/* Contenu */}
                <div className="p-5">
                  {doc.description && (
                    <p className="text-gray-600 text-sm mb-4 line-clamp-2">{doc.description}</p>
                  )}

                  <div className="space-y-3 mb-4">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-gray-500 flex items-center gap-2">
                        <span className="w-2 h-2 bg-blue-500 rounded-full"></span>
                        Version
                      </span>
                      <span className="font-semibold text-gray-900 px-2 py-1 bg-gray-100 rounded">{doc.version}</span>
                    </div>

                    <div className="flex items-center justify-between text-sm">
                      <span className="text-gray-500 flex items-center gap-2">
                        <Calendar size={14} />
                        Date d'effet
                      </span>
                      <span className="font-medium text-gray-900">
                        {new Date(doc.effective_date).toLocaleDateString('fr-FR')}
                      </span>
                    </div>

                    {doc.expiry_date && (
                      <div className={`flex items-center justify-between text-sm p-2 rounded-lg ${
                        expired ? 'bg-red-100' : expiringSoon ? 'bg-yellow-100' : 'bg-gray-50'
                      }`}>
                        <span className={`flex items-center gap-2 ${
                          expired ? 'text-red-700' : expiringSoon ? 'text-yellow-700' : 'text-gray-600'
                        }`}>
                          <AlertCircle size={14} />
                          Expiration
                        </span>
                        <span className={`font-bold ${
                          expired ? 'text-red-700' : expiringSoon ? 'text-yellow-700' : 'text-gray-700'
                        }`}>
                          {new Date(doc.expiry_date).toLocaleDateString('fr-FR')}
                        </span>
                      </div>
                    )}

                    <div className="flex items-center justify-between text-sm">
                      <span className="text-gray-500 flex items-center gap-2">
                        <FileText size={14} />
                        Taille
                      </span>
                      <span className="font-medium text-gray-900">{formatFileSize(doc.file_size)}</span>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-2 pt-4 border-t border-gray-200">
                    <button
                      onClick={() => {
                        setSelectedDocument(doc);
                        setShowDetailsModal(true);
                      }}
                      className="flex-1 flex items-center justify-center gap-2 px-3 py-2.5 text-sm font-medium text-blue-600 bg-blue-50 rounded-lg hover:bg-blue-100 transition-colors"
                    >
                      <Eye size={16} />
                      <span>Détails</span>
                    </button>

                    <a
                      href={doc.document_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex-1 flex items-center justify-center gap-2 px-3 py-2.5 text-sm font-medium text-green-600 bg-green-50 rounded-lg hover:bg-green-100 transition-colors"
                    >
                      <Download size={16} />
                      <span>Télécharger</span>
                    </a>

                    {!isEmployeeView && (
                      <div className="flex gap-1">
                        <button
                          onClick={() => handleEdit(doc)}
                          className="p-2.5 text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
                          title="Modifier"
                        >
                          <Edit size={16} />
                        </button>

                        <button
                          onClick={() => handleArchive(doc.id, doc.is_active)}
                          className="p-2.5 text-yellow-600 hover:bg-yellow-50 rounded-lg transition-colors"
                          title={doc.is_active ? 'Archiver' : 'Activer'}
                        >
                          <Archive size={16} />
                        </button>

                        <button
                          onClick={() => handleDelete(doc.id)}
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
            <FolderOpen className="text-gray-400" size={40} />
          </div>
          <h3 className="text-xl font-semibold text-gray-900 mb-2">Aucun document trouvé</h3>
          <p className="text-gray-600 mb-6">
            {searchTerm || categoryFilter !== 'all'
              ? 'Aucun document ne correspond à vos critères de recherche.'
              : 'Commencez par ajouter votre premier document administratif RH.'}
          </p>
          {!isEmployeeView && !searchTerm && categoryFilter === 'all' && (
            <button
              onClick={() => {
                resetForm();
                setShowModal(true);
              }}
              className="inline-flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition-all shadow-lg hover:shadow-xl transform hover:-translate-y-0.5 font-semibold"
            >
              <Plus size={20} />
              <span>Ajouter un document</span>
            </button>
          )}
        </div>
      )}

      {/* Modal d'ajout/édition moderne */}
      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-60 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl animate-in slide-in-from-bottom duration-300">
            <div className="sticky top-0 z-10 bg-gradient-to-r from-blue-600 to-blue-700 p-6 rounded-t-2xl">
              <div className="flex items-center justify-between">
                <h3 className="text-2xl font-bold text-white">
                  {isEditing ? 'Modifier le document' : 'Ajouter un document'}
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
                  Catégorie *
                </label>
                <select
                  required
                  value={formData.document_category}
                  onChange={(e) => setFormData({ ...formData, document_category: e.target.value })}
                  className="w-full px-4 py-3 border-2 border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all"
                >
                  {documentCategories.map(cat => (
                    <option key={cat.value} value={cat.value}>
                      {cat.icon} {cat.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Titre *
                </label>
                <input
                  type="text"
                  required
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  placeholder="Ex: Règlement intérieur 2024"
                  className="w-full px-4 py-3 border-2 border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Description
                </label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  rows={3}
                  className="w-full px-4 py-3 border-2 border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all resize-none"
                  placeholder="Description du document"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Version
                  </label>
                  <input
                    type="text"
                    value={formData.version}
                    onChange={(e) => setFormData({ ...formData, version: e.target.value })}
                    className="w-full px-4 py-3 border-2 border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all"
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Date d'effet *
                  </label>
                  <input
                    type="date"
                    required
                    value={formData.effective_date}
                    onChange={(e) => setFormData({ ...formData, effective_date: e.target.value })}
                    className="w-full px-4 py-3 border-2 border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Date d'expiration
                </label>
                <input
                  type="date"
                  value={formData.expiry_date}
                  onChange={(e) => setFormData({ ...formData, expiry_date: e.target.value })}
                  className="w-full px-4 py-3 border-2 border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Fichier {!isEditing && '*'}
                </label>
                <div className="relative">
                  <input
                    type="file"
                    required={!isEditing}
                    onChange={handleFileSelect}
                    className="w-full px-4 py-3 border-2 border-dashed border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
                  />
                </div>
                {formData.file && (
                  <div className="mt-3 p-3 bg-blue-50 border border-blue-200 rounded-lg">
                    <p className="text-sm text-blue-700 font-medium">
                      Fichier sélectionné: {formData.file.name} ({formatFileSize(formData.file.size)})
                    </p>
                  </div>
                )}
                {isEditing && !formData.file && (
                  <p className="mt-2 text-sm text-gray-500">
                    Laissez vide pour conserver le fichier actuel
                  </p>
                )}
              </div>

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
                  disabled={uploading}
                  className="px-6 py-3 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-xl hover:from-blue-700 hover:to-blue-800 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 font-semibold shadow-lg hover:shadow-xl transition-all"
                >
                  {uploading ? (
                    <>
                      <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                      <span>Enregistrement...</span>
                    </>
                  ) : (
                    <>
                      <Upload size={20} />
                      <span>{isEditing ? 'Mettre à jour' : 'Ajouter'}</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal de détails moderne */}
      {showDetailsModal && selectedDocument && (
        <div className="fixed inset-0 bg-black bg-opacity-60 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl max-w-2xl w-full shadow-2xl animate-in slide-in-from-bottom duration-300">
            <div className="bg-gradient-to-r from-blue-600 to-blue-700 p-6 rounded-t-2xl">
              <div className="flex items-center justify-between">
                <h3 className="text-2xl font-bold text-white">Détails du document</h3>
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
                <label className="text-sm font-semibold text-gray-500 block mb-1">Catégorie</label>
                <div className="flex items-center gap-2">
                  <span className="text-2xl">{getCategoryInfo(selectedDocument.document_category).icon}</span>
                  <p className="text-gray-900 font-medium text-lg">
                    {getCategoryInfo(selectedDocument.document_category).label}
                  </p>
                </div>
              </div>

              <div>
                <label className="text-sm font-semibold text-gray-500 block mb-1">Titre</label>
                <p className="text-gray-900 text-lg font-semibold">{selectedDocument.title}</p>
              </div>

              {selectedDocument.description && (
                <div>
                  <label className="text-sm font-semibold text-gray-500 block mb-1">Description</label>
                  <p className="text-gray-700 bg-gray-50 p-3 rounded-lg">{selectedDocument.description}</p>
                </div>
              )}

              <div className="grid grid-cols-2 gap-4">
                <div className="bg-blue-50 p-4 rounded-xl">
                  <label className="text-sm font-semibold text-blue-700 block mb-1">Version</label>
                  <p className="text-blue-900 font-bold text-xl">{selectedDocument.version}</p>
                </div>

                <div className="bg-green-50 p-4 rounded-xl">
                  <label className="text-sm font-semibold text-green-700 block mb-1">Taille</label>
                  <p className="text-green-900 font-bold text-xl">{formatFileSize(selectedDocument.file_size)}</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="bg-gray-50 p-4 rounded-xl">
                  <label className="text-sm font-semibold text-gray-500 block mb-1">Date d'effet</label>
                  <p className="text-gray-900 font-medium">
                    {new Date(selectedDocument.effective_date).toLocaleDateString('fr-FR', {
                      day: 'numeric',
                      month: 'long',
                      year: 'numeric'
                    })}
                  </p>
                </div>

                <div className="bg-gray-50 p-4 rounded-xl">
                  <label className="text-sm font-semibold text-gray-500 block mb-1">Date d'expiration</label>
                  <p className="text-gray-900 font-medium">
                    {selectedDocument.expiry_date
                      ? new Date(selectedDocument.expiry_date).toLocaleDateString('fr-FR', {
                          day: 'numeric',
                          month: 'long',
                          year: 'numeric'
                        })
                      : 'Aucune'
                    }
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-4">
                <div className="flex-1 bg-gray-50 p-4 rounded-xl">
                  <label className="text-sm font-semibold text-gray-500 block mb-1">Statut</label>
                  <span className={`inline-flex items-center gap-2 px-3 py-1 rounded-lg font-medium ${
                    selectedDocument.is_active
                      ? 'bg-green-100 text-green-700'
                      : 'bg-gray-200 text-gray-700'
                  }`}>
                    <span className={`w-2 h-2 rounded-full ${
                      selectedDocument.is_active ? 'bg-green-500' : 'bg-gray-500'
                    }`}></span>
                    {selectedDocument.is_active ? 'Actif' : 'Archivé'}
                  </span>
                </div>

                <div className="flex-1 bg-gray-50 p-4 rounded-xl">
                  <label className="text-sm font-semibold text-gray-500 block mb-1">Créé le</label>
                  <p className="text-gray-900 font-medium">
                    {new Date(selectedDocument.created_at).toLocaleDateString('fr-FR', {
                      day: 'numeric',
                      month: 'long',
                      year: 'numeric'
                    })}
                  </p>
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-3 p-6 border-t border-gray-200 bg-gray-50 rounded-b-2xl">
              <button
                onClick={() => setShowDetailsModal(false)}
                className="px-6 py-3 text-gray-700 bg-white border-2 border-gray-300 rounded-xl hover:bg-gray-50 font-semibold transition-all"
              >
                Fermer
              </button>
              <a
                href={selectedDocument.document_url}
                target="_blank"
                rel="noopener noreferrer"
                className="px-6 py-3 bg-gradient-to-r from-green-600 to-green-700 text-white rounded-xl hover:from-green-700 hover:to-green-800 flex items-center gap-2 font-semibold shadow-lg hover:shadow-xl transition-all"
              >
                <Download size={20} />
                <span>Télécharger</span>
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
