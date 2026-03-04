import { useState, useEffect } from 'react';
import { FileText, Upload, Download, Trash2, Search, Plus, X, AlertCircle, Filter, Archive, Eye, Folder, FolderPlus, Edit2, ChevronRight } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';

interface EmployeeDocument {
  id: string;
  employee_id: string;
  employee_name?: string;
  document_type: string;
  document_name: string;
  document_url: string;
  document_category: string;
  document_subtype: string | null;
  expiry_date: string | null;
  version: string;
  is_active: boolean;
  notes: string | null;
  folder_id: string | null;
  uploaded_at: string;
  updated_at: string;
  uploaded_by: string;
}

interface Employee {
  id: string;
  first_name: string;
  last_name: string;
  employee_number: string;
  position: string;
}

interface EmployeeFolder {
  id: string;
  employee_id: string;
  folder_name: string;
  folder_description: string | null;
  folder_color: string;
  folder_icon: string;
  display_order: number;
  is_default: boolean;
  parent_folder_id: string | null;
  document_count?: number;
  employee_name?: string;
  employee_position?: string;
}

const positionLabels: { [key: string]: string } = {
  'dg': 'Directeur Général (DG)',
  'rh': 'Responsable RH',
  'manager': 'Manager',
  'chef_equipe': 'Chef d\'équipe',
  'comptable': 'Comptable',
  'commercial': 'Commercial',
  'technicien': 'Technicien',
  'assistant': 'Assistant',
  'stagiaire': 'Stagiaire',
  'developpeur_full_stack': 'Développeur Full Stack',
  'developpeur_frontend': 'Développeur Front-end',
  'developpeur_backend': 'Développeur Back-end',
  'developpeur_mobile': 'Développeur Mobile',
  'ingenieur_logiciel': 'Ingénieur Logiciel',
  'developpeur_wordpress': 'Développeur WordPress',
  'developpeur_api': 'Développeur API',
  'administrateur_systemes': 'Administrateur Systèmes',
  'administrateur_reseau': 'Administrateur Réseau',
  'ingenieur_devops': 'Ingénieur DevOps',
  'ingenieur_cloud': 'Ingénieur Cloud',
  'architecte_infrastructure': 'Architecte Infrastructure',
  'charge_communication': 'Chargé de Communication',
  'responsable_communication': 'Responsable Communication',
  'directeur_communication': 'Directeur de la Communication',
  'community_manager': 'Community Manager',
  'social_media_manager': 'Social Media Manager',
  'charge_relations_publiques': 'Chargé de Relations Publiques',
  'attache_presse': 'Attaché de Presse',
  'responsable_relations_presse': 'Responsable Relations Presse',
  'content_manager': 'Content Manager',
  'redacteur_web': 'Rédacteur Web',
  'copywriter': 'Copywriter',
  'autre': 'Autre'
};

const formatPosition = (position: string | undefined): string => {
  if (!position) return '';
  return positionLabels[position] || position
    .split('_')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
};

