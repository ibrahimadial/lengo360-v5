import { useState, useEffect } from 'react';
import { FileText, Sliders, Type, Palette, Layout, Eye, Save, Loader } from 'lucide-react';
import jsPDF from 'jspdf';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { formatCurrency } from '../../utils/formatCurrency';
import { generateInvoicePDF } from '../../utils/invoicePDFGenerator';
import { generateOrderPDF } from '../../utils/orderPDFGenerator';
import { generateQuotePDF } from '../../utils/quotePDFGenerator';
import { hexToRgb, mergePDFConfig as mergeConfig, type PDFVisualConfig, type DocumentConfig } from '../../utils/pdfConfig';

interface PDFVisualConfigProps {
  config: PDFVisualConfig;
  onChange: (config: PDFVisualConfig) => void;
  companyName: string;
  logoUrl?: string;
  headerColor: string;
  onSave: () => void;
  saving?: boolean;
}

const defaultDocConfig: DocumentConfig = {
  margins: { top: 20, bottom: 20, left: 15, right: 15 },
  spacing: { headerToContent: 10, itemsSection: 5, betweenItems: 4, totalsSection: 8 },
  fonts: { headerTitle: 16, headerInfo: 9, sectionTitle: 11, itemContent: 9, itemHeader: 10, totalsLabel: 10, totalsValue: 11, footer: 8 },
  columns: { descriptionWidth: 90, quantityWidth: 20, unitPriceWidth: 30, totalWidth: 30 },
  lineHeights: { itemRow: 7, headerRow: 8 },
  lineWidths: { horizontalSeparator: 0.1, verticalBorder: 0.1, tableBorder: 0.3, headerBar: 3 },
  lineOffsets: { itemSeparator: 0, tableBorders: 0, headerLine: 0, totalsSeparator: 0, verticalBorder: 0 },
  colors: { primaryText: '#1E1E1E', secondaryText: '#666666', tableHeaderBg: '#F3F4F6', tableHeaderText: '#1F2937', tableBorder: '#E5E7EB', separatorLine: '#D1D5DB' },
  display: { showLogo: true, showStamp: true, showPageNumbers: true, tableBorders: true, alternateRowBg: false },
  stamp: { width: 40, height: 40, positionX: 'right', positionY: 'bottom', offsetX: -15, offsetY: -50, opacity: 1.0 }
};

const defaultConfig: PDFVisualConfig = {
  quote: { ...defaultDocConfig },
  invoice: { ...defaultDocConfig },
  order: { ...defaultDocConfig }
};

