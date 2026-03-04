import jsPDF from 'jspdf';
import { PDFVisualConfig, defaultPDFConfig, mergePDFConfig, hexToRgb } from './pdfConfig';

interface GenerateInvoicePDFOptions {
  invoice: any;
  companyInfo: any;
  companySettings: any;
  customerInfo: any;
  invoiceItems: any[];
  payments?: any[];
  paymentSchedules?: any[];
  logoUrl?: string;
  logoDimensions?: { width: number; height: number };
  stampUrl?: string;
  stampDimensions?: { width: number; height: number };
  invoiceFooterText?: string;
}

export const generateInvoicePDF = (options: GenerateInvoicePDFOptions): jsPDF => {
  const {
    invoice,
    companyInfo,
    companySettings,
    customerInfo,
    invoiceItems,
    payments = [],
    paymentSchedules = [],
    logoUrl,
    logoDimensions,
    stampUrl,
    stampDimensions,
    invoiceFooterText = 'By Lengo360'
  } = options;

  // Charger la configuration PDF visuelle pour les factures
  let pdfConfig = defaultPDFConfig.invoice;
  if (companySettings?.pdf_config) {
    try {
      const config = typeof companySettings.pdf_config === 'string'
        ? JSON.parse(companySettings.pdf_config)
        : companySettings.pdf_config;

      // Si config est un PDFVisualConfig avec quote/invoice/order, extraire la partie facture
      let invoiceConfig = config;
      if (config && config.invoice) {
        invoiceConfig = config.invoice;
      }

      // Fusionner avec la configuration par défaut
      if (invoiceConfig && invoiceConfig.margins) {
        pdfConfig = {
          ...defaultPDFConfig.invoice,
          ...invoiceConfig,
          margins: { ...defaultPDFConfig.invoice.margins, ...(invoiceConfig.margins || {}) },
          spacing: { ...defaultPDFConfig.invoice.spacing, ...(invoiceConfig.spacing || {}) },
          fonts: { ...defaultPDFConfig.invoice.fonts, ...(invoiceConfig.fonts || {}) },
          columns: { ...defaultPDFConfig.invoice.columns, ...(invoiceConfig.columns || {}) },
          lineHeights: { ...defaultPDFConfig.invoice.lineHeights, ...(invoiceConfig.lineHeights || {}) },
          lineWidths: { ...defaultPDFConfig.invoice.lineWidths, ...(invoiceConfig.lineWidths || {}) },
          lineOffsets: { ...defaultPDFConfig.invoice.lineOffsets, ...(invoiceConfig.lineOffsets || {}) },
          colors: { ...defaultPDFConfig.invoice.colors, ...(invoiceConfig.colors || {}) },
          display: { ...defaultPDFConfig.invoice.display, ...(invoiceConfig.display || {}) },
          stamp: { ...defaultPDFConfig.invoice.stamp, ...(invoiceConfig.stamp || {}) }
        };
      }
    } catch (error) {
          }
  }

  const doc = new jsPDF();
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  let yPos = pdfConfig.margins.top;

  const headerColor = hexToRgb(companySettings?.pdf_header_color || '#FF7F00');
  const textColor = hexToRgb(pdfConfig.colors.primaryText);
  const secondaryColor = hexToRgb(pdfConfig.colors.secondaryText);

  // Dessiner la barre colorée si l'option est activée
  if (companySettings?.show_pdf_header_bar !== false) {
    doc.setDrawColor(headerColor.r, headerColor.g, headerColor.b);
    doc.setLineWidth(pdfConfig.lineWidths.headerBar);
    doc.line(pdfConfig.margins.left, pdfConfig.margins.top - 5, pdfConfig.margins.left + 55, pdfConfig.margins.top - 5);
  }

  if (pdfConfig.display.showLogo && logoUrl && logoDimensions) {
    try {
      const maxWidth = 50;
      const maxHeight = 25;
      const imgRatio = logoDimensions.width / logoDimensions.height;
      let pdfWidth = maxWidth;
      let pdfHeight = maxWidth / imgRatio;

      if (pdfHeight > maxHeight) {
        pdfHeight = maxHeight;
        pdfWidth = maxHeight * imgRatio;
      }

      doc.addImage(logoUrl, 'PNG', pdfConfig.margins.left, yPos + 2, pdfWidth, pdfHeight);
      yPos = yPos + 2 + pdfHeight + 5;
    } catch (error) {
    }
  } else if (companyInfo?.name) {
    doc.setFontSize(pdfConfig.fonts.headerTitle);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(textColor.r, textColor.g, textColor.b);
    const companyName = companyInfo.name.toUpperCase();
    doc.text(companyName, pdfConfig.margins.left, yPos);
    yPos += 8;

    if (companySettings?.slogan) {
      doc.setFontSize(pdfConfig.fonts.headerInfo);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(headerColor.r, headerColor.g, headerColor.b);
      doc.text(companySettings.slogan.toUpperCase(), pdfConfig.margins.left, yPos);
      yPos += pdfConfig.spacing.headerToContent;
    } else {
      yPos += 4;
    }
  } else {
    yPos += 5;
  }

  doc.setFontSize(pdfConfig.fonts.sectionTitle + 5);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(textColor.r, textColor.g, textColor.b);
  doc.text(invoice.invoice_number, pageWidth - pdfConfig.margins.right, pdfConfig.margins.top, { align: 'right' });

  doc.setFontSize(pdfConfig.fonts.headerInfo);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(secondaryColor.r, secondaryColor.g, secondaryColor.b);
  let rightInfoYPos = pdfConfig.margins.top + 7;
  doc.text(`Date d'émission : ${new Date(invoice.issue_date).toLocaleDateString('fr-FR')}`, pageWidth - pdfConfig.margins.right, rightInfoYPos, { align: 'right' });
  rightInfoYPos += 5;

  if (invoice.due_date) {
    doc.text(`Date d'échéance : ${new Date(invoice.due_date).toLocaleDateString('fr-FR')}`, pageWidth - 15, rightInfoYPos, { align: 'right' });
    rightInfoYPos += 5;
  }

  if (customerInfo?.client_code) {
    doc.text(`Code client : ${customerInfo.client_code}`, pageWidth - 15, rightInfoYPos, { align: 'right' });
    rightInfoYPos += 5;
  }

  if (invoice.quote?.quote_number) {
    doc.text(`Référence devis : ${invoice.quote.quote_number}`, pageWidth - 15, rightInfoYPos, { align: 'right' });
    rightInfoYPos += 5;
  }

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'draft': return 'BROUILLON';
      case 'sent': return 'ENVOYÉE';
      case 'validated': return 'VALIDÉE';
      case 'paid': return 'PAYÉE';
      case 'partially_paid': return 'PAIEMENT PARTIEL';
      case 'overdue': return 'EN RETARD';
      case 'cancelled': return 'ANNULÉE';
      default: return status.toUpperCase();
    }
  };

  const getStatusColor = (status: string): [number, number, number] => {
    switch (status) {
      case 'draft': return [156, 163, 175];
      case 'sent': return [59, 130, 246];
      case 'validated': return [75, 85, 99];
      case 'paid': return [34, 197, 94];
      case 'partially_paid': return [251, 146, 60];
      case 'overdue': return [239, 68, 68];
      case 'cancelled': return [107, 114, 128];
      default: return [107, 114, 128];
    }
  };

  yPos = Math.max(yPos, rightInfoYPos + 10);

  const leftBoxX = 15;
  const leftBoxWidth = 90;
  const rightBoxX = 110;
  const rightBoxWidth = 85;

  let leftYPos = yPos + 12;
  let leftContentHeight = 12;

  if (companyInfo?.name) {
    leftContentHeight += 5;
  }
  if (companyInfo?.address) {
    const addressLines = doc.splitTextToSize(companyInfo.address, leftBoxWidth - 10);
    leftContentHeight += addressLines.length * 3.5;
  }
  if (companyInfo?.phone) leftContentHeight += 3.5;
  if (companyInfo?.email) leftContentHeight += 3.5;
  if (companyInfo?.website) leftContentHeight += 3.5;

  let rightContentHeight = 12;
  if (customerInfo) {
    rightContentHeight += 5;
    if (customerInfo.legal_entity_type) rightContentHeight += 3.5;
    if (customerInfo.address) {
      const addrLines = doc.splitTextToSize(customerInfo.address, rightBoxWidth - 10);
      rightContentHeight += addrLines.length * 3.5;
    }
    if (customerInfo.city && customerInfo.postal_code) rightContentHeight += 3.5;
    if (customerInfo.country) rightContentHeight += 3.5;
    if (customerInfo.nif_code) rightContentHeight += 3.5;
    if (customerInfo.vat_number) rightContentHeight += 3.5;
    if (customerInfo.phone) rightContentHeight += 3.5;
    if (customerInfo.email) rightContentHeight += 3.5;
    if (customerInfo.website) rightContentHeight += 3.5;
  }

  const boxHeight = Math.max(leftContentHeight, rightContentHeight) + 3;

  doc.setFillColor(240, 240, 240);
  doc.roundedRect(leftBoxX, yPos, leftBoxWidth, boxHeight, 2, 2, 'F');
  doc.setDrawColor(230, 230, 230);
  doc.setLineWidth(pdfConfig.lineWidths.tableBorder);
  doc.roundedRect(leftBoxX, yPos, leftBoxWidth, boxHeight, 2, 2);
  doc.roundedRect(rightBoxX, yPos, rightBoxWidth, boxHeight, 2, 2);

  doc.setFontSize(9);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(50, 50, 50);
  doc.text('Émetteur', leftBoxX + 5, yPos + 6);

  leftYPos = yPos + 12;
  doc.setFontSize(10);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(30, 30, 30);
  if (companyInfo?.name) {
    doc.text(companyInfo.name.toUpperCase(), leftBoxX + 5, leftYPos);
    leftYPos += 5;
  }

  doc.setFontSize(7.5);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(60, 60, 60);
  if (companyInfo?.address) {
    const addressLines = doc.splitTextToSize(companyInfo.address, leftBoxWidth - 10);
    doc.text(addressLines, leftBoxX + 5, leftYPos);
    leftYPos += addressLines.length * 3.5;
  }

  if (companyInfo?.phone) {
    doc.setFont('helvetica', 'bold');
    doc.text('Tél.: ', leftBoxX + 5, leftYPos);
    doc.setFont('helvetica', 'normal');
    doc.text(companyInfo.phone, leftBoxX + 5 + doc.getTextWidth('Tél.: '), leftYPos);
    leftYPos += 3.5;
  }
  if (companyInfo?.email) {
    doc.setFont('helvetica', 'bold');
    doc.text('Email: ', leftBoxX + 5, leftYPos);
    doc.setFont('helvetica', 'normal');
    doc.text(companyInfo.email, leftBoxX + 5 + doc.getTextWidth('Email: '), leftYPos);
    leftYPos += 3.5;
  }
  if (companyInfo?.tax_id && companySettings?.show_nif_on_pdf !== false) {
    doc.setFont('helvetica', 'bold');
    doc.text('NIF: ', leftBoxX + 5, leftYPos);
    doc.setFont('helvetica', 'normal');
    doc.text(companyInfo.tax_id, leftBoxX + 5 + doc.getTextWidth('NIF: '), leftYPos);
    leftYPos += 3.5;
  }
  if (companyInfo?.vat_number && companySettings?.show_vat_on_pdf !== false) {
    doc.setFont('helvetica', 'bold');
    doc.text('TVA: ', leftBoxX + 5, leftYPos);
    doc.setFont('helvetica', 'normal');
    doc.text(companyInfo.vat_number, leftBoxX + 5 + doc.getTextWidth('TVA: '), leftYPos);
    leftYPos += 3.5;
  }
  if (companyInfo?.website && companySettings?.show_website_on_pdf !== false) {
    doc.setFont('helvetica', 'bold');
    doc.text('Web: ', leftBoxX + 5, leftYPos);
    doc.setFont('helvetica', 'normal');
    doc.text(companyInfo.website, leftBoxX + 5 + doc.getTextWidth('Web: '), leftYPos);
    leftYPos += 3.5;
  }

  let rightYPos = yPos + 6;
  doc.setFontSize(9);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(50, 50, 50);
  doc.text('Facturer à', rightBoxX + 5, rightYPos);

  rightYPos += 6;
  if (customerInfo) {
    doc.setFontSize(10);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(30, 30, 30);
    const customerName = customerInfo.company_name || customerInfo.name;
    doc.text(customerName.toUpperCase(), rightBoxX + 5, rightYPos);
    rightYPos += 5;

    doc.setFontSize(7.5);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(60, 60, 60);

    if (customerInfo.legal_entity_type) {
      doc.setFont('helvetica', 'bold');
      doc.text('Type d\'entité légale : ', rightBoxX + 5, rightYPos);
      const typeWidth = doc.getTextWidth('Type d\'entité légale : ');
      doc.setFont('helvetica', 'normal');
      doc.text(customerInfo.legal_entity_type, rightBoxX + 5 + typeWidth, rightYPos);
      rightYPos += 3.5;
    }

    if (customerInfo.address) {
      doc.setFont('helvetica', 'bold');
      doc.text('Adresse : ', rightBoxX + 5, rightYPos);
      const addrWidth = doc.getTextWidth('Adresse : ');
      doc.setFont('helvetica', 'normal');
      const addrLines = doc.splitTextToSize(customerInfo.address, rightBoxWidth - 10 - addrWidth);
      doc.text(addrLines, rightBoxX + 5 + addrWidth, rightYPos);
      rightYPos += addrLines.length * 3.5;
    }
    if (customerInfo.po_box) {
      doc.setFont('helvetica', 'normal');
      doc.text(customerInfo.po_box, rightBoxX + 5, rightYPos);
      rightYPos += 3.5;
    }
    if (customerInfo.city && customerInfo.postal_code) {
      doc.text(`${customerInfo.postal_code} ${customerInfo.city}`, rightBoxX + 5, rightYPos);
      rightYPos += 3.5;
    }
    if (customerInfo.country) {
      doc.text(customerInfo.country, rightBoxX + 5, rightYPos);
      rightYPos += 3.5;
    }
    if (customerInfo.nif_code) {
      doc.setFont('helvetica', 'bold');
      doc.text('NIF : ', rightBoxX + 5, rightYPos);
      const nifWidth = doc.getTextWidth('NIF : ');
      doc.setFont('helvetica', 'normal');
      doc.text(customerInfo.nif_code, rightBoxX + 5 + nifWidth, rightYPos);
      rightYPos += 3.5;
    }
    if (customerInfo.vat_number) {
      doc.setFont('helvetica', 'bold');
      doc.text('TVA : ', rightBoxX + 5, rightYPos);
      const vatWidth = doc.getTextWidth('TVA : ');
      doc.setFont('helvetica', 'normal');
      doc.text(customerInfo.vat_number, rightBoxX + 5 + vatWidth, rightYPos);
      rightYPos += 3.5;
    }
    if (customerInfo.phone) {
      doc.setFont('helvetica', 'bold');
      doc.text('Tél. : ', rightBoxX + 5, rightYPos);
      const phoneWidth = doc.getTextWidth('Tél. : ');
      doc.setFont('helvetica', 'normal');
      doc.text(customerInfo.phone, rightBoxX + 5 + phoneWidth, rightYPos);
      rightYPos += 3.5;
    }
    if (customerInfo.email) {
      doc.setFont('helvetica', 'bold');
      doc.text('Email : ', rightBoxX + 5, rightYPos);
      const emailWidth = doc.getTextWidth('Email : ');
      doc.setFont('helvetica', 'normal');
      doc.text(customerInfo.email, rightBoxX + 5 + emailWidth, rightYPos);
      rightYPos += 3.5;
    }
    if (customerInfo.website) {
      doc.setFont('helvetica', 'bold');
      doc.text('Web : ', rightBoxX + 5, rightYPos);
      const webWidth = doc.getTextWidth('Web : ');
      doc.setFont('helvetica', 'normal');
      doc.text(customerInfo.website, rightBoxX + 5 + webWidth, rightYPos);
      rightYPos += 3.5;
    }
  }

  yPos = yPos + boxHeight + 5;

  const statusLabel = getStatusLabel(invoice.status);
  const statusColor = getStatusColor(invoice.status);
  const statusBoxWidth = 45;
  const statusBoxHeight = 8;
  const statusBoxX = pageWidth - 15 - statusBoxWidth;

  doc.setFillColor(statusColor[0], statusColor[1], statusColor[2]);
  doc.roundedRect(statusBoxX, yPos, statusBoxWidth, statusBoxHeight, 1.5, 1.5, 'F');

  doc.setFontSize(9);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(255, 255, 255);
  doc.text(`STATUT: ${statusLabel}`, statusBoxX + statusBoxWidth / 2, yPos + 5.5, { align: 'center' });

  doc.setFontSize(8);
  doc.setTextColor(100, 100, 100);
  doc.text('Montants exprimés en Francs Guinéen', 15, yPos + 4);
  yPos += statusBoxHeight + 2;

  // Configuration automatique du tableau avec calcul des positions
  // Largeur totale disponible : 180mm (210mm - 30mm de marges)
  // Proportions : Description(48) + Qté(8) + PrixU(14) + Remise(11) + TVA(8) + TTC(15) = 104 parts
  const tableConfig = {
    startX: 15,
    endX: pageWidth - 15,
    columns: [
      { key: 'description', label: 'Nom / Description', width: 83, align: 'left' as const },   // 46%
      { key: 'quantity', label: 'Qté', width: 14, align: 'center' as const },                  // 8%
      { key: 'unit_price', label: 'Prix U. HT', width: 24, align: 'center' as const },         // 13%
      { key: 'discount', label: 'Remise (%)', width: 19, align: 'center' as const },           // 11%
      { key: 'vat', label: 'TVA (%)', width: 14, align: 'center' as const },                   // 8%
      { key: 'total', label: 'TTC', width: 26, align: 'right' as const }                       // 14%
    ]
  };

  // Calcul automatique des positions X des colonnes
  const getColumnPositions = () => {
    const positions = [tableConfig.startX];
    let currentX = tableConfig.startX;

    tableConfig.columns.forEach((col) => {
      currentX += col.width;
      positions.push(currentX);
    });

    return positions;
  };

  // Obtenir le centre X d'une colonne
  const getColumnCenterX = (columnIndex: number) => {
    const positions = columnPositions;
    return (positions[columnIndex] + positions[columnIndex + 1]) / 2;
  };

  const columnPositions = getColumnPositions();

  doc.setFillColor(250, 250, 250);
  doc.rect(tableConfig.startX, yPos, tableConfig.endX - tableConfig.startX, 8, 'F');

  doc.setFontSize(8);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(50, 50, 50);

  // Dessiner les en-têtes avec calcul automatique
  tableConfig.columns.forEach((col, index) => {
    const xPos = col.align === 'left'
      ? columnPositions[index] + 3
      : col.align === 'right'
      ? columnPositions[index + 1] - 7
      : getColumnCenterX(index);

    doc.text(col.label, xPos, yPos + 5, { align: col.align });
  });

  yPos += 8;

  doc.setDrawColor(230, 230, 230);
  doc.setLineWidth(pdfConfig.lineWidths.tableBorder);
  doc.line(15, yPos + pdfConfig.lineOffsets.headerLine, pageWidth - 15, yPos + pdfConfig.lineOffsets.headerLine);
  yPos += 5;

  doc.setFont('helvetica', 'normal');
  doc.setTextColor(40, 40, 40);
  if (invoiceItems && invoiceItems.length > 0) {
    invoiceItems.forEach((item: any, itemIndex: number) => {
      if (yPos > 250) {
        doc.addPage();
        yPos = 20;
      }

      const nameText = item.name || '';
      const description = item.description || '';
      const fullText = description ? `${nameText}\n${description}` : nameText;
      const descriptionWidth = tableConfig.columns[0].width - 6;
      const lines = doc.splitTextToSize(fullText, descriptionWidth);

      const discount = item.discount_rate || 0;
      const vat = item.tax_rate || 0;
      const subtotal = (item.quantity || 0) * (item.unit_price || 0);
      const afterDiscount = subtotal * (1 - discount / 100);
      const ttc = afterDiscount * (1 + vat / 100);

      // Calculer la hauteur totale de l'item et la position centrée
      const startYPos = yPos;
      const totalItemHeight = lines.length * 4;
      const centeredYPos = startYPos + (totalItemHeight / 2);

      lines.forEach((line: string, index: number) => {
        doc.setFontSize(7.5);
        if (index === 0) {
          doc.setFont('helvetica', 'bold');
        } else {
          doc.setFont('helvetica', 'normal');
        }
        doc.text(line, columnPositions[0] + 3, yPos);

        if (index === 0) {
          doc.setFont('helvetica', 'normal');
          const formatAmount = (amount: number) => {
            return amount.toLocaleString('fr-FR', { minimumFractionDigits: 0, maximumFractionDigits: 0 }).replace(/\s/g, ' ');
          };
          // Tous les montants centrés verticalement avec calcul automatique
          doc.text(item.quantity?.toString() || '0', getColumnCenterX(1), centeredYPos, { align: 'center' });
          doc.text(formatAmount(item.unit_price || 0), getColumnCenterX(2), centeredYPos, { align: 'center' });
          doc.text((discount || 0).toString(), getColumnCenterX(3), centeredYPos, { align: 'center' });
          doc.text((vat || 0).toString(), getColumnCenterX(4), centeredYPos, { align: 'center' });
          doc.text(formatAmount(ttc), columnPositions[6] - 7, centeredYPos, { align: 'right' });
        }
        yPos += 4;
      });

      yPos += 1.5;
    });
  }

  yPos += 5;
  doc.setDrawColor(230, 230, 230);
  doc.setLineWidth(pdfConfig.lineWidths.tableBorder);
  doc.line(15, yPos + pdfConfig.lineOffsets.tableBorders, pageWidth - 15, yPos + pdfConfig.lineOffsets.tableBorders);
  yPos += 0.3;

  // Vérifier s'il reste assez d'espace pour totaux + conditions + cachet (~75mm)
  // Si pas assez d'espace, passer à la page suivante
  const spaceNeeded = 75; // Espace nécessaire pour totaux, conditions générales et cachet
  if (yPos + spaceNeeded > pageHeight - pdfConfig.margins.bottom) {
    doc.addPage();
    yPos = pdfConfig.margins.top + 10;
  }

  const totalHT = (invoiceItems || []).reduce((sum: number, item: any) => {
    const subtotal = (item.quantity || 0) * (item.unit_price || 0);
    return sum + subtotal;
  }, 0);
  const totalDiscount = (invoiceItems || []).reduce((sum: number, item: any) => {
    const subtotal = (item.quantity || 0) * (item.unit_price || 0);
    return sum + (subtotal * (item.discount_rate || 0) / 100);
  }, 0);
  const totalAfterDiscount = totalHT - totalDiscount;
  const totalVAT = (invoiceItems || []).reduce((sum: number, item: any) => {
    const subtotal = (item.quantity || 0) * (item.unit_price || 0);
    const afterDiscount = subtotal * (1 - (item.discount_rate || 0) / 100);
    return sum + (afterDiscount * (item.tax_rate || 0) / 100);
  }, 0);
  const totalTTC = totalAfterDiscount + totalVAT;

  yPos += 10;

  const leftInfoStartY = yPos;
  doc.setFontSize(7.5);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(60, 60, 60);
  doc.text(`Conditions de règlement: ${invoice.payment_terms || '30 jours'}`, 15, yPos);
  yPos += 4;

  if (invoice.payment_type === 'installments' && paymentSchedules.length > 0) {
    doc.text(`Mode de règlement: Paiement échelonné (${paymentSchedules.length} échéances)`, 15, yPos);
    yPos += 4;
  } else {
    doc.text(`Mode de règlement: ${invoice.payment_method || 'Virement bancaire'}`, 15, yPos);
    yPos += 4;
  }

  if (companyInfo?.bank_name || companyInfo?.bank_account_number || companyInfo?.bank_iban) {
    doc.setFontSize(7);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(80, 80, 80);
    doc.text('Coordonnées bancaires pour virement:', 15, yPos);
    yPos += 4;

    doc.setFont('helvetica', 'normal');
    doc.setTextColor(60, 60, 60);
    if (companyInfo?.bank_name) {
      doc.text(`Banque: ${companyInfo.bank_name}`, 15, yPos);
      yPos += 3.5;
    }
    if (companyInfo?.bank_account_number) {
      doc.text(`Compte: ${companyInfo.bank_account_number}`, 15, yPos);
      yPos += 3.5;
    }
    if (companyInfo?.bank_iban) {
      doc.text(`IBAN: ${companyInfo.bank_iban}`, 15, yPos);
      yPos += 3.5;
    }
    if (companyInfo?.bank_swift) {
      doc.text(`SWIFT: ${companyInfo.bank_swift}`, 15, yPos);
      yPos += 3.5;
    }
  }

  const rightSectionY = leftInfoStartY - 5;

  const cardX = pageWidth - 75;
  const cardY = rightSectionY;
  const cardWidth = 60;
  const cardHeight = 28;

  doc.setFillColor(245, 245, 245);
  doc.roundedRect(cardX, cardY, cardWidth, cardHeight, 1, 1, 'F');
  doc.setDrawColor(230, 230, 230);
  doc.setLineWidth(pdfConfig.lineWidths.tableBorder);
  doc.roundedRect(cardX, cardY, cardWidth, cardHeight, 1, 1);

  let cardYPos = cardY + 5;
  doc.setFontSize(7.5);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(60, 60, 60);

  const formatAmount = (amount: number) => {
    return amount.toLocaleString('fr-FR', { minimumFractionDigits: 0, maximumFractionDigits: 0 }).replace(/\s/g, ' ');
  };

  doc.text('Sous-total HT:', cardX + 3, cardYPos);
  doc.text(formatAmount(totalHT), cardX + cardWidth - 3, cardYPos, { align: 'right' });
  cardYPos += 4.5;

  doc.text('Remise:', cardX + 3, cardYPos);
  doc.text(formatAmount(totalDiscount), cardX + cardWidth - 3, cardYPos, { align: 'right' });
  cardYPos += 4.5;

  doc.text('TVA:', cardX + 3, cardYPos);
  doc.text(formatAmount(totalVAT), cardX + cardWidth - 3, cardYPos, { align: 'right' });
  cardYPos += 4.5;

  doc.setDrawColor(200, 200, 200);
  doc.setLineWidth(pdfConfig.lineWidths.horizontalSeparator);
  doc.line(cardX + 3, cardYPos - 1 + pdfConfig.lineOffsets.totalsSeparator, cardX + cardWidth - 3, cardYPos - 1 + pdfConfig.lineOffsets.totalsSeparator);
  cardYPos += 3;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(30, 30, 30);
  doc.text('Total TTC:', cardX + 3, cardYPos);
  doc.text(formatAmount(totalTTC), cardX + cardWidth - 3, cardYPos, { align: 'right' });

  if (payments && payments.length > 0) {
    yPos += 4;

    doc.setFontSize(7);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(251, 146, 60);
    doc.text('Récapitulatif des paiements', 15, yPos);
    yPos += 4;

    const tableX = 15;
    const tableWidth = 110;
    const colWidths = [18, 25, 25, 42];
    const rowHeight = 5;
    const headerHeight = 5.5;

    doc.setFillColor(251, 146, 60);
    doc.rect(tableX, yPos, tableWidth, headerHeight, 'F');

    doc.setFontSize(6);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(255, 255, 255);
    let colX = tableX + 1.5;
    doc.text('Date', colX, yPos + 3.5);
    colX += colWidths[0];
    doc.text('Payé', colX, yPos + 3.5);
    colX += colWidths[1];
    doc.text('Reste', colX, yPos + 3.5);
    colX += colWidths[2];
    doc.text('Méthode', colX, yPos + 3.5);
    yPos += headerHeight;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6);

    let cumulativePaid = 0;
    const sortedPayments = [...payments].sort((a, b) =>
      new Date(a.payment_date).getTime() - new Date(b.payment_date).getTime()
    );

    sortedPayments.forEach((payment, index) => {
      cumulativePaid += parseFloat(payment.amount) || 0;
      const remaining = totalTTC - cumulativePaid;

      if (index % 2 === 0) {
        doc.setFillColor(255, 252, 245);
      } else {
        doc.setFillColor(255, 255, 255);
      }
      doc.rect(tableX, yPos, tableWidth, rowHeight, 'F');

      doc.setDrawColor(240, 240, 240);
      doc.setLineWidth(pdfConfig.lineWidths.horizontalSeparator);
      doc.line(tableX, yPos + pdfConfig.lineOffsets.itemSeparator, tableX + tableWidth, yPos + pdfConfig.lineOffsets.itemSeparator);

      doc.setTextColor(60, 60, 60);
      colX = tableX + 1.5;

      const paymentDate = new Date(payment.payment_date).toLocaleDateString('fr-FR', {
        day: '2-digit',
        month: '2-digit'
      });
      doc.text(paymentDate, colX, yPos + 3.5);

      colX += colWidths[0];
      doc.setTextColor(34, 197, 94);
      doc.setFont('helvetica', 'bold');
      doc.text(formatAmount(parseFloat(payment.amount)), colX, yPos + 3.5);

      colX += colWidths[1];
      doc.setTextColor(remaining > 0 ? 239 : 34, remaining > 0 ? 68 : 197, remaining > 0 ? 68 : 94);
      doc.text(formatAmount(remaining), colX, yPos + 3.5);

      colX += colWidths[2];
      doc.setTextColor(70, 70, 70);
      doc.setFont('helvetica', 'normal');
      let method = payment.payment_method || 'N/A';
      if (payment.payment_number) {
        method = `${method} N°${payment.payment_number}`;
      }
      const truncatedMethod = method.length > 25 ? method.substring(0, 23) + '..' : method;
      doc.text(truncatedMethod, colX, yPos + 3.5);

      yPos += rowHeight;
    });

    doc.setDrawColor(230, 230, 230);
    doc.setLineWidth(pdfConfig.lineWidths.tableBorder);
    doc.rect(tableX, yPos - (sortedPayments.length * rowHeight) - headerHeight, tableWidth, (sortedPayments.length * rowHeight) + headerHeight);

    yPos += 2;

    const totalPaid = payments.reduce((sum, p) => sum + (parseFloat(p.amount) || 0), 0);
    const finalRemaining = totalTTC - totalPaid;

    doc.setFillColor(248, 248, 248);
    doc.roundedRect(tableX, yPos, tableWidth, 6, 0.5, 0.5, 'F');
    doc.setDrawColor(220, 220, 220);
    doc.setLineWidth(pdfConfig.lineWidths.tableBorder);
    doc.roundedRect(tableX, yPos, tableWidth, 6, 0.5, 0.5);

    doc.setFontSize(6.5);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(60, 60, 60);
    doc.text('Total payé:', tableX + 2, yPos + 4);
    doc.setTextColor(34, 197, 94);
    doc.text(formatAmount(totalPaid), tableX + 22, yPos + 4);

    doc.setTextColor(60, 60, 60);
    doc.text('Reste:', tableX + 50, yPos + 4);
    doc.setTextColor(finalRemaining > 0 ? 239 : 34, finalRemaining > 0 ? 68 : 197, finalRemaining > 0 ? 68 : 94);
    doc.text(formatAmount(finalRemaining), tableX + tableWidth - 2, yPos + 4, { align: 'right' });

    yPos += 10;
  }

  yPos = Math.max(yPos, cardY + cardHeight + 5);

  if (invoice.payment_type === 'installments' && paymentSchedules.length > 0) {
    yPos += 4;

    doc.setFontSize(7);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(251, 146, 60);
    doc.text('Échéancier de paiement', 15, yPos);
    yPos += 4;

    const tableX = 15;
    const tableWidth = 95;
    const colWidths = [15, 28, 28, 24];
    const rowHeight = 5;
    const headerHeight = 5.5;

    doc.setFillColor(251, 146, 60);
    doc.rect(tableX, yPos, tableWidth, headerHeight, 'F');

    doc.setFontSize(6);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(255, 255, 255);
    let colX = tableX + 1.5;
    doc.text('#', colX, yPos + 3.5);
    colX += colWidths[0];
    doc.text('Date échéance', colX, yPos + 3.5);
    colX += colWidths[1];
    doc.text('Montant', colX, yPos + 3.5);
    colX += colWidths[2];
    doc.text('Statut', colX, yPos + 3.5);
    yPos += headerHeight;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6);

    paymentSchedules.forEach((schedule, index) => {
      if (index % 2 === 0) {
        doc.setFillColor(255, 252, 245);
      } else {
        doc.setFillColor(255, 255, 255);
      }
      doc.rect(tableX, yPos, tableWidth, rowHeight, 'F');

      doc.setDrawColor(240, 240, 240);
      doc.setLineWidth(pdfConfig.lineWidths.horizontalSeparator);
      doc.line(tableX, yPos + pdfConfig.lineOffsets.itemSeparator, tableX + tableWidth, yPos + pdfConfig.lineOffsets.itemSeparator);

      doc.setTextColor(60, 60, 60);
      colX = tableX + 1.5;

      doc.text(`${schedule.installment_number}`, colX, yPos + 3.5);

      colX += colWidths[0];
      const dueDate = new Date(schedule.due_date).toLocaleDateString('fr-FR', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric'
      });
      doc.text(dueDate, colX, yPos + 3.5);

      colX += colWidths[1];
      doc.setFont('helvetica', 'bold');
      doc.text(formatAmount(schedule.amount), colX, yPos + 3.5);

      colX += colWidths[2];
      doc.setFont('helvetica', 'normal');
      const statusText = schedule.status === 'paid' ? 'Payé' :
                        schedule.status === 'pending' ? 'En attente' :
                        'En retard';
      doc.setTextColor(
        schedule.status === 'paid' ? 34 : schedule.status === 'pending' ? 251 : 239,
        schedule.status === 'paid' ? 197 : schedule.status === 'pending' ? 146 : 68,
        schedule.status === 'paid' ? 94 : schedule.status === 'pending' ? 60 : 68
      );
      doc.text(statusText, colX, yPos + 3.5);

      yPos += rowHeight;
    });

    doc.setDrawColor(230, 230, 230);
    doc.setLineWidth(pdfConfig.lineWidths.tableBorder);
    doc.rect(tableX, yPos - (paymentSchedules.length * rowHeight) - headerHeight, tableWidth, (paymentSchedules.length * rowHeight) + headerHeight);

    yPos += 6;
  }

  if (companySettings?.sales_conditions) {
    yPos += 8;
    doc.setFontSize(7.5);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(30, 30, 30);
    doc.text('Conditions de vente:', 15, yPos);
    yPos += 2;

    const boxWidth = 90;
    const boxHeight = 25;
    doc.setDrawColor(230, 230, 230);
    doc.setLineWidth(pdfConfig.lineWidths.tableBorder);
    doc.rect(15, yPos, boxWidth, boxHeight);

    doc.setFontSize(6.5);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(60, 60, 60);
    const conditionsLines = doc.splitTextToSize(companySettings.sales_conditions, boxWidth - 4);
    doc.text(conditionsLines.slice(0, 5), 17, yPos + 4);
    yPos += boxHeight + 5;
  }

  // Cachet si activé
  if (pdfConfig.display.showStamp && stampUrl && stampDimensions) {
    try {
      const stampConfig = pdfConfig.stamp;

      // Utiliser les dimensions configurées
      const stampRatio = stampDimensions.width / stampDimensions.height;
      let stampPdfWidth = stampConfig.width;
      let stampPdfHeight = stampPdfWidth / stampRatio;

      // Si la hauteur dépasse celle configurée, ajuster
      if (stampPdfHeight > stampConfig.height) {
        stampPdfHeight = stampConfig.height;
        stampPdfWidth = stampPdfHeight * stampRatio;
      }

      // Calculer la position X selon la configuration
      let stampX: number;
      if (stampConfig.positionX === 'left') {
        stampX = pdfConfig.margins.left + stampConfig.offsetX;
      } else if (stampConfig.positionX === 'center') {
        stampX = (pageWidth - stampPdfWidth) / 2 + stampConfig.offsetX;
      } else { // right
        stampX = pageWidth - pdfConfig.margins.right - stampPdfWidth + stampConfig.offsetX;
      }

      // Calculer la position Y selon la configuration
      let stampY: number;
      if (stampConfig.positionY === 'top') {
        stampY = pdfConfig.margins.top + stampConfig.offsetY;
      } else if (stampConfig.positionY === 'middle') {
        stampY = (pageHeight - stampPdfHeight) / 2 + stampConfig.offsetY;
      } else { // bottom
        stampY = pageHeight - pdfConfig.margins.bottom - stampPdfHeight + stampConfig.offsetY;
      }

      // Appliquer l'opacité si supporté
      if (stampConfig.opacity < 1.0) {
        doc.saveGraphicsState();
        doc.setGState(new (doc as any).GState({ opacity: stampConfig.opacity }));
      }

      doc.addImage(stampUrl, 'PNG', stampX, stampY, stampPdfWidth, stampPdfHeight);

      // Restaurer l'opacité
      if (stampConfig.opacity < 1.0) {
        doc.restoreGraphicsState();
      }

      // Texte "Cachet de l'entreprise"
      doc.setFontSize(pdfConfig.fonts.footer);
      doc.setFont('helvetica', 'italic');
      doc.setTextColor(60, 60, 60);
      const cachetLabelY = stampY + stampPdfHeight + 4;
      doc.text('Cachet de l\'entreprise', stampX + stampPdfWidth / 2, cachetLabelY, { align: 'center' });
    } catch (error) {
          }
  }

  const footerY = pageHeight - 20;
  doc.setDrawColor(230, 230, 230);
  doc.setLineWidth(pdfConfig.lineWidths.tableBorder);
  doc.line(15, footerY + pdfConfig.lineOffsets.tableBorders, pageWidth - 15, footerY + pdfConfig.lineOffsets.tableBorders);

  doc.setFontSize(7.5);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(80, 80, 80);
  doc.text(invoiceFooterText, 15, footerY + 6);

  doc.setFontSize(6);
  doc.setTextColor(100, 100, 100);
  doc.text(`1 / 1`, pageWidth - 15, pageHeight - 10, { align: 'right' });

  return doc;
};