export default function EmployeeDocumentsManager() {
  const [documents, setDocuments] = useState<EmployeeDocument[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [mainFolders, setMainFolders] = useState<EmployeeFolder[]>([]);
  const [subFolders, setSubFolders] = useState<EmployeeFolder[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedMainFolder, setSelectedMainFolder] = useState<EmployeeFolder | null>(null);
  const [selectedSubFolder, setSelectedSubFolder] = useState<EmployeeFolder | null>(null);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [uploading, setUploading] = useState(false);
  const { user } = useAuth();

  const [formData, setFormData] = useState({
    employee_id: '',
    document_type: '',
    document_category: 'contract',
    document_subtype: '',
    expiry_date: '',
    version: '1.0',
    notes: '',
    folder_id: '',
    file: null as File | null
  });

  const documentCategories = [
    { value: 'contract', label: 'Contrat de travail', icon: '📄' },
    { value: 'cv', label: 'CV', icon: '📋' },
    { value: 'identity', label: 'Pièce d\'identité', icon: '🪪' },
    { value: 'diploma', label: 'Diplôme', icon: '🎓' },
    { value: 'certificate', label: 'Certificat', icon: '📜' },
    { value: 'medical', label: 'Document médical', icon: '🏥' },
    { value: 'other', label: 'Autre', icon: '📁' }
  ];

  const contractSubtypes = [
    { value: 'contract_initial', label: 'Contrat initial' },
    { value: 'contract_amendment', label: 'Avenant au contrat' }
  ];

  useEffect(() => {
    if (user) {
      fetchEmployees();
      fetchMainFolders();
    }
  }, [user]);

  useEffect(() => {
    if (selectedMainFolder) {
      fetchSubFolders(selectedMainFolder.id);
    }
  }, [selectedMainFolder]);

  useEffect(() => {
    if (selectedSubFolder) {
      fetchDocuments(selectedSubFolder.id);
    }
  }, [selectedSubFolder]);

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
        .select('id, first_name, last_name, employee_number, position')
        .eq('company_id', profile.company_id)
        .eq('status', 'active')
        .order('first_name');

      if (error) throw error;
      setEmployees(data || []);
    } catch (error) {
          }
  };

  const fetchMainFolders = async () => {
    try {
      setLoading(true);
      const { data: profile } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user?.id)
        .single();

      if (!profile?.company_id) return;

      const { data, error } = await supabase
        .from('employee_folders')
        .select(`
          *,
          employees!inner(first_name, last_name, position)
        `)
        .eq('company_id', profile.company_id)
        .is('parent_folder_id', null)
        .order('folder_name');

      if (error) throw error;

      const foldersWithNames = (data || []).map(folder => ({
        ...folder,
        employee_name: `${folder.employees.first_name} ${folder.employees.last_name}`,
        employee_position: folder.employees.position
      }));

      setMainFolders(foldersWithNames);
    } catch (error) {
          } finally {
      setLoading(false);
    }
  };

  const fetchSubFolders = async (parentFolderId: string) => {
    try {
      const { data, error } = await supabase
        .from('employee_folders')
        .select('*')
        .eq('parent_folder_id', parentFolderId)
        .order('display_order');

      if (error) throw error;

      const foldersWithCount = await Promise.all(
        (data || []).map(async (folder) => {
          const { count } = await supabase
            .from('employee_documents')
            .select('*', { count: 'exact', head: true })
            .eq('folder_id', folder.id);

          return {
            ...folder,
            document_count: count || 0
          };
        })
      );

      setSubFolders(foldersWithCount);
    } catch (error) {
          }
  };

  const fetchDocuments = async (folderId: string) => {
    try {
      const { data, error } = await supabase
        .from('employee_documents')
        .select(`
          *,
          employees(first_name, last_name)
        `)
        .eq('folder_id', folderId)
        .order('uploaded_at', { ascending: false });

      if (error) throw error;

      const docsWithNames = (data || []).map(doc => ({
        ...doc,
        employee_name: doc.employees ? `${doc.employees.first_name} ${doc.employees.last_name}` : 'N/A'
      }));

      setDocuments(docsWithNames);
    } catch (error) {
          }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 10 * 1024 * 1024) {
        alert('Le fichier ne doit pas dépasser 10 MB');
        return;
      }
      setFormData({ ...formData, file, document_type: file.name });
    }
  };

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.file || !selectedSubFolder) return;

    try {
      setUploading(true);

      const { data: profile } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user?.id)
        .single();

      if (!profile?.company_id) throw new Error('Company not found');

      const fileExt = formData.file.name.split('.').pop();
      const fileName = `${Date.now()}_${Math.random().toString(36).substring(7)}.${fileExt}`;
      const filePath = `${profile.company_id}/${selectedMainFolder?.employee_id}/${fileName}`;

      const { error: uploadError } = await supabase.storage
        .from('company-assets')
        .upload(filePath, formData.file);

      if (uploadError) throw uploadError;

      const { data: { publicUrl } } = supabase.storage
        .from('company-assets')
        .getPublicUrl(filePath);

      const { error: insertError } = await supabase
        .from('employee_documents')
        .insert({
          employee_id: selectedMainFolder?.employee_id,
          document_type: formData.document_type,
          document_name: formData.file.name,
          document_url: publicUrl,
          document_category: formData.document_category,
          document_subtype: formData.document_subtype || null,
          expiry_date: formData.expiry_date || null,
          version: formData.version,
          notes: formData.notes || null,
          folder_id: selectedSubFolder.id,
          uploaded_by: user?.id
        });

      if (insertError) throw insertError;

      await fetchDocuments(selectedSubFolder.id);
      if (selectedMainFolder) {
        await fetchSubFolders(selectedMainFolder.id);
      }
      setShowUploadModal(false);
      setFormData({
        employee_id: '',
        document_type: '',
        document_category: 'contract',
        document_subtype: '',
        expiry_date: '',
        version: '1.0',
        notes: '',
        folder_id: '',
        file: null
      });
    } catch (error) {
            alert('Erreur lors de l\'upload du document');
    } finally {
      setUploading(false);
    }
  };

  const handleDeleteDocument = async (documentId: string) => {
    if (!confirm('Êtes-vous sûr de vouloir supprimer ce document ?')) return;

    try {
      const { error } = await supabase
        .from('employee_documents')
        .delete()
        .eq('id', documentId);

      if (error) throw error;

      if (selectedSubFolder) {
        await fetchDocuments(selectedSubFolder.id);
      }
      if (selectedMainFolder) {
        await fetchSubFolders(selectedMainFolder.id);
      }
    } catch (error) {
            alert('Erreur lors de la suppression du document');
    }
  };

  const handleDownload = async (url: string, filename: string) => {
    try {
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      link.target = '_blank';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (error) {
          }
  };

  const goBackToMainFolders = () => {
    setSelectedMainFolder(null);
    setSelectedSubFolder(null);
    setSubFolders([]);
    setDocuments([]);
  };

  const goBackToSubFolders = () => {
    setSelectedSubFolder(null);
    setDocuments([]);
  };

  const filteredDocuments = documents.filter(doc =>
    doc.document_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    doc.document_type.toLowerCase().includes(searchTerm.toLowerCase())
  );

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

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-2xl font-bold text-gray-900">Dossiers du Personnel & Contrats</h2>
            <p className="text-sm text-gray-600 mt-1">
              Gérez tous les documents de vos employés de manière organisée
            </p>
          </div>
        </div>

        {/* Breadcrumb */}
        {(selectedMainFolder || selectedSubFolder) && (
          <div className="mb-4 flex items-center gap-2 text-sm text-gray-600">
            <button
              onClick={goBackToMainFolders}
              className="hover:text-blue-600 transition-colors"
            >
              Tous les employés
            </button>
            {selectedMainFolder && (
              <>
                <ChevronRight size={16} />
                <button
                  onClick={goBackToSubFolders}
                  className="hover:text-blue-600 transition-colors"
                >
                  {selectedMainFolder.employee_name}
                </button>
              </>
            )}
            {selectedSubFolder && (
              <>
                <ChevronRight size={16} />
                <span className="text-gray-900 font-medium">{selectedSubFolder.folder_name}</span>
              </>
            )}
          </div>
        )}

        {/* Vue principale: Dossiers des employés */}
        {!selectedMainFolder && (
          <div>
            <div className="mb-4">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
                <input
                  type="text"
                  placeholder="Rechercher un employé..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
            </div>

            {mainFolders.length === 0 ? (
              <div className="text-center py-12">
                <Folder className="mx-auto h-12 w-12 text-gray-400" />
                <h3 className="mt-2 text-sm font-medium text-gray-900">Aucun dossier</h3>
                <p className="mt-1 text-sm text-gray-500">
                  Les dossiers sont créés automatiquement lors de l'ajout d'un employé.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                {mainFolders
                  .filter(folder =>
                    folder.employee_name?.toLowerCase().includes(searchTerm.toLowerCase())
                  )
                  .map((folder) => (
                    <button
                      key={folder.id}
                      onClick={() => setSelectedMainFolder(folder)}
                      className="p-6 border-2 rounded-lg hover:shadow-lg transition-all text-left group"
                      style={{ borderColor: folder.folder_color }}
                    >
                      <div className="flex flex-col items-center">
                        <div
                          className="text-6xl mb-3 p-4 rounded-lg group-hover:scale-110 transition-transform"
                          style={{ backgroundColor: `${folder.folder_color}20` }}
                        >
                          {folder.folder_icon}
                        </div>
                        <h3 className="font-semibold text-gray-900 text-center">
                          {folder.employee_name}
                        </h3>
                        {folder.employee_position && (
                          <p className="text-sm text-blue-600 mt-1 text-center font-semibold">
                            {formatPosition(folder.employee_position)}
                          </p>
                        )}
                        {folder.folder_description && (
                          <p className="text-xs text-gray-500 mt-1 text-center">
                            {folder.folder_description}
                          </p>
                        )}
                      </div>
                    </button>
                  ))}
              </div>
            )}
          </div>
        )}

        {/* Vue secondaire: Sous-dossiers */}
        {selectedMainFolder && !selectedSubFolder && (
          <div>
            <div className="mb-6 p-4 bg-gray-50 rounded-lg border border-gray-200">
              <h2 className="text-xl font-bold text-gray-900">{selectedMainFolder.employee_name}</h2>
              {selectedMainFolder.employee_position && (
                <p className="text-sm text-blue-600 mt-1 font-semibold">{formatPosition(selectedMainFolder.employee_position)}</p>
              )}
            </div>
            {subFolders.length === 0 ? (
              <div className="text-center py-12">
                <Folder className="mx-auto h-12 w-12 text-gray-400" />
                <h3 className="mt-2 text-sm font-medium text-gray-900">Aucun sous-dossier</h3>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {subFolders.map((folder) => (
                  <button
                    key={folder.id}
                    onClick={() => setSelectedSubFolder(folder)}
                    className="p-6 border-2 rounded-lg hover:shadow-lg transition-all text-left group"
                    style={{ borderColor: folder.folder_color }}
                  >
                    <div className="flex items-center gap-4">
                      <div
                        className="text-4xl p-3 rounded-lg group-hover:scale-110 transition-transform"
                        style={{ backgroundColor: `${folder.folder_color}20` }}
                      >
                        {folder.folder_icon}
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <h3 className="font-semibold text-gray-900">{folder.folder_name}</h3>
                          <span
                            className="px-2 py-0.5 text-xs font-medium rounded-full"
                            style={{
                              backgroundColor: `${folder.folder_color}30`,
                              color: folder.folder_color
                            }}
                          >
                            {folder.document_count || 0}
                          </span>
                        </div>
                        {folder.folder_description && (
                          <p className="text-xs text-gray-500 mt-1">{folder.folder_description}</p>
                        )}
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Vue tertiaire: Documents */}
        {selectedSubFolder && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div
                  className="text-4xl p-3 rounded-lg"
                  style={{ backgroundColor: `${selectedSubFolder.folder_color}20` }}
                >
                  {selectedSubFolder.folder_icon}
                </div>
                <div>
                  <h3 className="font-semibold text-gray-900">{selectedSubFolder.folder_name}</h3>
                  <p className="text-sm text-gray-500">{documents.length} document(s)</p>
                </div>
              </div>
              <button
                onClick={() => setShowUploadModal(true)}
                className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
              >
                <Plus size={20} />
                <span>Ajouter un document</span>
              </button>
            </div>

            <div className="mb-4">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
                <input
                  type="text"
                  placeholder="Rechercher un document..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
            </div>

            {filteredDocuments.length === 0 ? (
              <div className="text-center py-12 bg-gray-50 rounded-lg">
                <FileText className="mx-auto h-12 w-12 text-gray-400" />
                <h3 className="mt-2 text-sm font-medium text-gray-900">Aucun document</h3>
                <p className="mt-1 text-sm text-gray-500">
                  Cliquez sur "Ajouter un document" pour commencer.
                </p>
              </div>
            ) : (
              <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Catégorie
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Document
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Version
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Date d'expiration
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Statut
                      </th>
                      <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {filteredDocuments.map((doc) => {
                      const category = documentCategories.find(c => c.value === doc.document_category);
                      const subtype = doc.document_subtype ? contractSubtypes.find(s => s.value === doc.document_subtype) : null;
                      const isExpired = doc.expiry_date && new Date(doc.expiry_date) < new Date();
                      const isExpiringSoon = doc.expiry_date &&
                        new Date(doc.expiry_date) > new Date() &&
                        new Date(doc.expiry_date) < new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);

                      return (
                        <tr key={doc.id} className="hover:bg-gray-50">
                          <td className="px-6 py-4 whitespace-nowrap">
                            <div className="flex items-center gap-2">
                              <span className="text-2xl">{category?.icon}</span>
                              <div>
                                <div className="text-sm text-gray-900">{category?.label}</div>
                                {subtype && (
                                  <div className="text-xs text-blue-600 font-medium">{subtype.label}</div>
                                )}
                              </div>
                            </div>
                          </td>
                          <td className="px-6 py-4">
                            <div className="text-sm">
                              <div className="font-medium text-gray-900">{doc.document_name}</div>
                              <div className="text-gray-500">{doc.document_type}</div>
                            </div>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                            {doc.version}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm">
                            {doc.expiry_date ? (
                              <span className={
                                isExpired ? 'text-red-600 font-medium' :
                                isExpiringSoon ? 'text-orange-600 font-medium' :
                                'text-gray-500'
                              }>
                                {new Date(doc.expiry_date).toLocaleDateString('fr-FR')}
                              </span>
                            ) : (
                              <span className="text-gray-400">-</span>
                            )}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            {doc.is_active ? (
                              <span className="px-2 py-1 inline-flex text-xs leading-5 font-semibold rounded-full bg-green-100 text-green-800">
                                Actif
                              </span>
                            ) : (
                              <span className="px-2 py-1 inline-flex text-xs leading-5 font-semibold rounded-full bg-gray-100 text-gray-800">
                                Archivé
                              </span>
                            )}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                            <div className="flex items-center justify-end gap-2">
                              <button
                                onClick={() => handleDownload(doc.document_url, doc.document_name)}
                                className="text-blue-600 hover:text-blue-900"
                                title="Télécharger"
                              >
                                <Download size={18} />
                              </button>
                              <button
                                onClick={() => window.open(doc.document_url, '_blank')}
                                className="text-green-600 hover:text-green-900"
                                title="Voir"
                              >
                                <Eye size={18} />
                              </button>
                              <button
                                onClick={() => handleDeleteDocument(doc.id)}
                                className="text-red-600 hover:text-red-900"
                                title="Supprimer"
                              >
                                <Trash2 size={18} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Modal d'upload */}
      {showUploadModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-xl font-bold text-gray-900">Ajouter un document</h3>
                <button
                  onClick={() => setShowUploadModal(false)}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <X size={24} />
                </button>
              </div>

              <form onSubmit={handleUpload} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Employé
                  </label>
                  <input
                    type="text"
                    value={selectedMainFolder?.employee_name || ''}
                    disabled
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg bg-gray-50"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Dossier
                  </label>
                  <input
                    type="text"
                    value={selectedSubFolder?.folder_name || ''}
                    disabled
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg bg-gray-50"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Catégorie
                  </label>
                  <select
                    value={formData.document_category}
                    onChange={(e) => {
                      const newCategory = e.target.value;
                      setFormData({
                        ...formData,
                        document_category: newCategory,
                        document_subtype: '',
                        // Réinitialiser la date d'expiration si ce n'est pas un contrat ou une pièce d'identité
                        expiry_date: (newCategory === 'contract' || newCategory === 'identity') ? formData.expiry_date : ''
                      });
                    }}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    required
                  >
                    {documentCategories.map(cat => (
                      <option key={cat.value} value={cat.value}>
                        {cat.icon} {cat.label}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Sous-type pour les contrats */}
                {formData.document_category === 'contract' && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Type de contrat
                    </label>
                    <select
                      value={formData.document_subtype}
                      onChange={(e) => setFormData({ ...formData, document_subtype: e.target.value })}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                      required
                    >
                      <option value="">Sélectionnez le type</option>
                      {contractSubtypes.map(subtype => (
                        <option key={subtype.value} value={subtype.value}>
                          {subtype.label}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Fichier
                  </label>
                  <input
                    type="file"
                    onChange={handleFileChange}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
                    required
                  />
                  <p className="mt-1 text-sm text-gray-500">
                    PDF, DOC, DOCX, JPG, PNG (max 10 MB)
                  </p>
                </div>

                <div className={`grid ${formData.document_category === 'contract' || formData.document_category === 'identity' ? 'grid-cols-2' : 'grid-cols-1'} gap-4`}>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Version
                    </label>
                    <input
                      type="text"
                      value={formData.version}
                      onChange={(e) => setFormData({ ...formData, version: e.target.value })}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                      placeholder="1.0"
                    />
                  </div>

                  {/* Date d'expiration uniquement pour contrats et pièces d'identité */}
                  {(formData.document_category === 'contract' || formData.document_category === 'identity') && (
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Date d'expiration
                      </label>
                      <input
                        type="date"
                        value={formData.expiry_date}
                        onChange={(e) => setFormData({ ...formData, expiry_date: e.target.value })}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Notes
                  </label>
                  <textarea
                    value={formData.notes}
                    onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    rows={3}
                    placeholder="Notes optionnelles..."
                  />
                </div>

                <div className="flex justify-end gap-3 mt-6">
                  <button
                    type="button"
                    onClick={() => setShowUploadModal(false)}
                    className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50"
                  >
                    Annuler
                  </button>
                  <button
                    type="submit"
                    disabled={uploading}
                    className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                  >
                    {uploading ? (
                      <>
                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                        <span>Upload en cours...</span>
                      </>
                    ) : (
                      <>
                        <Upload size={20} />
                        <span>Uploader</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
