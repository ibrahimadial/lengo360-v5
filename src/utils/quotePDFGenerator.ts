import jsPDF from 'jspdf';
import { formatCurrency } from './formatCurrency';
import { PDFVisualConfig, defaultPDFConfig, mergePDFConfig, hexToRgb } from './pdfConfig';

interface QuotePDFParams {
  quote: any;
  companyInfo: any;
  companySettings: any;
  customerInfo: any;
  quoteItems: any[];
  logoUrl?: string;
  logoDimensions?: { width: number; height: number } | null;
  stampUrl?: string;
  stampDimensions?: { width: number; height: number } | null;
  invoiceFooterText?: string;
}

export function generateQuotePDF(params: QuotePDFParams): jsPDF {
  const {
    quote,
    companyInfo,
    companySettings,
    customerInfo,
    quoteItems,
    logoUrl,
    logoDimensions,
    stampUrl,
    stampDimensions,
    invoiceFooterText = 'By Lengo360'
  } = params;

  const doc = new jsPDF();
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();

  // Charger la configuration PDF visuelle pour les devis
  let pdfConfig = defaultPDFConfig.quote;
  if (companySettings?.pdf_config) {
    try {
      const config = typeof companySettings.pdf_config === 'string'
        ? JSON.parse(companySettings.pdf_config)
        : companySettings.pdf_config;

      // Si config est un PDFVisualConfig avec quote/invoice/order, extraire la partie devis
      let quoteConfig = config;
      if (config && config.quote) {
        quoteConfig = config.quote;
      }

      // Fusionner avec la configuration par défaut
      if (quoteConfig && quoteConfig.margins) {
        pdfConfig = {
          ...defaultPDFConfig.quote,
          ...quoteConfig,
          margins: { ...defaultPDFConfig.quote.margins, ...(quoteConfig.margins || {}) },
          spacing: { ...defaultPDFConfig.quote.spacing, ...(quoteConfig.spacing || {}) },
          fonts: { ...defaultPDFConfig.quote.fonts, ...(quoteConfig.fonts || {}) },
          columns: { ...defaultPDFConfig.quote.columns, ...(quoteConfig.columns || {}) },
          lineHeights: { ...defaultPDFConfig.quote.lineHeights, ...(quoteConfig.lineHeights || {}) },
          lineWidths: { ...defaultPDFConfig.quote.lineWidths, ...(quoteConfig.lineWidths || {}) },
          lineOffsets: { ...defaultPDFConfig.quote.lineOffsets, ...(quoteConfig.lineOffsets || {}) },
          colors: { ...defaultPDFConfig.quote.colors, ...(quoteConfig.colors || {}) },
          display: { ...defaultPDFConfig.quote.display, ...(quoteConfig.display || {}) },
          stamp: { ...defaultPDFConfig.quote.stamp, ...(quoteConfig.stamp || {}) }
        };
      }
    } catch (error) {
          }
  }

  let yPos = pdfConfig.margins.top;

  const headerColor = hexToRgb(companySettings?.pdf_header_color || '#FF7F00');
  const textColor = hexToRgb(pdfConfig.colors.primaryText);
  const secondaryColor = hexToRgb(pdfConfig.colors.secondaryText);

  // Configuration des colonnes du tableau
  const availableWidth = pageWidth - pdfConfig.margins.left - pdfConfig.margins.right;
  const tableConfig = {
    startX: pdfConfig.margins.left,
    endX: pageWidth - pdfConfig.margins.right,
    columns: [
      { key: 'description', label: 'Nom / Description', width: availableWidth * 0.46, align: 'left' as const },
      { key: 'quantity', label: 'Qté', width: availableWidth * 0.08, align: 'center' as const },
      { key: 'unit_price', label: 'Prix U. HT', width: availableWidth * 0.13, align: 'center' as const },
      { key: 'discount', label: 'Remise (%)', width: availableWidth * 0.11, align: 'center' as const },
      { key: 'vat', label: 'TVA (%)', width: availableWidth * 0.08, align: 'center' as const },
      { key: 'total', label: 'TTC', width: availableWidth * 0.14, align: 'right' as const }
    ]
  };

  // Calcul des positions X des colonnes
  const getColumnPositions = () => {
    const positions = [tableConfig.startX];
    let currentX = tableConfig.startX;
    tableConfig.columns.forEach((col) => {
      currentX += col.width;
      positions.push(currentX);
    });
    return positions;
  };

  const getColumnCenterX = (columnIndex: number) => {
    const positions = getColumnPositions();
    return (positions[columnIndex] + positions[columnIndex + 1]) / 2;
  };

  const columnPositions = getColumnPositions();

  // Barre colorée
  if (companySettings?.show_pdf_header_bar !== false) {
    doc.setDrawColor(headerColor.r, headerColor.g, headerColor.b);
    doc.setLineWidth(pdfConfig.lineWidths.headerBar);
    doc.line(pdfConfig.margins.left, pdfConfig.margins.top - 5, pdfConfig.margins.left + 55, pdfConfig.margins.top - 5);
  }

  // Logo ou nom entreprise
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

  // Numéro de devis en haut à droite
  doc.setFontSize(pdfConfig.fonts.sectionTitle + 5);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(textColor.r, textColor.g, textColor.b);
  doc.text(quote.quote_number, pageWidth - pdfConfig.margins.right, pdfConfig.margins.top, { align: 'right' });

  // Dates
  doc.setFontSize(pdfConfig.fonts.headerInfo);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(secondaryColor.r, secondaryColor.g, secondaryColor.b);
  let rightInfoYPos = pdfConfig.margins.top + 7;
  doc.text(`Date de proposition : ${new Date(quote.issue_date).toLocaleDateString('fr-FR')}`, pageWidth - pdfConfig.margins.right, rightInfoYPos, { align: 'right' });
  rightInfoYPos += 5;
  doc.text(`Date de fin de validité : ${new Date(quote.valid_until).toLocaleDateString('fr-FR')}`, pageWidth - pdfConfig.margins.right, rightInfoYPos, { align: 'right' });
  rightInfoYPos += 5;

  if (customerInfo?.client_code) {
    doc.text(`Code client : ${customerInfo.client_code}`, pageWidth - pdfConfig.margins.right, rightInfoYPos, { align: 'right' });
    rightInfoYPos += 5;
  }

  yPos = Math.max(yPos, rightInfoYPos + pdfConfig.spacing.headerToContent);

  // Boxes Émetteur et Adressé à
  const leftBoxX = pdfConfig.margins.left;
  const leftBoxWidth = 90;
  const rightBoxX = 110;
  const rightBoxWidth = 85;
  const boxHeight = 45;
  const cornerRadius = 2;

  doc.setFillColor(248, 248, 248);
  doc.roundedRect(leftBoxX, yPos, leftBoxWidth, boxHeight, cornerRadius, cornerRadius, 'F');
  doc.setDrawColor(230, 230, 230);
  doc.setLineWidth(pdfConfig.lineWidths.tableBorder);
  doc.roundedRect(leftBoxX, yPos, leftBoxWidth, boxHeight, cornerRadius, cornerRadius);
  doc.roundedRect(rightBoxX, yPos, rightBoxWidth, boxHeight, cornerRadius, cornerRadius);

  // Box Émetteur
  doc.setFontSize(pdfConfig.fonts.headerInfo);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(secondaryColor.r, secondaryColor.g, secondaryColor.b);
  doc.text('Émetteur', leftBoxX + 5, yPos + 6);

  let leftBoxYPos = yPos + 12;
  doc.setFontSize(pdfConfig.fonts.sectionTitle - 1);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(textColor.r, textColor.g, textColor.b);
  if (companyInfo?.name) {
    doc.text(companyInfo.name.toUpperCase(), leftBoxX + 5, leftBoxYPos);
    leftBoxYPos += 5;
  }

  doc.setFontSize(pdfConfig.fonts.itemContent - 1);
  doc.setTextColor(secondaryColor.r, secondaryColor.g, secondaryColor.b);

  const displayAddress = companySettings?.address || companyInfo?.address;
  if (displayAddress) {
    doc.setFont('helvetica', 'bold');
    doc.text('Adresse : ', leftBoxX + 5, leftBoxYPos);
    const addressWidth = doc.getTextWidth('Adresse : ');
    doc.setFont('helvetica', 'normal');
    const addressLines = doc.splitTextToSize(displayAddress, leftBoxWidth - 10 - addressWidth);
    doc.text(addressLines[0], leftBoxX + 5 + addressWidth, leftBoxYPos);
    leftBoxYPos += 4;
    for (let i = 1; i < addressLines.length; i++) {
      doc.text(addressLines[i], leftBoxX + 5, leftBoxYPos);
      leftBoxYPos += 4;
    }
  }

  const displayPhone = companySettings?.phone || companyInfo?.phone;
  if (displayPhone) {
    doc.setFont('helvetica', 'bold');
    doc.text('Tél.: ', leftBoxX + 5, leftBoxYPos);
    const phoneWidth = doc.getTextWidth('Tél.: ');
    doc.setFont('helvetica', 'normal');
    doc.text(displayPhone, leftBoxX + 5 + phoneWidth, leftBoxYPos);
    leftBoxYPos += 4;
  }

  const displayEmail = companySettings?.email || companyInfo?.email;
  if (displayEmail) {
    doc.setFont('helvetica', 'bold');
    doc.text('Email: ', leftBoxX + 5, leftBoxYPos);
    const emailWidth = doc.getTextWidth('Email: ');
    doc.setFont('helvetica', 'normal');
    doc.text(displayEmail, leftBoxX + 5 + emailWidth, leftBoxYPos);
    leftBoxYPos += 4;
  }

  const displayNIF = companyInfo?.tax_id;
  if (displayNIF && companySettings?.show_nif_on_pdf !== false) {
    doc.setFont('helvetica', 'bold');
    doc.text('NIF: ', leftBoxX + 5, leftBoxYPos);
    const nifWidth = doc.getTextWidth('NIF: ');
    doc.setFont('helvetica', 'normal');
    doc.text(displayNIF, leftBoxX + 5 + nifWidth, leftBoxYPos);
    leftBoxYPos += 4;
  }

  // Box Adressé à
  let rightBoxYPos = yPos + 6;
  doc.setFontSize(9);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(50, 50, 50);
  doc.text('Adressé à', rightBoxX + 5, rightBoxYPos);

  rightBoxYPos += 6;
  if (customerInfo) {
    doc.setFontSize(10);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(30, 30, 30);
    const customerName = customerInfo.company_name || customerInfo.name;
    doc.text(customerName.toUpperCase(), rightBoxX + 5, rightBoxYPos);
    rightBoxYPos += 5;

    doc.setFontSize(8);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(60, 60, 60);

    if (customerInfo.address) {
      doc.setFont('helvetica', 'bold');
      doc.text('Adresse : ', rightBoxX + 5, rightBoxYPos);
      const addrWidth = doc.getTextWidth('Adresse : ');
      doc.setFont('helvetica', 'normal');
      const addrLines = doc.splitTextToSize(customerInfo.address, rightBoxWidth - 10 - addrWidth);
      doc.text(addrLines, rightBoxX + 5 + addrWidth, rightBoxYPos);
      rightBoxYPos += addrLines.length * 4;
    }
    if (customerInfo.phone) {
      doc.setFont('helvetica', 'bold');
      doc.text('Tél. : ', rightBoxX + 5, rightBoxYPos);
      const phoneWidth = doc.getTextWidth('Tél. : ');
      doc.setFont('helvetica', 'normal');
      doc.text(customerInfo.phone, rightBoxX + 5 + phoneWidth, rightBoxYPos);
      rightBoxYPos += 4;
    }
    if (customerInfo.email) {
      doc.setFont('helvetica', 'bold');
      doc.text('Email : ', rightBoxX + 5, rightBoxYPos);
      const emailWidth = doc.getTextWidth('Email : ');
      doc.setFont('helvetica', 'normal');
      doc.text(customerInfo.email, rightBoxX + 5 + emailWidth, rightBoxYPos);
      rightBoxYPos += 4;
    }
  }

  yPos = yPos + boxHeight + pdfConfig.spacing.headerToContent;

  // Titre du devis si présent
  if (quote.title && quote.title !== `DEVIS | ${quote.quote_number}`) {
    doc.setFontSize(10);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(30, 30, 30);
    const titleLines = doc.splitTextToSize(quote.title, pageWidth - 30);
    doc.text(titleLines, 15, yPos);
    yPos += titleLines.length * 5 + 5;
  }

  // Packs
  const packNames = [...new Set(
    quoteItems
      .filter((item: any) => item.parent_product_name)
      .map((item: any) => item.parent_product_name)
  )];

  if (packNames.length > 0) {
    doc.setFontSize(11);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(30, 30, 30);

    if (packNames.length === 1) {
      doc.text(packNames[0], 15, yPos);
    } else if (packNames.length > 1) {
      doc.text(`${packNames.length} Forfaits`, 15, yPos);
    }
  }

  // Devise
  doc.setFontSize(8);
  doc.setFont('helvetica', 'italic');
  doc.setTextColor(100, 100, 100);
  doc.text('Montants exprimés en Francs Guinéen', tableConfig.endX, yPos, { align: 'right' });
  yPos += 6;

  // En-tête du tableau
  doc.setFillColor(250, 250, 250);
  doc.rect(tableConfig.startX, yPos, tableConfig.endX - tableConfig.startX, 8, 'F');

  doc.setFontSize(8);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(50, 50, 50);

  tableConfig.columns.forEach((col, index) => {
    const xPos = col.align === 'left'
      ? columnPositions[index] + 3
      : col.align === 'right'
      ? columnPositions[index + 1] - 7
      : getColumnCenterX(index);

    doc.text(col.label, xPos, yPos + 5, { align: col.align });
  });

  yPos += pdfConfig.lineHeights.headerRow;

  if (pdfConfig.display.tableBorders) {
    const borderColor = hexToRgb(pdfConfig.colors.tableBorder);
    doc.setDrawColor(borderColor.r, borderColor.g, borderColor.b);
    doc.setLineWidth(pdfConfig.lineWidths.horizontalSeparator);
    doc.line(tableConfig.startX, yPos + pdfConfig.lineOffsets.headerLine, tableConfig.endX, yPos + pdfConfig.lineOffsets.headerLine);
  }

  const tableStartY = yPos;
  yPos += pdfConfig.spacing.betweenItems + 4;

  doc.setFont('helvetica', 'normal');
  doc.setTextColor(textColor.r, textColor.g, textColor.b);

  const formatAmount = (amount: number) => {
    return amount.toLocaleString('fr-FR', { minimumFractionDigits: 0, maximumFractionDigits: 0 }).replace(/\s/g, ' ');
  };

  // Items du devis
  if (quoteItems && quoteItems.length > 0) {
    quoteItems.forEach((item: any, itemIndex: number) => {
      if (yPos > 250) {
        doc.addPage();
        yPos = 20;
      }

      const nameText = item.name || '';
      const description = item.description || '';
      const fullText = description ? `${nameText}\n${description}` : nameText;

      const textIndent = columnPositions[0] + 3;
      const descriptionWidth = tableConfig.columns[0].width - 6;
      const lines = doc.splitTextToSize(fullText, descriptionWidth);

      const discount = item.discount_rate || 0;
      const vat = item.tax_rate || 0;
      const subtotal = (item.quantity || 0) * (item.unit_price || 0);
      const afterDiscount = subtotal * (1 - discount / 100);
      const ttc = afterDiscount * (1 + vat / 100);

      lines.forEach((line: string, index: number) => {
        doc.setFontSize(pdfConfig.fonts.itemContent);
        if (index === 0) {
          doc.setFont('helvetica', 'bold');
        } else {
          doc.setFont('helvetica', 'normal');
        }
        doc.text(line, textIndent, yPos);

        if (index === 0) {
          doc.setFont('helvetica', 'normal');
          doc.text(item.quantity?.toString() || '0', getColumnCenterX(1), yPos, { align: 'center' });
          doc.text(formatAmount(item.unit_price || 0), getColumnCenterX(2), yPos, { align: 'center' });
          doc.text((discount || 0).toString(), getColumnCenterX(3), yPos, { align: 'center' });
          doc.text((vat || 0).toString(), getColumnCenterX(4), yPos, { align: 'center' });
          doc.text(formatAmount(ttc), columnPositions[6] - 7, yPos, { align: 'right' });
        }
        yPos += pdfConfig.lineHeights.itemRow / 2;
      });

      yPos += pdfConfig.spacing.betweenItems + 2;

      if (itemIndex < quoteItems.length - 1) {
        doc.setDrawColor(200, 200, 200);
        doc.setLineWidth(pdfConfig.lineWidths.horizontalSeparator);
        doc.line(tableConfig.startX, yPos + pdfConfig.lineOffsets.itemSeparator, tableConfig.endX, yPos + pdfConfig.lineOffsets.itemSeparator);
        yPos += 1;
      }
    });
  }

  yPos += 5;
  const tableEndY = yPos;
  doc.setDrawColor(200, 200, 200);
  doc.setLineWidth(pdfConfig.lineWidths.horizontalSeparator);
  doc.line(tableConfig.startX, yPos + pdfConfig.lineOffsets.tableBorders, tableConfig.endX, yPos + pdfConfig.lineOffsets.tableBorders);

  columnPositions.forEach((x) => {
    doc.line(x, tableStartY, x, tableEndY);
  });
  yPos += 0.3;

  // Vérifier s'il reste assez d'espace pour totaux + conditions + cachet (~75mm)
  // Si pas assez d'espace, passer à la page suivante
  const spaceNeeded = 75; // Espace nécessaire pour totaux, conditions générales et cachet
  if (yPos + spaceNeeded > pageHeight - pdfConfig.margins.bottom) {
    doc.addPage();
    yPos = pdfConfig.margins.top + 10;
  }

  // Totaux
  const totalHT = (quoteItems || []).reduce((sum: number, item: any) => {
    const subtotal = (item.quantity || 0) * (item.unit_price || 0);
    return sum + subtotal;
  }, 0);
  const totalDiscount = (quoteItems || []).reduce((sum: number, item: any) => {
    const subtotal = (item.quantity || 0) * (item.unit_price || 0);
    return sum + (subtotal * (item.discount_rate || 0) / 100);
  }, 0);
  const totalAfterDiscount = totalHT - totalDiscount;
  const totalVAT = (quoteItems || []).reduce((sum: number, item: any) => {
    const subtotal = (item.quantity || 0) * (item.unit_price || 0);
    const afterDiscount = subtotal * (1 - (item.discount_rate || 0) / 100);
    return sum + (afterDiscount * (item.tax_rate || 0) / 100);
  }, 0);
  const totalTTC = totalAfterDiscount + totalVAT;

  yPos += 10;

  doc.setFontSize(7.5);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(60, 60, 60);
  doc.text(`Conditions de règlement: ${quote.payment_terms || '30 jours'}`, 15, yPos);
  yPos += 4;
  doc.text(`Mode de règlement: ${quote.payment_method || 'Virement bancaire'}`, 15, yPos);

  yPos += 8;

  // Carte des totaux
  const cardX = pageWidth - 75;
  const cardY = yPos - 5;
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
  doc.setFontSize(pdfConfig.fonts.totalsValue);
  doc.setTextColor(textColor.r, textColor.g, textColor.b);
  doc.text('Total TTC:', cardX + 3, cardYPos);
  doc.text(formatAmount(totalTTC), cardX + cardWidth - 3, cardYPos, { align: 'right' });

  yPos = cardY + cardHeight + pdfConfig.spacing.totalsSection + 2;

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

      doc.setFontSize(pdfConfig.fonts.footer);
      doc.setFont('helvetica', 'italic');
      doc.setTextColor(60, 60, 60);
      const bonPourAccordY = stampY + stampPdfHeight + 4;
      doc.text('Mention "Bon pour Accord"', stampX + stampPdfWidth / 2, bonPourAccordY, { align: 'center' });
    } catch (error) {
          }
  }

  // Footer
  const footerY = pageHeight - pdfConfig.margins.bottom - 5;
  const separatorColor = hexToRgb(pdfConfig.colors.separatorLine);
  doc.setDrawColor(separatorColor.r, separatorColor.g, separatorColor.b);
  doc.setLineWidth(pdfConfig.lineWidths.tableBorder);
  doc.line(pdfConfig.margins.left, footerY + pdfConfig.lineOffsets.tableBorders, pageWidth - pdfConfig.margins.right, footerY + pdfConfig.lineOffsets.tableBorders);

  doc.setFontSize(pdfConfig.fonts.footer);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(secondaryColor.r, secondaryColor.g, secondaryColor.b);
  doc.text(invoiceFooterText, pdfConfig.margins.left, footerY + 6);

  return doc;
}