export default function PDFVisualConfig({ config, onChange, companyName, logoUrl, headerColor, onSave, saving }: PDFVisualConfigProps) {
  const { user } = useAuth();
  const [documentType, setDocumentType] = useState<'quote' | 'invoice' | 'order'>('invoice');
  const [activeSection, setActiveSection] = useState<'margins' | 'spacing' | 'fonts' | 'columns' | 'lineWidths' | 'colors' | 'display' | 'stamp'>('margins');
  const [localConfig, setLocalConfig] = useState<PDFVisualConfig>(
    config ? mergeConfig(defaultConfig, config) : defaultConfig
  );
  const [previewTab, setPreviewTab] = useState<'invoice' | 'quote' | 'order'>('invoice');
  const [sampleInvoice, setSampleInvoice] = useState<any>(null);
  const [sampleQuote, setSampleQuote] = useState<any>(null);
  const [sampleOrder, setSampleOrder] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [generatingPreview, setGeneratingPreview] = useState(false);
  const [pdfPreviewUrl, setPdfPreviewUrl] = useState<string>('');
  const [companyInfo, setCompanyInfo] = useState<any>(null);
  const [companySettings, setCompanySettings] = useState<any>(null);
  const [logoDataUrl, setLogoDataUrl] = useState<string>('');
  const [stampDataUrl, setStampDataUrl] = useState<string>('');
  const [logoDimensions, setLogoDimensions] = useState<{ width: number; height: number } | null>(null);
  const [stampDimensions, setStampDimensions] = useState<{ width: number; height: number } | null>(null);

  // Config pour le document actuellement sélectionné
  const currentDocConfig = localConfig[documentType];

  useEffect(() => {
    setLocalConfig(config ? mergeConfig(defaultConfig, config) : defaultConfig);
  }, [config]);

  useEffect(() => {
    if (user) {
      loadCompanyData();
      loadSampleDocuments();
    }
  }, [user]);

  useEffect(() => {
    // Attendre que le chargement initial soit terminé et qu'on ait les données
    if (!loading && companyInfo && companySettings && (sampleInvoice || sampleQuote || sampleOrder)) {
      generatePDFPreview();
    }
  }, [localConfig, previewTab, sampleInvoice, sampleQuote, sampleOrder, logoDataUrl, stampDataUrl, companyInfo, companySettings, loading]);

  // Synchroniser documentType avec previewTab
  useEffect(() => {
    setPreviewTab(documentType);
  }, [documentType]);

  const loadCompanyData = async () => {
    try {
      const { data: profile } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user?.id)
        .single();

      if (!profile?.company_id) {
        // Créer des données factices si pas de profil
        setCompanyInfo({
          id: 'mock-company',
          name: companyName || 'Votre Entreprise',
          email: 'contact@entreprise.com',
          phone: '+224 622 00 00 00',
          address: '123 Avenue de la République',
          city: 'Conakry',
          country: 'Guinée',
          logo_url: logoUrl
        });
        setCompanySettings({
          id: 'mock-settings',
          company_id: 'mock-company',
          currency: 'GNF'
        });
        return;
      }

      const { data: company } = await supabase
        .from('companies')
        .select('*')
        .eq('id', profile.company_id)
        .single();

      const { data: settings } = await supabase
        .from('company_settings')
        .select('*')
        .eq('company_id', profile.company_id)
        .single();

      // Si pas de données, créer des données factices
      if (!company) {
        setCompanyInfo({
          id: profile.company_id,
          name: companyName || 'Votre Entreprise',
          email: 'contact@entreprise.com',
          phone: '+224 622 00 00 00',
          address: '123 Avenue de la République',
          city: 'Conakry',
          country: 'Guinée',
          logo_url: logoUrl
        });
      } else {
        setCompanyInfo(company);
      }

      if (!settings) {
        setCompanySettings({
          id: 'mock-settings',
          company_id: profile.company_id,
          currency: 'GNF'
        });
      } else {
        setCompanySettings(settings);
      }

      // Convertir le logo en data URL
      if (company?.logo_url) {
        try {
          const img = new Image();
          img.crossOrigin = 'anonymous';
          img.onload = () => {
            const canvas = document.createElement('canvas');
            canvas.width = img.width;
            canvas.height = img.height;
            const ctx = canvas.getContext('2d');
            if (ctx) {
              ctx.drawImage(img, 0, 0);
              const dataUrl = canvas.toDataURL('image/png');
              setLogoDataUrl(dataUrl);
              setLogoDimensions({ width: img.width, height: img.height });
            }
          };
          img.src = company.logo_url;
        } catch (error) {
                  }
      }

      // Convertir le cachet en data URL
      if (company?.stamp_url) {
        try {
          const img = new Image();
          img.crossOrigin = 'anonymous';
          img.onload = () => {
            const canvas = document.createElement('canvas');
            canvas.width = img.width;
            canvas.height = img.height;
            const ctx = canvas.getContext('2d');
            if (ctx) {
              ctx.drawImage(img, 0, 0);
              const dataUrl = canvas.toDataURL('image/png');
              setStampDataUrl(dataUrl);
              setStampDimensions({ width: img.width, height: img.height });
            }
          };
          img.src = company.stamp_url;
        } catch (error) {
                  }
      }
    } catch (error) {
          }
  };

  const generatePDFPreview = async () => {
    try {
      // Vérifier qu'on a bien un document à afficher
      const hasDocument =
        (previewTab === 'invoice' && sampleInvoice) ||
        (previewTab === 'quote' && sampleQuote) ||
        (previewTab === 'order' && sampleOrder);

      if (!hasDocument) {
                return;
      }

      if (!companyInfo || !companySettings) {
                return;
      }

      setGeneratingPreview(true);

      // Nettoyer l'ancienne URL
      if (pdfPreviewUrl) {
        URL.revokeObjectURL(pdfPreviewUrl);
        setPdfPreviewUrl('');
      }

      // Petit délai pour permettre l'affichage du spinner
      await new Promise(resolve => setTimeout(resolve, 100));

      let doc: jsPDF | null = null;

      if (previewTab === 'invoice' && sampleInvoice) {
        const settingsWithConfig = {
          currency: 'GNF',
          show_pdf_header_bar: true,
          pdf_header_color: headerColor,
          ...companySettings,
          pdf_config: localConfig.invoice
        };
        doc = generateInvoicePDF({
          invoice: sampleInvoice,
          companyInfo,
          companySettings: settingsWithConfig,
          customerInfo: sampleInvoice.customer,
          invoiceItems: sampleInvoice.items || [],
          payments: [],
          paymentSchedules: [],
          logoUrl: logoDataUrl,
          logoDimensions,
          stampUrl: stampDataUrl,
          stampDimensions,
          invoiceFooterText: 'By Lengo360'
        });
      } else if (previewTab === 'quote' && sampleQuote) {
        const settingsWithConfig = {
          currency: 'GNF',
          show_pdf_header_bar: true,
          pdf_header_color: headerColor,
          ...companySettings,
          pdf_config: localConfig.quote
        };
        doc = generateQuotePDF({
          quote: sampleQuote,
          companyInfo,
          companySettings: settingsWithConfig,
          customerInfo: sampleQuote.customer,
          quoteItems: sampleQuote.items || [],
          logoUrl: logoDataUrl,
          logoDimensions,
          stampUrl: stampDataUrl,
          stampDimensions,
          invoiceFooterText: 'By Lengo360'
        });
      } else if (previewTab === 'order' && sampleOrder) {
        const settingsWithConfig = {
          currency: 'GNF',
          show_pdf_header_bar: true,
          pdf_header_color: headerColor,
          ...companySettings,
          pdf_config: localConfig.order
        };
        const entityInfo = sampleOrder.customer || sampleOrder.supplier;
        doc = generateOrderPDF({
          order: sampleOrder,
          companyInfo,
          companySettings: settingsWithConfig,
          entityInfo,
          orderItems: sampleOrder.items || [],
          logoUrl: logoDataUrl,
          logoDimensions,
          stampUrl: stampDataUrl,
          stampDimensions
        });
      }

      if (doc) {
        const pdfBlob = doc.output('blob');
        const url = URL.createObjectURL(pdfBlob);
        setPdfPreviewUrl(url);
      }

      setGeneratingPreview(false);
    } catch (error) {
            setGeneratingPreview(false);
    }
  };

  const loadSampleDocuments = async () => {
    try {
      setLoading(true);

      const { data: profile } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user?.id)
        .single();

      const companyId = profile?.company_id;
      
      if (!companyId) {
                setLoading(false);
        return;
      }

      // Créer un client exemple pour les documents factices
      const mockCustomer = {
        id: 'mock-customer',
        name: 'Client Exemple',
        email: 'client@exemple.com',
        phone: '+224 622 00 00 00',
        address: '123 Rue Exemple',
        city: 'Conakry',
        country: 'Guinée'
      };

      // Créer des items exemples
      const mockItems = [
        {
          id: 'item-1',
          name: 'Produit Exemple 1',
          description: 'Description du produit',
          quantity: 2,
          unit_price: 50000,
          tax_rate: 18,
          discount_percentage: 0,
          subtotal: 100000,
          tax_amount: 18000,
          total: 118000
        },
        {
          id: 'item-2',
          name: 'Service Exemple 2',
          description: 'Description du service',
          quantity: 1,
          unit_price: 150000,
          tax_rate: 18,
          discount_percentage: 10,
          subtotal: 135000,
          tax_amount: 24300,
          total: 159300
        }
      ];

      // Charger une facture exemple avec ses items (peu importe le statut)
      const { data: invoice, error: invoiceError } = await supabase
        .from('invoices')
        .select(`
          *,
          customer:customers(*)
        `)
        .eq('company_id', companyId)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      
      if (invoice) {
        const { data: items, error: itemsError } = await supabase
          .from('invoice_items')
          .select('*')
          .eq('invoice_id', invoice.id);
                setSampleInvoice({ ...invoice, items: items || [] });
      } else {
        // Créer une facture factice
        setSampleInvoice({
          id: 'mock-invoice',
          invoice_number: 'FA-2024-001',
          invoice_date: new Date().toISOString().split('T')[0],
          due_date: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
          status: 'pending',
          subtotal: 235000,
          tax_amount: 42300,
          total_amount: 277300,
          amount_paid: 0,
          amount_due: 277300,
          payment_status: 'pending',
          payment_terms: '30',
          notes: 'Merci pour votre confiance',
          customer: mockCustomer,
          items: mockItems
        });
      }

      // Charger un devis exemple avec ses items (peu importe le statut)
      const { data: quote, error: quoteError } = await supabase
        .from('quotes')
        .select(`
          *,
          customer:customers(*)
        `)
        .eq('company_id', companyId)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      
      if (quote) {
        const { data: items, error: itemsError } = await supabase
          .from('quote_items')
          .select('*')
          .eq('quote_id', quote.id);
                setSampleQuote({ ...quote, items: items || [] });
      } else {
        // Créer un devis factice
        setSampleQuote({
          id: 'mock-quote',
          quote_number: 'DV-2024-001',
          quote_date: new Date().toISOString().split('T')[0],
          valid_until: new Date(Date.now() + 15 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
          status: 'pending',
          subtotal: 235000,
          tax_amount: 42300,
          total_amount: 277300,
          payment_terms: '30',
          notes: 'Devis valable 15 jours',
          customer: mockCustomer,
          items: mockItems
        });
      }

      // Charger une commande exemple avec ses items (peu importe le statut)
      const { data: order, error: orderError } = await supabase
        .from('orders')
        .select(`
          *,
          customer:customers(*),
          supplier:suppliers(*)
        `)
        .eq('company_id', companyId)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      
      if (order) {
        const { data: items, error: itemsError } = await supabase
          .from('order_items')
          .select('*')
          .eq('order_id', order.id);
                setSampleOrder({ ...order, items: items || [] });
      } else {
        // Créer une commande factice
        setSampleOrder({
          id: 'mock-order',
          order_number: 'CMD-2024-001',
          order_date: new Date().toISOString().split('T')[0],
          delivery_date: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
          status: 'pending',
          subtotal: 235000,
          tax_amount: 42300,
          total_amount: 277300,
          order_type: 'customer',
          notes: 'Livraison sous 7 jours',
          customer: mockCustomer,
          items: mockItems
        });
      }

    } catch (error) {
          } finally {
      setLoading(false);
    }
  };

  const updateConfig = (section: keyof DocumentConfig, field: string, value: any) => {
    const newConfig = {
      ...localConfig,
      [documentType]: {
        ...localConfig[documentType],
        [section]: {
          ...localConfig[documentType][section],
          [field]: value
        }
      }
    };
    setLocalConfig(newConfig);
    onChange(newConfig);
  };

  const resetToDefaults = () => {
    setLocalConfig(defaultConfig);
    onChange(defaultConfig);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* Panneau de configuration à gauche */}
      <div className="space-y-4">
        <div className="bg-gradient-to-br from-blue-50 to-white rounded-xl border border-blue-100 p-4">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Sliders className="text-blue-600" size={20} />
              <h3 className="text-lg font-bold text-gray-900">Configuration visuelle PDF</h3>
            </div>
            <div className="flex gap-2">
              <button
                onClick={resetToDefaults}
                className="text-xs px-3 py-1.5 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors"
              >
                Réinitialiser
              </button>
              <button
                onClick={onSave}
                disabled={saving}
                className="text-xs px-4 py-1.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-gray-400 transition-colors flex items-center gap-2"
              >
                <Save size={14} />
                {saving ? 'Enregistrement...' : 'Enregistrer'}
              </button>
            </div>
          </div>

          {/* Sélecteur de type de document */}
          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 mb-2">Type de document</label>
            <div className="grid grid-cols-3 gap-2">
              <button
                onClick={() => setDocumentType('quote')}
                className={`px-4 py-3 rounded-lg text-sm font-medium transition-all ${
                  documentType === 'quote'
                    ? 'bg-blue-600 text-white shadow-lg scale-105'
                    : 'bg-white text-gray-700 hover:bg-gray-50 border border-gray-200'
                }`}
              >
                📄 Devis
              </button>
              <button
                onClick={() => setDocumentType('invoice')}
                className={`px-4 py-3 rounded-lg text-sm font-medium transition-all ${
                  documentType === 'invoice'
                    ? 'bg-blue-600 text-white shadow-lg scale-105'
                    : 'bg-white text-gray-700 hover:bg-gray-50 border border-gray-200'
                }`}
              >
                📑 Facture
              </button>
              <button
                onClick={() => setDocumentType('order')}
                className={`px-4 py-3 rounded-lg text-sm font-medium transition-all ${
                  documentType === 'order'
                    ? 'bg-blue-600 text-white shadow-lg scale-105'
                    : 'bg-white text-gray-700 hover:bg-gray-50 border border-gray-200'
                }`}
              >
                🛒 Commande
              </button>
            </div>
          </div>

          {/* Navigation par sections */}
          <div className="flex flex-wrap gap-2 mb-4">
            <button
              onClick={() => setActiveSection('margins')}
              className={`px-3 py-1.5 rounded-lg text-sm transition-colors ${
                activeSection === 'margins'
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              <Layout size={14} className="inline mr-1" />
              Marges
            </button>
            <button
              onClick={() => setActiveSection('spacing')}
              className={`px-3 py-1.5 rounded-lg text-sm transition-colors ${
                activeSection === 'spacing'
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              Espacements
            </button>
            <button
              onClick={() => setActiveSection('fonts')}
              className={`px-3 py-1.5 rounded-lg text-sm transition-colors ${
                activeSection === 'fonts'
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              <Type size={14} className="inline mr-1" />
              Polices
            </button>
            <button
              onClick={() => setActiveSection('columns')}
              className={`px-3 py-1.5 rounded-lg text-sm transition-colors ${
                activeSection === 'columns'
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              Colonnes
            </button>
            <button
              onClick={() => setActiveSection('lineWidths')}
              className={`px-3 py-1.5 rounded-lg text-sm transition-colors ${
                activeSection === 'lineWidths'
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              <Sliders size={14} className="inline mr-1" />
              Épaisseur lignes
            </button>
            <button
              onClick={() => setActiveSection('colors')}
              className={`px-3 py-1.5 rounded-lg text-sm transition-colors ${
                activeSection === 'colors'
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              <Palette size={14} className="inline mr-1" />
              Couleurs
            </button>
            <button
              onClick={() => setActiveSection('display')}
              className={`px-3 py-1.5 rounded-lg text-sm transition-colors ${
                activeSection === 'display'
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              <Eye size={14} className="inline mr-1" />
              Affichage
            </button>
            <button
              onClick={() => setActiveSection('stamp')}
              className={`px-3 py-1.5 rounded-lg text-sm transition-colors ${
                activeSection === 'stamp'
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              <FileText size={14} className="inline mr-1" />
              Cachet
            </button>
          </div>

          {/* Contenu de la section active */}
          <div className="bg-white rounded-lg border border-gray-200 p-4 space-y-4">
            {activeSection === 'margins' && (
              <>
                <h4 className="font-semibold text-gray-900 mb-3">Marges du document (mm)</h4>
                {Object.entries(currentDocConfig.margins).map(([key, value]) => (
                  <div key={key}>
                    <label className="block text-sm text-gray-700 mb-1 capitalize">
                      {key === 'top' ? 'Haut' : key === 'bottom' ? 'Bas' : key === 'left' ? 'Gauche' : 'Droite'}
                    </label>
                    <input
                      type="number"
                      value={value}
                      onChange={(e) => updateConfig('margins', key, Number(e.target.value))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                      min="0"
                      max="50"
                    />
                  </div>
                ))}
              </>
            )}

            {activeSection === 'spacing' && (
              <>
                <h4 className="font-semibold text-gray-900 mb-3">Espacements (mm)</h4>
                <div>
                  <label className="block text-sm text-gray-700 mb-1">En-tête vers contenu</label>
                  <input
                    type="number"
                    value={currentDocConfig.spacing.headerToContent}
                    onChange={(e) => updateConfig('spacing', 'headerToContent', Number(e.target.value))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    min="0"
                    max="30"
                  />
                </div>
                <div>
                  <label className="block text-sm text-gray-700 mb-1">Section articles</label>
                  <input
                    type="number"
                    value={currentDocConfig.spacing.itemsSection}
                    onChange={(e) => updateConfig('spacing', 'itemsSection', Number(e.target.value))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    min="0"
                    max="20"
                  />
                </div>
                <div>
                  <label className="block text-sm text-gray-700 mb-1">Entre les articles</label>
                  <input
                    type="number"
                    value={currentDocConfig.spacing.betweenItems}
                    onChange={(e) => updateConfig('spacing', 'betweenItems', Number(e.target.value))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    min="0"
                    max="15"
                  />
                </div>
                <div>
                  <label className="block text-sm text-gray-700 mb-1">Section totaux</label>
                  <input
                    type="number"
                    value={currentDocConfig.spacing.totalsSection}
                    onChange={(e) => updateConfig('spacing', 'totalsSection', Number(e.target.value))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    min="0"
                    max="20"
                  />
                </div>
              </>
            )}

            {activeSection === 'fonts' && (
              <>
                <h4 className="font-semibold text-gray-900 mb-3">Tailles de police (pt)</h4>
                <div className="grid grid-cols-2 gap-3">
                  {Object.entries(currentDocConfig.fonts).map(([key, value]) => (
                    <div key={key}>
                      <label className="block text-xs text-gray-700 mb-1">
                        {key === 'headerTitle' ? 'Titre en-tête' :
                         key === 'headerInfo' ? 'Info en-tête' :
                         key === 'sectionTitle' ? 'Titre section' :
                         key === 'itemContent' ? 'Contenu article' :
                         key === 'itemHeader' ? 'En-tête article' :
                         key === 'totalsLabel' ? 'Label totaux' :
                         key === 'totalsValue' ? 'Valeur totaux' : 'Pied de page'}
                      </label>
                      <input
                        type="number"
                        value={value}
                        onChange={(e) => updateConfig('fonts', key, Number(e.target.value))}
                        className="w-full px-2 py-1.5 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                        min="6"
                        max="24"
                      />
                    </div>
                  ))}
                </div>
              </>
            )}

            {activeSection === 'columns' && (
              <>
                <h4 className="font-semibold text-gray-900 mb-3">Largeurs des colonnes (mm)</h4>
                <div>
                  <label className="block text-sm text-gray-700 mb-1">Description</label>
                  <input
                    type="number"
                    value={currentDocConfig.columns.descriptionWidth}
                    onChange={(e) => updateConfig('columns', 'descriptionWidth', Number(e.target.value))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    min="50"
                    max="150"
                  />
                </div>
                <div>
                  <label className="block text-sm text-gray-700 mb-1">Quantité</label>
                  <input
                    type="number"
                    value={currentDocConfig.columns.quantityWidth}
                    onChange={(e) => updateConfig('columns', 'quantityWidth', Number(e.target.value))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    min="15"
                    max="40"
                  />
                </div>
                <div>
                  <label className="block text-sm text-gray-700 mb-1">Prix unitaire</label>
                  <input
                    type="number"
                    value={currentDocConfig.columns.unitPriceWidth}
                    onChange={(e) => updateConfig('columns', 'unitPriceWidth', Number(e.target.value))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    min="20"
                    max="50"
                  />
                </div>
                <div>
                  <label className="block text-sm text-gray-700 mb-1">Total</label>
                  <input
                    type="number"
                    value={currentDocConfig.columns.totalWidth}
                    onChange={(e) => updateConfig('columns', 'totalWidth', Number(e.target.value))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    min="20"
                    max="50"
                  />
                </div>
              </>
            )}

            {activeSection === 'lineWidths' && (
              <>
                <h4 className="font-semibold text-gray-900 mb-3">Épaisseur des lignes (mm)</h4>
                <div>
                  <label className="block text-sm text-gray-700 mb-1">
                    Lignes de séparation horizontales (entre articles)
                  </label>
                  <input
                    type="number"
                    step="0.05"
                    value={currentDocConfig.lineWidths.horizontalSeparator}
                    onChange={(e) => updateConfig('lineWidths', 'horizontalSeparator', Number(e.target.value))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    min="0"
                    max="2"
                  />
                  <p className="text-xs text-gray-500 mt-1">
                    Contrôle l'épaisseur des lignes entre les articles (valeur par défaut: 0.1)
                  </p>
                </div>
                <div>
                  <label className="block text-sm text-gray-700 mb-1">Bordures verticales des colonnes</label>
                  <input
                    type="number"
                    step="0.05"
                    value={currentDocConfig.lineWidths.verticalBorder}
                    onChange={(e) => updateConfig('lineWidths', 'verticalBorder', Number(e.target.value))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    min="0"
                    max="2"
                  />
                  <p className="text-xs text-gray-500 mt-1">
                    Contrôle l'épaisseur des bordures verticales (valeur par défaut: 0.1)
                  </p>
                </div>
                <div>
                  <label className="block text-sm text-gray-700 mb-1">Bordures de tableau</label>
                  <input
                    type="number"
                    step="0.05"
                    value={currentDocConfig.lineWidths.tableBorder}
                    onChange={(e) => updateConfig('lineWidths', 'tableBorder', Number(e.target.value))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    min="0"
                    max="2"
                  />
                  <p className="text-xs text-gray-500 mt-1">
                    Contrôle l'épaisseur des bordures du tableau et des encadrés (valeur par défaut: 0.3)
                  </p>
                </div>
                <div>
                  <label className="block text-sm text-gray-700 mb-1">Barre colorée de l'en-tête</label>
                  <input
                    type="number"
                    step="0.5"
                    value={currentDocConfig.lineWidths.headerBar}
                    onChange={(e) => updateConfig('lineWidths', 'headerBar', Number(e.target.value))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    min="0"
                    max="10"
                  />
                  <p className="text-xs text-gray-500 mt-1">
                    Contrôle l'épaisseur de la barre colorée en haut du document (valeur par défaut: 3)
                  </p>
                </div>

                <div className="border-t border-gray-200 my-4 pt-4">
                  <h4 className="font-semibold text-gray-900 mb-3">Position des lignes (mm)</h4>
                  <p className="text-sm text-gray-600 mb-3">
                    Contrôlez individuellement la position de chaque type de ligne
                  </p>
                  <div className="space-y-3">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Lignes entre les articles
                      </label>
                      <input
                        type="number"
                        step="0.1"
                        value={currentDocConfig.lineOffsets.itemSeparator}
                        onChange={(e) => updateConfig('lineOffsets', 'itemSeparator', Number(e.target.value))}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                        min="-5"
                        max="5"
                      />
                      <p className="text-xs text-gray-500 mt-1">
                        Ajuste uniquement les lignes de séparation entre chaque article (ex: entre "Email Pro 5 Go" et "Hébergement web")
                      </p>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Bordures du tableau principal
                      </label>
                      <input
                        type="number"
                        step="0.1"
                        value={currentDocConfig.lineOffsets.tableBorders}
                        onChange={(e) => updateConfig('lineOffsets', 'tableBorders', Number(e.target.value))}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                        min="-5"
                        max="5"
                      />
                      <p className="text-xs text-gray-500 mt-1">
                        Ajuste les bordures extérieures du tableau (haut et bas)
                      </p>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Ligne sous l'en-tête du tableau
                      </label>
                      <input
                        type="number"
                        step="0.1"
                        value={currentDocConfig.lineOffsets.headerLine}
                        onChange={(e) => updateConfig('lineOffsets', 'headerLine', Number(e.target.value))}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                        min="-5"
                        max="5"
                      />
                      <p className="text-xs text-gray-500 mt-1">
                        Ajuste la ligne sous l'en-tête (Description, Qté, P.U., etc.)
                      </p>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Ligne avant les totaux
                      </label>
                      <input
                        type="number"
                        step="0.1"
                        value={currentDocConfig.lineOffsets.totalsSeparator}
                        onChange={(e) => updateConfig('lineOffsets', 'totalsSeparator', Number(e.target.value))}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                        min="-5"
                        max="5"
                      />
                      <p className="text-xs text-gray-500 mt-1">
                        Ajuste la ligne de séparation avant la section Total/TVA
                      </p>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Bordures verticales (colonnes)
                      </label>
                      <input
                        type="number"
                        step="0.1"
                        value={currentDocConfig.lineOffsets.verticalBorder}
                        onChange={(e) => updateConfig('lineOffsets', 'verticalBorder', Number(e.target.value))}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                        min="-5"
                        max="5"
                      />
                      <p className="text-xs text-gray-500 mt-1">
                        Déplace les bordures verticales entre les colonnes (gauche/droite)
                      </p>
                    </div>
                  </div>
                </div>
              </>
            )}

            {activeSection === 'colors' && (
              <>
                <h4 className="font-semibold text-gray-900 mb-3">Couleurs</h4>
                {Object.entries(currentDocConfig.colors).map(([key, value]) => (
                  <div key={key}>
                    <label className="block text-sm text-gray-700 mb-1">
                      {key === 'primaryText' ? 'Texte principal' :
                       key === 'secondaryText' ? 'Texte secondaire' :
                       key === 'tableHeaderBg' ? 'Fond en-tête tableau' :
                       key === 'tableHeaderText' ? 'Texte en-tête tableau' :
                       key === 'tableBorder' ? 'Bordures tableau' : 'Ligne séparatrice'}
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="color"
                        value={value}
                        onChange={(e) => updateConfig('colors', key, e.target.value)}
                        className="h-10 w-16 border border-gray-300 rounded cursor-pointer"
                      />
                      <input
                        type="text"
                        value={value}
                        onChange={(e) => updateConfig('colors', key, e.target.value)}
                        className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 font-mono text-sm"
                      />
                    </div>
                  </div>
                ))}
              </>
            )}

            {activeSection === 'display' && (
              <>
                <h4 className="font-semibold text-gray-900 mb-3">Options d'affichage</h4>
                <div className="space-y-3">
                  {Object.entries(currentDocConfig.display).map(([key, value]) => (
                    <label key={key} className="flex items-center gap-3 p-2 hover:bg-gray-50 rounded-lg cursor-pointer">
                      <input
                        type="checkbox"
                        checked={value}
                        onChange={(e) => updateConfig('display', key, e.target.checked)}
                        className="w-4 h-4 text-blue-600 rounded focus:ring-2 focus:ring-blue-500"
                      />
                      <span className="text-sm text-gray-700">
                        {key === 'showLogo' ? 'Afficher le logo' :
                         key === 'showStamp' ? 'Afficher le cachet' :
                         key === 'showColoredBar' ? 'Afficher la barre colorée' :
                         key === 'tableBorders' ? 'Bordures de tableau' : 'Alterner les couleurs de lignes'}
                      </span>
                    </label>
                  ))}
                </div>
              </>
            )}

            {activeSection === 'stamp' && (
              <>
                <h4 className="font-semibold text-gray-900 mb-3">Configuration du cachet</h4>
                <div className="space-y-4">
                  {/* Dimensions */}
                  <div>
                    <h5 className="text-sm font-medium text-gray-700 mb-2">Dimensions</h5>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs text-gray-600 mb-1">Largeur (mm)</label>
                        <input
                          type="number"
                          value={currentDocConfig.stamp.width}
                          onChange={(e) => updateConfig('stamp', 'width', parseFloat(e.target.value))}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                          min="10"
                          max="100"
                          step="5"
                        />
                      </div>
                      <div>
                        <label className="block text-xs text-gray-600 mb-1">Hauteur (mm)</label>
                        <input
                          type="number"
                          value={currentDocConfig.stamp.height}
                          onChange={(e) => updateConfig('stamp', 'height', parseFloat(e.target.value))}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                          min="10"
                          max="100"
                          step="5"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Position horizontale */}
                  <div>
                    <label className="block text-xs text-gray-600 mb-2">Position horizontale</label>
                    <div className="grid grid-cols-3 gap-2">
                      {(['left', 'center', 'right'] as const).map((pos) => (
                        <button
                          key={pos}
                          onClick={() => updateConfig('stamp', 'positionX', pos)}
                          className={`px-3 py-2 rounded-lg text-sm transition-colors ${
                            currentDocConfig.stamp.positionX === pos
                              ? 'bg-blue-600 text-white'
                              : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                          }`}
                        >
                          {pos === 'left' ? 'Gauche' : pos === 'center' ? 'Centre' : 'Droite'}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Position verticale */}
                  <div>
                    <label className="block text-xs text-gray-600 mb-2">Position verticale</label>
                    <div className="grid grid-cols-3 gap-2">
                      {(['top', 'middle', 'bottom'] as const).map((pos) => (
                        <button
                          key={pos}
                          onClick={() => updateConfig('stamp', 'positionY', pos)}
                          className={`px-3 py-2 rounded-lg text-sm transition-colors ${
                            currentDocConfig.stamp.positionY === pos
                              ? 'bg-blue-600 text-white'
                              : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                          }`}
                        >
                          {pos === 'top' ? 'Haut' : pos === 'middle' ? 'Milieu' : 'Bas'}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Décalages */}
                  <div>
                    <h5 className="text-sm font-medium text-gray-700 mb-2">Décalages (ajustement fin)</h5>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs text-gray-600 mb-1">Horizontal (mm)</label>
                        <input
                          type="number"
                          value={currentDocConfig.stamp.offsetX}
                          onChange={(e) => updateConfig('stamp', 'offsetX', parseFloat(e.target.value))}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                          min="-100"
                          max="100"
                          step="1"
                        />
                      </div>
                      <div>
                        <label className="block text-xs text-gray-600 mb-1">Vertical (mm)</label>
                        <input
                          type="number"
                          value={currentDocConfig.stamp.offsetY}
                          onChange={(e) => updateConfig('stamp', 'offsetY', parseFloat(e.target.value))}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                          min="-100"
                          max="100"
                          step="1"
                        />
                      </div>
                    </div>
                    <p className="text-xs text-gray-500 mt-1">
                      Valeurs négatives déplacent vers la gauche/haut, positives vers la droite/bas
                    </p>
                  </div>

                  {/* Opacité */}
                  <div>
                    <label className="block text-xs text-gray-600 mb-1">Opacité</label>
                    <div className="flex items-center gap-3">
                      <input
                        type="range"
                        value={currentDocConfig.stamp.opacity * 100}
                        onChange={(e) => updateConfig('stamp', 'opacity', parseFloat(e.target.value) / 100)}
                        className="flex-1"
                        min="0"
                        max="100"
                        step="5"
                      />
                      <span className="text-sm text-gray-700 w-12 text-right">
                        {Math.round(currentDocConfig.stamp.opacity * 100)}%
                      </span>
                    </div>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Aperçu à droite */}
      <div className="bg-white rounded-xl border border-gray-200 p-4 sticky top-4 h-fit">
        <div className="flex items-center gap-2 mb-4">
          <FileText className="text-gray-600" size={20} />
          <h3 className="text-lg font-bold text-gray-900">Aperçu PDF</h3>
        </div>

        {/* Onglets de type de document */}
        <div className="flex gap-1 mb-4 bg-gray-100 p-1 rounded-lg">
          <button
            onClick={() => setPreviewTab('invoice')}
            className={`flex-1 px-4 py-2 rounded-md text-sm font-medium transition-colors ${
              previewTab === 'invoice'
                ? 'bg-white text-blue-600 shadow-sm'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            Facture
          </button>
          <button
            onClick={() => setPreviewTab('quote')}
            className={`flex-1 px-4 py-2 rounded-md text-sm font-medium transition-colors ${
              previewTab === 'quote'
                ? 'bg-white text-blue-600 shadow-sm'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            Devis
          </button>
          <button
            onClick={() => setPreviewTab('order')}
            className={`flex-1 px-4 py-2 rounded-md text-sm font-medium transition-colors ${
              previewTab === 'order'
                ? 'bg-white text-blue-600 shadow-sm'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            Bon de Commande
          </button>
        </div>

        <div className="bg-gray-100 rounded-lg p-4 overflow-auto" style={{ maxHeight: '800px' }}>
          {loading ? (
            <div className="flex items-center justify-center h-64">
              <Loader className="animate-spin text-blue-600" size={32} />
              <span className="ml-3 text-gray-600">Chargement des documents...</span>
            </div>
          ) : (
            <>
              {/* Obtenir le document à afficher selon l'onglet */}
              {(() => {
                const currentDoc = previewTab === 'invoice' ? sampleInvoice : previewTab === 'quote' ? sampleQuote : sampleOrder;
                const docType = previewTab === 'invoice' ? 'FACTURE' : previewTab === 'quote' ? 'DEVIS' : 'BON DE COMMANDE';

                if (!currentDoc) {
                  return (
                    <div className="text-center py-12 text-gray-500">
                      <FileText size={48} className="mx-auto mb-4 opacity-50" />
                      <p className="font-medium mb-2">Aucune {previewTab === 'invoice' ? 'facture' : previewTab === 'quote' ? 'devis' : 'commande'} trouvée</p>
                      <p className="text-sm">Créez {previewTab === 'invoice' ? 'une facture' : previewTab === 'quote' ? 'un devis' : 'une commande'} pour voir l'aperçu</p>
                    </div>
                  );
                }

                // Afficher le vrai PDF généré
                return (
                  <div className="bg-white rounded-lg shadow-lg mx-auto" style={{ width: '100%', height: '800px' }}>
                    {pdfPreviewUrl && !generatingPreview && !loading ? (
                      <iframe
                        src={pdfPreviewUrl}
                        className="w-full h-full border-0 rounded-lg"
                        title="Aperçu PDF"
                      />
                    ) : (
                      <div className="flex items-center justify-center h-full text-gray-500">
                        <div className="text-center">
                          <Loader className="animate-spin text-blue-600 mx-auto mb-4" size={48} />
                          <p>Génération de l'aperçu PDF...</p>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })()}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
