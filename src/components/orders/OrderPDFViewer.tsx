import { useState, useEffect } from 'react';
import { X, Download, Mail, MessageSquare } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { generateOrderPDF } from '../../utils/orderPDFGenerator';
import { blobToBase64 } from '../../utils/imageToBase64';

interface OrderPDFViewerProps {
  order: any;
  onClose: () => void;
}

export default function OrderPDFViewer({ order, onClose }: OrderPDFViewerProps) {
  const { user } = useAuth();
  const [pdfUrl, setPdfUrl] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [sendSuccess, setSendSuccess] = useState('');
  const [sendError, setSendError] = useState('');

  useEffect(() => {
    generatePDF();
    return () => {
      if (pdfUrl) {
        URL.revokeObjectURL(pdfUrl);
      }
    };
  }, [order]);

  const generatePDF = async () => {
    try {
      setLoading(true);

      const { data: profileData } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user?.id)
        .maybeSingle();

      if (!profileData?.company_id) {
        throw new Error('Company ID not found');
      }

      const { data: companyData } = await supabase
        .from('companies')
        .select('*')
        .eq('id', profileData.company_id)
        .maybeSingle();

      const { data: companySettingsData } = await supabase
        .from('company_settings')
        .select('*')
        .eq('company_id', profileData.company_id)
        .maybeSingle();

      const entityId = order.order_type === 'supplier' ? order.supplier_id : order.customer_id;
      const tableName = order.order_type === 'supplier' ? 'suppliers' : 'customers';

      let entityData = null;
      if (entityId) {
        const { data } = await supabase
          .from(tableName)
          .select('*')
          .eq('id', entityId)
          .maybeSingle();
        entityData = data;
      }

      const { data: itemsData } = await supabase
        .from('order_items')
        .select('*')
        .eq('order_id', order.id)
        .order('order_index');

      let logoUrl: string | undefined;
      let logoDimensions: { width: number; height: number } | undefined;

      if (companySettingsData?.logo_path) {
        const { data: logoData } = await supabase
          .storage
          .from('company-assets')
          .download(companySettingsData.logo_path);

        if (logoData) {
          const base64Logo = await blobToBase64(logoData);
          logoUrl = base64Logo;

          const img = new Image();
          await new Promise((resolve) => {
            img.onload = resolve;
            img.src = base64Logo;
          });
          logoDimensions = { width: img.width, height: img.height };
        }
      }

      let stampUrl: string | undefined;
      let stampDimensions: { width: number; height: number } | undefined;

      if (companySettingsData?.stamp_path) {
        const { data: stampData } = await supabase
          .storage
          .from('company-assets')
          .download(companySettingsData.stamp_path);

        if (stampData) {
          const base64Stamp = await blobToBase64(stampData);
          stampUrl = base64Stamp;

          const img = new Image();
          await new Promise((resolve) => {
            img.onload = resolve;
            img.src = base64Stamp;
          });
          stampDimensions = { width: img.width, height: img.height };
        }
      }

      const doc = generateOrderPDF({
        order,
        companyInfo: companyData,
        companySettings: companySettingsData,
        entityInfo: entityData,
        orderItems: itemsData || [],
        logoUrl,
        logoDimensions,
        stampUrl,
        stampDimensions
      });

      const pdfBlob = doc.output('blob');
      const url = URL.createObjectURL(pdfBlob);
      setPdfUrl(url);
    } catch (error: any) {
          } finally {
      setLoading(false);
    }
  };

  const handleDownload = async () => {
    try {
      const { data: profileData } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user?.id)
        .maybeSingle();

      if (!profileData?.company_id) return;

      const { data: companyData } = await supabase
        .from('companies')
        .select('*')
        .eq('id', profileData.company_id)
        .maybeSingle();

      const { data: companySettingsData } = await supabase
        .from('company_settings')
        .select('*')
        .eq('company_id', profileData.company_id)
        .maybeSingle();

      const entityId = order.order_type === 'supplier' ? order.supplier_id : order.customer_id;
      const tableName = order.order_type === 'supplier' ? 'suppliers' : 'customers';

      let entityData = null;
      if (entityId) {
        const { data } = await supabase
          .from(tableName)
          .select('*')
          .eq('id', entityId)
          .maybeSingle();
        entityData = data;
      }

      const { data: itemsData } = await supabase
        .from('order_items')
        .select('*')
        .eq('order_id', order.id)
        .order('order_index');

      let logoUrl: string | undefined;
      let logoDimensions: { width: number; height: number } | undefined;

      if (companySettingsData?.logo_path) {
        const { data: logoData } = await supabase
          .storage
          .from('company-assets')
          .download(companySettingsData.logo_path);

        if (logoData) {
          const base64Logo = await blobToBase64(logoData);
          logoUrl = base64Logo;

          const img = new Image();
          await new Promise((resolve) => {
            img.onload = resolve;
            img.src = base64Logo;
          });
          logoDimensions = { width: img.width, height: img.height };
        }
      }

      let stampUrl: string | undefined;
      let stampDimensions: { width: number; height: number } | undefined;

      if (companySettingsData?.stamp_path) {
        const { data: stampData } = await supabase
          .storage
          .from('company-assets')
          .download(companySettingsData.stamp_path);

        if (stampData) {
          const base64Stamp = await blobToBase64(stampData);
          stampUrl = base64Stamp;

          const img = new Image();
          await new Promise((resolve) => {
            img.onload = resolve;
            img.src = base64Stamp;
          });
          stampDimensions = { width: img.width, height: img.height };
        }
      }

      const doc = generateOrderPDF({
        order,
        companyInfo: companyData,
        companySettings: companySettingsData,
        entityInfo: entityData,
        orderItems: itemsData || [],
        logoUrl,
        logoDimensions,
        stampUrl,
        stampDimensions
      });

      doc.save(`Bon-Commande-${order.order_number}.pdf`);
    } catch (error: any) {
          }
  };

  const handleSendEmail = async () => {
    try {
      setSending(true);
      setSendError('');
      setSendSuccess('');

      const { data: profileData } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user?.id)
        .maybeSingle();

      if (!profileData?.company_id) {
        throw new Error('Company ID not found');
      }

      // Vérifier d'abord si les paramètres email sont configurés
      const { data: emailSettings, error: emailError } = await supabase
        .rpc('get_email_settings_for_sending', { p_company_id: profileData.company_id })
        .maybeSingle();

      if (emailError) {
        throw new Error('Erreur lors de la vérification de la configuration email. Assurez-vous d\'avoir configuré vos paramètres d\'envoi dans Paramètres > Email.');
      }

      if (!emailSettings) {
        throw new Error('Configuration email non trouvée. Veuillez d\'abord configurer votre fournisseur d\'emails dans Paramètres > Email (SMTP, Amazon SES, ou Elastic Email).');
      }

      if (!emailSettings.from_email) {
        throw new Error('Email expéditeur manquant dans la configuration. Veuillez le configurer dans Paramètres > Email.');
      }

      const { data: companyData } = await supabase
        .from('companies')
        .select('*')
        .eq('id', profileData.company_id)
        .maybeSingle();

      const entityId = order.order_type === 'supplier' ? order.supplier_id : order.customer_id;
      const tableName = order.order_type === 'supplier' ? 'suppliers' : 'customers';

      if (!entityId) {
        throw new Error(`Aucun ${order.order_type === 'supplier' ? 'fournisseur' : 'client'} associé à cette commande`);
      }

      const { data: entityData, error: entityError } = await supabase
        .from(tableName)
        .select('*')
        .eq('id', entityId)
        .maybeSingle();

      if (entityError || !entityData) {
        throw new Error(`${order.order_type === 'supplier' ? 'Fournisseur' : 'Client'} introuvable`);
      }

      if (!entityData.email) {
        throw new Error(`Aucune adresse email configurée pour ce ${order.order_type === 'supplier' ? 'fournisseur' : 'client'}. Veuillez ajouter une adresse email dans la fiche ${order.order_type === 'supplier' ? 'fournisseur' : 'client'}.`);
      }

      // Générer le lien sécurisé
      const { data: linkData, error: linkError } = await supabase.functions.invoke('generate-order-link', {
        body: {
          order_id: order.id,
          expiry_days: 10
        }
      });

      if (linkError) {
                throw new Error(`Erreur lors de la génération du lien: ${linkError.message || JSON.stringify(linkError)}`);
      }

      if (!linkData) {
        throw new Error('Aucune donnée reçue de l\'edge function');
      }

      if (linkData.error) {
        throw new Error(`Erreur API: ${linkData.error}`);
      }

      if (!linkData.url) {
                throw new Error('URL manquante dans la réponse');
      }

      const orderUrl = linkData.url;
      const expiresAt = new Date(linkData.expires_at);
      const expiryText = expiresAt.toLocaleDateString('fr-FR', {
        day: 'numeric',
        month: 'long',
        year: 'numeric'
      });

      // Préparer l'email avec le lien
      const emailPayload = {
        companyId: profileData.company_id,
        to: entityData.email,
        subject: order.order_type === 'supplier'
          ? `Bon de commande fournisseur ${order.order_number}`
          : `Commande ${order.order_number}`,
        content: order.order_type === 'supplier'
          ? `Bonjour,\n\nVeuillez trouver votre bon de commande ${order.order_number} en cliquant sur le lien ci-dessous :\n\n${orderUrl}\n\nVous pourrez consulter et télécharger le bon de commande en ligne.\n\nCe lien est valable jusqu'au ${expiryText}.\n\nCordialement,\n${companyData?.name || ''}`
          : `Bonjour,\n\nVeuillez trouver votre commande ${order.order_number} en cliquant sur le lien ci-dessous :\n\n${orderUrl}\n\nVous pourrez consulter et télécharger la commande en ligne.\n\nCe lien est valable jusqu'au ${expiryText}.\n\nCordialement,\n${companyData?.name || ''}`,
        html: order.order_type === 'supplier'
          ? `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
              <p style="color: #333; font-size: 16px;">Bonjour,</p>
              <p style="color: #333; font-size: 16px;">
                Veuillez trouver votre bon de commande <strong>${order.order_number}</strong> en cliquant sur le bouton ci-dessous :
              </p>
              <div style="text-align: center; margin: 30px 0;">
                <a href="${orderUrl}"
                   style="background-color: #2362B0; color: white; padding: 14px 28px; text-decoration: none; border-radius: 8px; font-size: 16px; font-weight: bold; display: inline-block;">
                  📄 Voir le bon de commande
                </a>
              </div>
              <p style="color: #666; font-size: 14px;">
                Vous pourrez consulter et télécharger le document en ligne.
              </p>
              <p style="color: #999; font-size: 12px; margin-top: 20px; padding-top: 20px; border-top: 1px solid #eee;">
                🔒 Ce lien est sécurisé et valable jusqu'au <strong>${expiryText}</strong>.
              </p>
              <p style="color: #333; font-size: 16px; margin-top: 20px;">
                Cordialement,<br>
                <strong>${companyData?.name || ''}</strong>
              </p>
            </div>
          `
          : `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
              <p style="color: #333; font-size: 16px;">Bonjour,</p>
              <p style="color: #333; font-size: 16px;">
                Veuillez trouver votre commande <strong>${order.order_number}</strong> en cliquant sur le bouton ci-dessous :
              </p>
              <div style="text-align: center; margin: 30px 0;">
                <a href="${orderUrl}"
                   style="background-color: #2362B0; color: white; padding: 14px 28px; text-decoration: none; border-radius: 8px; font-size: 16px; font-weight: bold; display: inline-block;">
                  📄 Voir la commande
                </a>
              </div>
              <p style="color: #666; font-size: 14px;">
                Vous pourrez consulter et télécharger le document en ligne.
              </p>
              <p style="color: #999; font-size: 12px; margin-top: 20px; padding-top: 20px; border-top: 1px solid #eee;">
                🔒 Ce lien est sécurisé et valable jusqu'au <strong>${expiryText}</strong>.
              </p>
              <p style="color: #333; font-size: 16px; margin-top: 20px;">
                Cordialement,<br>
                <strong>${companyData?.name || ''}</strong>
              </p>
            </div>
          `
      };

      // Récupérer le token de session de l'utilisateur authentifié
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.access_token) {
        throw new Error('Session expirée. Veuillez vous reconnecter.');
      }

      // Envoyer l'email sans pièce jointe
      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/send-email`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${session.access_token}`,
          },
          body: JSON.stringify(emailPayload)
        }
      );

      if (!response.ok) {
        const errorText = await response.text();
        let errorData;
        try {
          errorData = JSON.parse(errorText);
        } catch {
          throw new Error(`Erreur HTTP ${response.status}: ${errorText}`);
        }
        throw new Error(errorData.error || 'Erreur lors de l\'envoi de l\'email');
      }

      await response.json();

      setSendSuccess('Email envoyé avec succès avec le lien de téléchargement !');
      setTimeout(() => setSendSuccess(''), 5000);
    } catch (error: any) {
      let errorMessage = error.message || 'Erreur lors de l\'envoi de l\'email';

      if (errorMessage.includes('Configuration email non trouvée')) {
        errorMessage = 'Configuration email manquante. Allez dans Paramètres > Email pour configurer votre serveur SMTP ou fournisseur d\'email.';
      } else if (errorMessage.includes('Email expéditeur manquant')) {
        errorMessage = 'Email expéditeur manquant. Configurez votre email dans Paramètres > Email.';
      } else if (errorMessage.includes('Failed to fetch')) {
        errorMessage = 'Erreur réseau. Vérifiez votre connexion internet.';
      }

      setSendError(errorMessage);
    } finally {
      setSending(false);
    }
  };

  const handleSendSMS = async () => {
    try {
      setSending(true);
      setSendError('');
      setSendSuccess('');

      const entityId = order.order_type === 'supplier' ? order.supplier_id : order.customer_id;
      const tableName = order.order_type === 'supplier' ? 'suppliers' : 'customers';

      const { data: entityData } = await supabase
        .from(tableName)
        .select('phone, mobile, name, company_name')
        .eq('id', entityId)
        .maybeSingle();

      const phoneNumber = entityData?.mobile || entityData?.phone;

      if (!phoneNumber) {
        throw new Error('Aucun numéro de téléphone trouvé pour ce destinataire');
      }

      const { data: profileData } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user?.id)
        .maybeSingle();

      if (!profileData?.company_id) {
        throw new Error('Company ID not found');
      }

      const { data: companyData } = await supabase
        .from('companies')
        .select('name')
        .eq('id', profileData.company_id)
        .maybeSingle();

      const message = order.order_type === 'supplier'
        ? `${companyData?.name || ''} : Nouveau bon de commande fournisseur ${order.order_number}. Montant: ${new Intl.NumberFormat('fr-FR').format(order.total_amount)} ${order.currency}. Consultez vos emails pour plus de détails.`
        : `${companyData?.name || ''} : Nouvelle commande ${order.order_number}. Montant: ${new Intl.NumberFormat('fr-FR').format(order.total_amount)} ${order.currency}. Consultez vos emails pour plus de détails.`;

      // Récupérer le token de session de l'utilisateur authentifié
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.access_token) {
        throw new Error('Session expirée. Veuillez vous reconnecter.');
      }

      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/send-lengo-sms`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${session.access_token}`,
          },
          body: JSON.stringify({
            company_id: profileData.company_id,
            to: phoneNumber,
            message: message,
          }),
        }
      );

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Erreur lors de l\'envoi du SMS');
      }

      setSendSuccess('SMS envoyé avec succès !');
      setTimeout(() => setSendSuccess(''), 3000);
    } catch (error: any) {
            setSendError(error.message || 'Erreur lors de l\'envoi du SMS');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-6xl h-[90vh] flex flex-col">
        <div className="flex items-center justify-between p-4 border-b">
          <h2 className="text-xl font-semibold text-gray-900">
            Bon de commande {order.order_number}
          </h2>
          <div className="flex items-center gap-2">
            <button
              onClick={handleDownload}
              disabled={loading}
              className="flex items-center gap-2 px-4 py-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors disabled:opacity-50"
            >
              <Download className="w-4 h-4" />
              Télécharger
            </button>
            <button
              onClick={handleSendEmail}
              disabled={sending || loading}
              className="flex items-center gap-2 px-4 py-2 text-green-600 hover:bg-green-50 rounded-lg transition-colors disabled:opacity-50"
            >
              {sending ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-2 border-green-600 border-t-transparent"></div>
                  Envoi en cours...
                </>
              ) : (
                <>
                  <Mail className="w-4 h-4" />
                  Envoyer par email
                </>
              )}
            </button>
            <button
              onClick={handleSendSMS}
              disabled={sending || loading}
              className="flex items-center gap-2 px-4 py-2 text-purple-600 hover:bg-purple-50 rounded-lg transition-colors disabled:opacity-50"
            >
              <MessageSquare className="w-4 h-4" />
              Envoyer par SMS
            </button>
            <button
              onClick={onClose}
              className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {sendSuccess && (
          <div className="mx-4 mt-4 p-3 bg-green-50 border border-green-200 rounded-lg text-green-700 text-sm">
            {sendSuccess}
          </div>
        )}

        {sendError && (
          <div className="mx-4 mt-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
            {sendError}
          </div>
        )}

        <div className="flex-1 overflow-hidden">
          {loading ? (
            <div className="flex items-center justify-center h-full">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
            </div>
          ) : pdfUrl ? (
            <iframe
              src={pdfUrl}
              className="w-full h-full"
              title="Aperçu du bon de commande"
            />
          ) : (
            <div className="flex items-center justify-center h-full text-gray-500">
              Erreur lors du chargement du PDF
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
