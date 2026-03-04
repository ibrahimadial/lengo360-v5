import { useState } from 'react';
import { X, Mail, Paperclip, Upload, FileText, Trash2, AlertCircle } from 'lucide-react';
import ReactQuill from 'react-quill';
import 'react-quill/dist/quill.snow.css';

interface SendQuoteModalProps {
  quote: any;
  companyName: string;
  onClose: () => void;
  onSend: (data: {
    to: string;
    cc: string[];
    bcc: string[];
    message: string;
    attachments: Array<{ filename: string; content: string; contentType: string }>;
  }) => Promise<void>;
}

export default function SendQuoteModal({ quote, companyName, onClose, onSend }: SendQuoteModalProps) {
  const [to, setTo] = useState(quote.customer?.email || '');
  const [cc, setCc] = useState('');
  const [bcc, setBcc] = useState('');

  const customerName = quote.customer?.company_name || quote.customer?.name || 'Client';
  const [message, setMessage] = useState(`<p>Bonjour <strong style="color: #2563eb;">${customerName}</strong>,</p>

<p>Veuillez trouver ci-joint notre devis <strong style="color: #2563eb;">${quote.quote_number}</strong>.</p>

<p>Nous restons à votre disposition pour toute question ou précision.</p>`);

  const [attachments, setAttachments] = useState<Array<{
    filename: string;
    content: string;
    contentType: string;
    size: number;
  }>>([]);

  const [uploading, setUploading] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');

  const ACCEPTED_TYPES = {
    'application/pdf': '.pdf',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document': '.docx',
    'application/msword': '.doc',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': '.xlsx',
    'application/vnd.ms-excel': '.xls',
  };

  const MAX_TOTAL_SIZE = 2 * 1024 * 1024; // 2 MB

  const getTotalSize = () => {
    return attachments.reduce((sum, att) => sum + att.size, 0);
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
  };

  const validateEmail = (email: string): boolean => {
    const regex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return regex.test(email.trim());
  };

  const parseEmails = (value: string): string[] => {
    return value
      .split(/[,;]/)
      .map(email => email.trim())
      .filter(email => email.length > 0);
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    setError('');
    setUploading(true);

    try {
      for (const file of files) {
        if (!Object.keys(ACCEPTED_TYPES).includes(file.type)) {
          throw new Error(`Type de fichier non autorisé: ${file.name}. Formats acceptés: PDF, Word, Excel`);
        }

        const newTotalSize = getTotalSize() + file.size;
        if (newTotalSize > MAX_TOTAL_SIZE) {
          throw new Error(`La taille totale des fichiers dépasse la limite de ${formatFileSize(MAX_TOTAL_SIZE)}`);
        }

        const reader = new FileReader();
        const base64Promise = new Promise<string>((resolve, reject) => {
          reader.onload = () => {
            const base64 = (reader.result as string).split(',')[1];
            resolve(base64);
          };
          reader.onerror = () => reject(new Error(`Erreur lors de la lecture de ${file.name}`));
        });

        reader.readAsDataURL(file);
        const content = await base64Promise;

        setAttachments(prev => [...prev, {
          filename: file.name,
          content,
          contentType: file.type,
          size: file.size,
        }]);
      }
    } catch (err: any) {
      setError(err.message);
    } finally {
      setUploading(false);
      if (e.target) e.target.value = '';
    }
  };

  const removeAttachment = (index: number) => {
    setAttachments(prev => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!to.trim()) {
      setError('Le destinataire est requis');
      return;
    }

    if (!validateEmail(to)) {
      setError('Adresse email du destinataire invalide');
      return;
    }

    const ccEmails = parseEmails(cc);
    const bccEmails = parseEmails(bcc);

    for (const email of ccEmails) {
      if (!validateEmail(email)) {
        setError(`Adresse CC invalide: ${email}`);
        return;
      }
    }

    for (const email of bccEmails) {
      if (!validateEmail(email)) {
        setError(`Adresse CCI invalide: ${email}`);
        return;
      }
    }

    setSending(true);
    try {
      await onSend({
        to: to.trim(),
        cc: ccEmails,
        bcc: bccEmails,
        message: message.trim(),
        attachments: attachments.map(({ filename, content, contentType }) => ({
          filename,
          content,
          contentType,
        })),
      });
      onClose();
    } catch (err: any) {
      setError(err.message || 'Erreur lors de l\'envoi');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <style>{`
        .quill-editor-modal .ql-container {
          font-family: inherit;
          font-size: 14px;
        }
        .quill-editor-modal .ql-editor {
          min-height: 180px;
          max-height: 180px;
          overflow-y: auto;
        }
        .quill-editor-modal .ql-toolbar {
          background: #f9fafb;
          border-bottom: 1px solid #e5e7eb;
        }
      `}</style>
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-3xl max-h-[90vh] overflow-hidden flex flex-col">
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 bg-gradient-to-r from-primary to-primary/90">
          <div className="flex items-center gap-3">
            <div className="bg-white/20 p-2 rounded-lg">
              <Mail className="text-white" size={24} />
            </div>
            <div>
              <h2 className="text-xl font-bold text-white">Envoyer le devis</h2>
              <p className="text-white/80 text-sm">{quote.quote_number}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-white/20 rounded-lg transition-colors"
            disabled={sending}
          >
            <X size={24} className="text-white" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto">
          <div className="p-6 space-y-4">
            {error && (
              <div className="bg-red-50 border border-red-200 rounded-lg p-4 flex items-start gap-3">
                <AlertCircle className="text-red-500 flex-shrink-0 mt-0.5" size={20} />
                <p className="text-sm text-red-800">{error}</p>
              </div>
            )}

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Destinataire <span className="text-red-500">*</span>
              </label>
              <input
                type="email"
                value={to}
                onChange={(e) => setTo(e.target.value)}
                className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary"
                placeholder="email@example.com"
                required
                disabled={sending}
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                CC (Copie Carbone)
              </label>
              <input
                type="text"
                value={cc}
                onChange={(e) => setCc(e.target.value)}
                className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary"
                placeholder="email1@example.com, email2@example.com"
                disabled={sending}
              />
              <p className="text-xs text-gray-500 mt-1">Séparez les adresses par des virgules ou points-virgules</p>
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                CCI (Copie Cachée)
              </label>
              <input
                type="text"
                value={bcc}
                onChange={(e) => setBcc(e.target.value)}
                className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary"
                placeholder="email1@example.com, email2@example.com"
                disabled={sending}
              />
              <p className="text-xs text-gray-500 mt-1">Les destinataires ne verront pas ces adresses</p>
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Message
              </label>
              <div className="bg-white border border-gray-300 rounded-lg overflow-hidden quill-editor-modal">
                <ReactQuill
                  value={message}
                  onChange={setMessage}
                  theme="snow"
                  readOnly={sending}
                  modules={{
                    toolbar: [
                      ['bold', 'italic', 'underline'],
                      [{ 'color': [] }],
                      [{ 'list': 'ordered'}, { 'list': 'bullet' }],
                      ['clean']
                    ]
                  }}
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Pièces jointes
              </label>

              <div className="space-y-3">
                <label className="relative flex items-center justify-center gap-2 px-4 py-3 border-2 border-dashed border-gray-300 rounded-lg hover:border-primary hover:bg-primary/5 transition-all cursor-pointer">
                  <input
                    type="file"
                    multiple
                    accept=".pdf,.doc,.docx,.xls,.xlsx"
                    onChange={handleFileSelect}
                    className="hidden"
                    disabled={sending || uploading}
                  />
                  <Upload size={20} className="text-gray-600" />
                  <span className="text-sm font-medium text-gray-700">
                    {uploading ? 'Téléchargement...' : 'Ajouter des fichiers'}
                  </span>
                </label>

                <div className="flex items-center justify-between text-xs text-gray-500 px-2">
                  <span>Formats: PDF, Word, Excel</span>
                  <span className={getTotalSize() > MAX_TOTAL_SIZE * 0.9 ? 'text-red-500 font-semibold' : ''}>
                    {formatFileSize(getTotalSize())} / {formatFileSize(MAX_TOTAL_SIZE)}
                  </span>
                </div>

                {attachments.length > 0 && (
                  <div className="space-y-2 bg-gray-50 rounded-lg p-3">
                    {attachments.map((attachment, index) => (
                      <div
                        key={index}
                        className="flex items-center justify-between bg-white border border-gray-200 rounded-lg p-3 group hover:border-primary/30 transition-colors"
                      >
                        <div className="flex items-center gap-3 flex-1 min-w-0">
                          <div className="bg-primary/10 p-2 rounded-lg flex-shrink-0">
                            <FileText className="text-primary" size={20} />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium text-gray-900 truncate">
                              {attachment.filename}
                            </p>
                            <p className="text-xs text-gray-500">
                              {formatFileSize(attachment.size)}
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => removeAttachment(index)}
                          className="p-2 hover:bg-red-50 rounded-lg transition-colors flex-shrink-0 opacity-0 group-hover:opacity-100"
                          disabled={sending}
                        >
                          <Trash2 className="text-red-500" size={18} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 px-6 py-4 bg-gray-50 border-t border-gray-200">
            <button
              type="button"
              onClick={onClose}
              className="px-6 py-2.5 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-100 transition-colors font-medium"
              disabled={sending}
            >
              Annuler
            </button>
            <button
              type="submit"
              disabled={sending || uploading || !to.trim()}
              className="flex items-center gap-2 px-6 py-2.5 bg-primary text-white rounded-lg hover:bg-primary/90 transition-colors font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {sending ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent"></div>
                  <span>Envoi en cours...</span>
                </>
              ) : (
                <>
                  <Mail size={20} />
                  <span>Envoyer</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
