import { useState, useRef, useEffect } from 'react';
import { X, Upload, Download, FileText, AlertCircle, CheckCircle, Loader } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { getFieldLabel } from '../../utils/countryLabels';

interface ImportClientsModalProps {
  onClose: () => void;
  onSuccess: () => void;
}

interface ImportResult {
  success: number;
  errors: Array<{ line: number; error: string; data?: any }>;
}

export default function ImportClientsModal({ onClose, onSuccess }: ImportClientsModalProps) {
  const [file, setFile] = useState<File | null>(null);
  const [importing, setImporting] = useState(false);
  const [result, setResult] = useState<ImportResult | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { user } = useAuth();
  const [companyCountry, setCompanyCountry] = useState<string>('GN');
  const [companyCurrency, setCompanyCurrency] = useState<string>('GNF');

  useEffect(() => {
    fetchCompanyInfo();
  }, []);

  const fetchCompanyInfo = async () => {
    try {
      const { data: profile } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user?.id)
        .maybeSingle();

      if (profile?.company_id) {
        const { data: company } = await supabase
          .from('companies')
          .select('country, currency')
          .eq('id', profile.company_id)
          .maybeSingle();

        if (company) {
          setCompanyCountry(company.country || 'GN');
          setCompanyCurrency(company.currency || 'GNF');
        }
      }
    } catch (error) {
          }
  };

  const generateExampleCSV = () => {
    // En-têtes standards
    const headers = [
      'name',
      'email',
      'phone',
      'company_name',
      'type',
      'status',
      'address',
      'city',
      'postal_code',
      'country',
      'contact_person',
      'website',
      'rccm',
      'nif_code',
      'vat_number',
      'legal_entity_type',
      'effectifs',
      'notes',
      'third_party_nature',
      'account_status'
    ];

    // Exemples de données adaptés au pays
    const examples = [
      [
        'Jean Dupont',
        'jean.dupont@example.com',
        companyCountry === 'GN' ? '+224620123456' : companyCountry === 'MA' ? '+212612345678' : '+225070123456',
        'Entreprise ABC',
        'company',
        'client',
        '123 Rue Principale',
        companyCountry === 'GN' ? 'Conakry' : companyCountry === 'MA' ? 'Casablanca' : 'Abidjan',
        companyCountry === 'GN' ? '' : '12345',
        companyCountry,
        'Jean Dupont',
        'https://www.example.com',
        companyCountry === 'GN' ? 'RCCM/GN/123456' : companyCountry === 'MA' ? 'RC 123456' : 'CI-ABJ-2023-B-123456',
        companyCountry === 'GN' ? 'NIF123456789' : companyCountry === 'MA' ? 'IF123456' : 'CI123456789',
        companyCountry === 'GN' ? '' : companyCountry === 'MA' ? 'TVA123456' : 'TVA-CI-123456',
        'SARL',
        '50',
        'Client important',
        'Client',
        'active'
      ],
      [
        'Marie Martin',
        'marie.martin@example.com',
        companyCountry === 'GN' ? '+224621234567' : companyCountry === 'MA' ? '+212613456789' : '+225071234567',
        '',
        'individual',
        'prospect',
        '456 Avenue des Fleurs',
        companyCountry === 'GN' ? 'Kankan' : companyCountry === 'MA' ? 'Rabat' : 'Bouaké',
        companyCountry === 'GN' ? '' : '67890',
        companyCountry,
        '',
        '',
        '',
        '',
        '',
        '',
        '',
        'Prospect à contacter',
        'Prospect',
        'active'
      ]
    ];

    // Générer le CSV
    const csvContent = [
      headers.join(','),
      ...examples.map(row => row.map(cell => {
        // Échapper les virgules et guillemets
        if (typeof cell === 'string' && (cell.includes(',') || cell.includes('"') || cell.includes('\n'))) {
          return `"${cell.replace(/"/g, '""')}"`;
        }
        return cell;
      }).join(','))
    ].join('\n');

    // Télécharger le fichier
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `exemple_import_clients_${companyCountry}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile && selectedFile.type === 'text/csv') {
      setFile(selectedFile);
      setResult(null);
    } else {
      alert('Veuillez sélectionner un fichier CSV valide');
    }
  };

  const parseCSV = (text: string): string[][] => {
    const lines = text.split('\n');
    const result: string[][] = [];

    for (let line of lines) {
      if (!line.trim()) continue;

      const row: string[] = [];
      let current = '';
      let inQuotes = false;

      for (let i = 0; i < line.length; i++) {
        const char = line[i];

        if (char === '"') {
          if (inQuotes && line[i + 1] === '"') {
            current += '"';
            i++;
          } else {
            inQuotes = !inQuotes;
          }
        } else if (char === ',' && !inQuotes) {
          row.push(current.trim());
          current = '';
        } else {
          current += char;
        }
      }

      row.push(current.trim());
      result.push(row);
    }

    return result;
  };

  const handleImport = async () => {
    if (!file) {
      alert('Veuillez sélectionner un fichier');
      return;
    }

    setImporting(true);
    const errors: Array<{ line: number; error: string; data?: any }> = [];
    let successCount = 0;

    try {
      // Récupérer le company_id
      const { data: profile } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user?.id)
        .maybeSingle();

      if (!profile?.company_id) {
        throw new Error('Entreprise non trouvée');
      }

      // Lire le fichier
      const text = await file.text();
      const rows = parseCSV(text);

      if (rows.length < 2) {
        throw new Error('Le fichier CSV doit contenir au moins une ligne d\'en-têtes et une ligne de données');
      }

      const headers = rows[0].map(h => h.toLowerCase().trim());

      // Vérifier les colonnes obligatoires
      const requiredColumns = ['name', 'email'];
      const missingColumns = requiredColumns.filter(col => !headers.includes(col));

      if (missingColumns.length > 0) {
        throw new Error(`Colonnes obligatoires manquantes: ${missingColumns.join(', ')}`);
      }

      // Importer chaque ligne
      for (let i = 1; i < rows.length; i++) {
        const row = rows[i];
        if (row.length === 0 || row.every(cell => !cell.trim())) continue;

        try {
          const clientData: any = {
            company_id: profile.company_id
          };

          // Mapper les colonnes
          headers.forEach((header, index) => {
            const value = row[index]?.trim();
            if (!value) return;

            // Colonnes standards
            const columnMap: Record<string, string> = {
              'name': 'name',
              'email': 'email',
              'phone': 'phone',
              'company_name': 'company_name',
              'type': 'type',
              'status': 'status',
              'address': 'address',
              'city': 'city',
              'postal_code': 'postal_code',
              'country': 'country',
              'contact_person': 'contact_person',
              'website': 'website',
              'rccm': 'rccm',
              'nif_code': 'nif_code',
              'vat_number': 'vat_number',
              'legal_entity_type': 'legal_entity_type',
              'effectifs': 'effectifs',
              'notes': 'notes',
              'third_party_nature': 'third_party_nature',
              'account_status': 'account_status',
              // Aliases pour compatibilité
              'rc': 'rccm',
              'registre_commerce': 'rccm',
              'nif': 'nif_code',
              'if': 'nif_code',
              'identifiant_fiscal': 'nif_code',
              'tva': 'vat_number',
              'ice': 'vat_number'
            };

            if (columnMap[header]) {
              clientData[columnMap[header]] = value;
            }
          });

          // Valeurs par défaut
          clientData.type = clientData.type || 'individual';
          clientData.status = clientData.status || 'prospect';
          clientData.third_party_nature = clientData.third_party_nature || 'Prospect';
          clientData.account_status = clientData.account_status || 'active';
          clientData.country = clientData.country || companyCountry;
          clientData.currency = companyCurrency;

          // Validation
          if (!clientData.name) {
            throw new Error('Le nom est obligatoire');
          }
          if (!clientData.email) {
            throw new Error('L\'email est obligatoire');
          }
          if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clientData.email)) {
            throw new Error('Format d\'email invalide');
          }

          // Vérifier si le client existe déjà
          const { data: existing } = await supabase
            .from('customers')
            .select('id')
            .eq('company_id', profile.company_id)
            .eq('email', clientData.email)
            .maybeSingle();

          if (existing) {
            throw new Error('Un client avec cet email existe déjà');
          }

          // Insérer le client
          const { error } = await supabase
            .from('customers')
            .insert(clientData);

          if (error) throw error;
          successCount++;
        } catch (error: any) {
          errors.push({
            line: i + 1,
            error: error.message || 'Erreur inconnue',
            data: row
          });
        }
      }

      setResult({ success: successCount, errors });

      if (successCount > 0) {
        onSuccess();
      }
    } catch (error: any) {
      alert(error.message || 'Erreur lors de l\'importation');
    } finally {
      setImporting(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-white border-b border-gray-200 p-6 flex items-center justify-between rounded-t-2xl">
          <div>
            <h2 className="text-2xl font-bold text-gray-900">Importer des Clients</h2>
            <p className="text-gray-600 mt-1">Importez vos clients depuis un fichier CSV</p>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <X size={24} className="text-gray-500" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          {/* Instructions */}
          <div className="bg-blue-50 border border-blue-200 rounded-xl p-4">
            <div className="flex items-start gap-3">
              <FileText className="text-blue-600 mt-0.5" size={20} />
              <div className="flex-1">
                <h3 className="font-semibold text-blue-900 mb-2">Instructions d'importation</h3>
                <ol className="text-sm text-blue-800 space-y-1 list-decimal list-inside">
                  <li>Téléchargez le fichier exemple adapté à votre pays</li>
                  <li>Remplissez le fichier avec vos données</li>
                  <li>Respectez le format des colonnes (notamment les emails)</li>
                  <li>Colonnes obligatoires : <strong>name</strong> et <strong>email</strong></li>
                  <li>Colonnes fiscales : <strong>rccm</strong>, <strong>nif_code</strong>, <strong>vat_number</strong></li>
                  <li>Importez le fichier CSV complété</li>
                </ol>
              </div>
            </div>
          </div>

          {/* Bouton télécharger exemple */}
          <div className="flex justify-center">
            <button
              onClick={generateExampleCSV}
              className="flex items-center gap-2 px-6 py-3 bg-green-600 text-white rounded-xl hover:bg-green-700 transition-colors font-semibold shadow-lg"
            >
              <Download size={20} />
              Télécharger le Fichier Exemple ({companyCountry})
            </button>
          </div>

          {/* Zone d'upload */}
          <div className="border-2 border-dashed border-gray-300 rounded-xl p-8 text-center hover:border-blue-500 transition-colors">
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv"
              onChange={handleFileChange}
              className="hidden"
            />

            {file ? (
              <div className="space-y-4">
                <div className="flex items-center justify-center gap-2 text-green-600">
                  <FileText size={32} />
                  <span className="font-semibold text-lg">{file.name}</span>
                </div>
                <button
                  onClick={() => fileInputRef.current?.click()}
                  className="text-blue-600 hover:text-blue-700 font-medium"
                >
                  Choisir un autre fichier
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="flex justify-center">
                  <Upload className="text-gray-400" size={48} />
                </div>
                <div>
                  <button
                    onClick={() => fileInputRef.current?.click()}
                    className="text-blue-600 hover:text-blue-700 font-semibold text-lg"
                  >
                    Cliquez pour sélectionner un fichier CSV
                  </button>
                  <p className="text-gray-500 text-sm mt-2">ou glissez-déposez le fichier ici</p>
                </div>
              </div>
            )}
          </div>

          {/* Résultats */}
          {result && (
            <div className="space-y-4">
              {result.success > 0 && (
                <div className="bg-green-50 border border-green-200 rounded-xl p-4">
                  <div className="flex items-center gap-3">
                    <CheckCircle className="text-green-600" size={24} />
                    <div>
                      <p className="font-semibold text-green-900">
                        {result.success} client(s) importé(s) avec succès
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {result.errors.length > 0 && (
                <div className="bg-red-50 border border-red-200 rounded-xl p-4">
                  <div className="flex items-start gap-3">
                    <AlertCircle className="text-red-600 mt-0.5" size={24} />
                    <div className="flex-1">
                      <p className="font-semibold text-red-900 mb-2">
                        {result.errors.length} erreur(s) détectée(s)
                      </p>
                      <div className="max-h-40 overflow-y-auto space-y-2">
                        {result.errors.map((error, index) => (
                          <div key={index} className="text-sm text-red-800">
                            <span className="font-medium">Ligne {error.line}:</span> {error.error}
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Boutons d'action */}
          <div className="flex items-center gap-3 justify-end pt-4 border-t border-gray-200">
            <button
              onClick={onClose}
              className="px-6 py-3 border border-gray-300 text-gray-700 rounded-xl hover:bg-gray-50 transition-colors font-semibold"
            >
              Annuler
            </button>
            <button
              onClick={handleImport}
              disabled={!file || importing}
              className="flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition-colors font-semibold disabled:bg-gray-300 disabled:cursor-not-allowed"
            >
              {importing ? (
                <>
                  <Loader className="animate-spin" size={20} />
                  Importation en cours...
                </>
              ) : (
                <>
                  <Upload size={20} />
                  Importer les Clients
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
