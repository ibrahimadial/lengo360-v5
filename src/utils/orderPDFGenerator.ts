import jsPDF from 'jspdf';
import { PDFVisualConfig, defaultPDFConfig, mergePDFConfig, hexToRgb } from './pdfConfig';

interface GenerateOrderPDFOptions {
  order: any;
  companyInfo: any;
  companySettings: any;
  entityInfo: any;
  orderItems: any[];
  logoUrl?: string;
  logoDimensions?: { width: number; height: number };
  stampUrl?: string;
  stampDimensions?: { width: number; height: number };
}

const drawRoundedRect = (doc: jsPDF, x: number, y: number, width: number, height: number, radius: number) => {
  if (typeof (doc as any).roundedRect === 'function') {
    (doc as any).roundedRect(x, y, width, height, radius, radius, 'S');
  } else {
    doc.rect(x, y, width, height);
  }
};

export const generateOrderPDF = (options: GenerateOrderPDFOptions): jsPDF => {
  const {
    order,
    companyInfo,
    companySettings,
    entityInfo,
    orderItems,
    logoUrl,
    logoDimensions,
    stampUrl,
    stampDimensions
  } = options;

  // Charger la configuration PDF visuelle pour les commandes
  let pdfConfig = defaultPDFConfig.order;
  if (companySettings?.pdf_config) {
    try {
      const config = typeof companySettings.pdf_config === 'string'
        ? JSON.parse(companySettings.pdf_config)
        : companySettings.pdf_config;

      // Si config est un PDFVisualConfig avec quote/invoice/order, extraire la partie commande
      let orderConfig = config;
      if (config && config.order) {
        orderConfig = config.order;
      }

      // Fusionner avec la configuration par défaut
      if (orderConfig && orderConfig.margins) {
        pdfConfig = {
          ...defaultPDFConfig.order,
          ...orderConfig,
          margins: { ...defaultPDFConfig.order.margins, ...(orderConfig.margins || {}) },
          spacing: { ...defaultPDFConfig.order.spacing, ...(orderConfig.spacing || {}) },
          fonts: { ...defaultPDFConfig.order.fonts, ...(orderConfig.fonts || {}) },
          columns: { ...defaultPDFConfig.order.columns, ...(orderConfig.columns || {}) },
          lineHeights: { ...defaultPDFConfig.order.lineHeights, ...(orderConfig.lineHeights || {}) },
          lineWidths: { ...defaultPDFConfig.order.lineWidths, ...(orderConfig.lineWidths || {}) },
          lineOffsets: { ...defaultPDFConfig.order.lineOffsets, ...(orderConfig.lineOffsets || {}) },
          colors: { ...defaultPDFConfig.order.colors, ...(orderConfig.colors || {}) },
          display: { ...defaultPDFConfig.order.display, ...(orderConfig.display || {}) },
          stamp: { ...defaultPDFConfig.order.stamp, ...(orderConfig.stamp || {}) }
        };
      }
    } catch (error) {
          }
  }

  const doc = new jsPDF();
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  let yPos = pdfConfig.margins.top;

  const textColor = hexToRgb(pdfConfig.colors.primaryText);
  const secondaryColor = hexToRgb(pdfConfig.colors.secondaryText);

  // Le tableau doit s'étendre de leftColumnX à rightColumnX + boxWidth (alignement des cases entreprise/fournisseur)
  const leftMargin = 15;
  const tableStartX = leftMargin;
  const tableEndX = pageWidth - leftMargin; // S'étend jusqu'à la bordure droite
  const tableWidth = tableEndX - tableStartX;

  // Largeurs fixes des colonnes en proportion (table-layout: fixed - aucune colonne ne se redimensionne)
  // Proportions optimisées pour éviter le débordement: N°(20) + Description(240) + Qté(20) + P.U.(100) + TVA(90) + Total(100) = 570px
  const numColWidth = (tableWidth * 20) / 570;       // N° : 20px proportion (7mm)
  const descColWidth = (tableWidth * 240) / 570;     // Description : 240px proportion (76mm)
  const qtyColWidth = (tableWidth * 20) / 570;       // Qté : 20px proportion (7mm)
  const puColWidth = (tableWidth * 100) / 570;       // P.U. : 100px proportion (32mm)
  const tvaColWidth = (tableWidth * 90) / 570;       // TVA : 90px proportion (28mm)
  const totalColWidth = (tableWidth * 100) / 570;    // Total : 100px proportion (32mm)

  // Positions des lignes verticales (de gauche à droite - largeurs fixes)
  const col1Line = tableStartX + numColWidth;                          // Après N°
  const col2Line = col1Line + descColWidth;                            // Après Description
  const col3Line = col2Line + qtyColWidth;                             // Après Qté
  const col4Line = col3Line + puColWidth;                              // Après P.U.
  const col5Line = col4Line + tvaColWidth;                             // Après TVA
  const col6Line = tableEndX;                                          // Après Total (bordure droite du tableau)

  // Positions pour le texte (aligné à droite pour les montants avec marges de sécurité)
  const qtyX = col3Line - 3;      // Qté aligné à droite avec marge
  const puX = col4Line - 3;       // P.U. aligné à droite avec marge
  const tvaX = col5Line - 3;      // TVA aligné à droite avec marge
  const totalX = col6Line - 7;    // Total aligné à droite avec marge de sécurité

  const headerColor = hexToRgb(companySettings?.pdf_header_color || '#FF7F00');

  // Dessiner la barre colorée si l'option est activée
  if (companySettings?.show_pdf_header_bar !== false) {
    doc.setDrawColor(headerColor.r, headerColor.g, headerColor.b);
    doc.setLineWidth(pdfConfig.lineWidths.headerBar);
    doc.line(15, 10, 70, 10);
  }

  if (logoUrl && logoDimensions) {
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

      doc.addImage(logoUrl, 'PNG', 15, 12, pdfWidth, pdfHeight);
      yPos = 12 + pdfHeight + 5;
    } catch (error) {
          }
  } else if (companyInfo?.name) {
    doc.setFontSize(22);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(30, 30, 30);
    const companyName = companyInfo.name.toUpperCase();
    doc.text(companyName, 15, yPos);
    yPos += 8;

    if (companySettings?.slogan) {
      doc.setFontSize(9);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(headerColor.r, headerColor.g, headerColor.b);
      doc.text(companySettings.slogan.toUpperCase(), 15, yPos);
      yPos += 12;
    } else {
      yPos += 4;
    }
  } else {
    yPos += 5;
  }

  doc.setFontSize(18);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(30, 30, 30);
  // Afficher "BON DE COMMANDE" pour les commandes fournisseur, "BON DE COMMANDE CLIENT" pour les commandes client
  const orderTitle = (order.order_type === 'supplier' || order.order_type === 'purchase')
    ? 'BON DE COMMANDE'
    : 'BON DE COMMANDE CLIENT';
  doc.text(orderTitle, pageWidth - 15, 20, { align: 'right' });

  doc.setFontSize(14);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(80, 80, 80);
  doc.text(order.order_number, pageWidth - 15, 28, { align: 'right' });

  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  let rightInfoYPos = 35;
  doc.text(`Date de commande : ${new Date(order.order_date).toLocaleDateString('fr-FR')}`, pageWidth - 15, rightInfoYPos, { align: 'right' });

  if (order.expected_delivery_date) {
    rightInfoYPos += 5;
    doc.text(`Livraison prévue : ${new Date(order.expected_delivery_date).toLocaleDateString('fr-FR')}`, pageWidth - 15, rightInfoYPos, { align: 'right' });
  }

  rightInfoYPos += 5;
  const statusLabels: { [key: string]: string } = {
    'pending': 'En attente',
    'draft': 'Brouillon',
    'confirmed': 'Confirmée',
    'processing': 'En traitement',
    'shipped': 'Expédiée',
    'delivered': 'Livrée',
    'cancelled': 'Annulée',
    'archived': 'Archivée'
  };
  doc.text(`Statut : ${statusLabels[order.status] || order.status}`, pageWidth - 15, rightInfoYPos, { align: 'right' });

  yPos = Math.max(yPos, rightInfoYPos + 10);

  const leftColumnX = leftMargin;
  const rightColumnX = pageWidth / 2 + 5;
  const boxWidth = (pageWidth - 35) / 2;
  const startYPos = yPos;

  const companyLines = [];

  if (companyInfo?.name) {
    companyLines.push(companyInfo.name);
  }

  if (companyInfo?.address) {
    const addressLines = doc.splitTextToSize(companyInfo.address, boxWidth - 4);
    companyLines.push(...addressLines);
  }

  const cityLine = `${companyInfo?.city || ''} ${companyInfo?.postal_code || ''}`.trim();
  if (cityLine) {
    companyLines.push(cityLine);
  }

  if (companyInfo?.country) {
    companyLines.push(companyInfo.country);
  }

  if (companyInfo?.phone) {
    companyLines.push(`Tél: ${companyInfo.phone}`);
  }

  if (companyInfo?.email) {
    companyLines.push(`Email: ${companyInfo.email}`);
  }

  if (companySettings?.registration_number) {
    companyLines.push(`RCCM: ${companySettings.registration_number}`);
  }

  if (companySettings?.tax_id) {
    companyLines.push(`NIF: ${companySettings.tax_id}`);
  }

  const entityLines = [];

  if (entityInfo && Object.keys(entityInfo).length > 0) {
    const entityName = entityInfo.company_name || entityInfo.name;
    if (entityName && entityName.trim()) {
      entityLines.push(entityName);
    }

    if (entityInfo.contact_name && entityInfo.contact_name.trim()) {
      entityLines.push(`Contact: ${entityInfo.contact_name}`);
    }

    if (entityInfo.address && entityInfo.address.trim()) {
      const addressLines = doc.splitTextToSize(entityInfo.address, boxWidth - 4);
      entityLines.push(...addressLines);
    }

    const cityLine = `${entityInfo.city || ''} ${entityInfo.postal_code || ''}`.trim();
    if (cityLine) {
      entityLines.push(cityLine);
    }

    if (entityInfo.country && entityInfo.country.trim()) {
      entityLines.push(entityInfo.country);
    }

    const phone = entityInfo.phone || entityInfo.mobile;
    if (phone && phone.trim()) {
      entityLines.push(`Tél: ${phone}`);
    }

    if (entityInfo.email && entityInfo.email.trim()) {
      entityLines.push(`Email: ${entityInfo.email}`);
    }

    if (entityInfo.tax_id && entityInfo.tax_id.trim()) {
      entityLines.push(`NIF: ${entityInfo.tax_id}`);
    }
  }

  if (entityLines.length === 0) {
    entityLines.push('Aucune information disponible');
  }

  const maxLines = Math.max(companyLines.length, entityLines.length);
  const boxHeight = 8 + (maxLines * 5) + 5;

  doc.setDrawColor(200, 200, 200);
  doc.setLineWidth(pdfConfig.lineWidths.tableBorder);
  drawRoundedRect(doc, leftColumnX, startYPos, boxWidth, boxHeight, 3);
  drawRoundedRect(doc, rightColumnX, startYPos, boxWidth, boxHeight, 3);

  doc.setFontSize(10);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(30, 30, 30);
  yPos += 6;
  doc.text('ENTREPRISE', leftColumnX + 2, yPos);
  doc.text(order.order_type === 'supplier' ? 'FOURNISSEUR' : 'CLIENT', rightColumnX + 2, yPos);

  yPos += 6;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(60, 60, 60);

  for (let i = 0; i < maxLines; i++) {
    if (companyLines[i]) {
      doc.text(companyLines[i], leftColumnX + 2, yPos);
    }
    if (entityLines[i]) {
      doc.text(entityLines[i], rightColumnX + 2, yPos);
    }
    yPos += 5;
  }

  yPos = startYPos + boxHeight + 10;

  if (order.title) {
    doc.setFontSize(11);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(30, 30, 30);
    doc.text(`Objet : ${order.title}`, leftColumnX, yPos);
    yPos += 10;
  }

  // Afficher la devise utilisée
  const currency = order.currency || companyInfo?.currency || 'GNF';
  doc.setFontSize(8);
  doc.setFont('helvetica', 'italic');
  doc.setTextColor(100, 100, 100);
  doc.text(`Prix exprimé en ${currency}`, leftColumnX + 2, yPos);
  yPos += 6;

  const tableHeaderY = yPos;

  doc.setFillColor(headerColor.r, headerColor.g, headerColor.b);
  doc.rect(tableStartX, yPos, col6Line - tableStartX, 8, 'F');

  doc.setFontSize(9);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(255, 255, 255);

  // En-têtes de colonnes avec largeurs fixes
  doc.text('N°', tableStartX + (numColWidth / 2), yPos + 5, { align: 'center' });
  doc.text('Description', col1Line + 2, yPos + 5);
  doc.text('Qté', qtyX, yPos + 5, { align: 'right' });
  doc.text('P.U.', puX, yPos + 5, { align: 'right' });
  doc.text('TVA', tvaX, yPos + 5, { align: 'right' });
  doc.text('Total', totalX, yPos + 5, { align: 'right' });

  yPos += 12;

  // Position de départ du tableau pour les lignes verticales
  const tableStartY = yPos;

  doc.setFont('helvetica', 'normal');
  doc.setTextColor(60, 60, 60);

  orderItems.forEach((item, index) => {
    const maxDescWidth = col2Line - col1Line - 4;

    // Calculer la hauteur totale de l'item pour centrer verticalement les quantités
    const itemName = item.name || item.description || '';
    const nameLines = doc.splitTextToSize(itemName, maxDescWidth);
    let totalItemHeight = nameLines.length * 5; // Interligne 5mm

    if (item.description && item.description !== item.name) {
      doc.setFontSize(8);
      const descLines = doc.splitTextToSize(item.description, maxDescWidth);
      totalItemHeight += descLines.length * 5; // Interligne 5mm
      doc.setFontSize(9);
    }

    // Ajouter padding vertical (5mm en haut + 0.5mm en bas = 5.5mm total)
    totalItemHeight += 5.5;

    // Vérifier qu'il y a assez d'espace pour l'article entier AVANT de commencer à le dessiner
    if (yPos + totalItemHeight > pageHeight - 60) {
      doc.addPage();
      yPos = 20;
    }

    const startItemYPos = yPos;

    // Position Y centrée pour la quantité
    const centeredQtyY = startItemYPos + (totalItemHeight / 2) + 2;

    // Afficher le numéro de ligne (centré verticalement aussi)
    doc.setFont('helvetica', 'normal');
    doc.text((index + 1).toString(), tableStartX + (numColWidth / 2), centeredQtyY, { align: 'center' });

    // Ajouter padding top avant le texte (5mm)
    yPos += 5;

    // Dessiner le nom de l'item
    doc.setFont('helvetica', 'bold');
    nameLines.forEach((line: string) => {
      doc.text(line, col1Line + 2, yPos);
      yPos += 5; // Interligne 5mm
    });

    // Dessiner la description si différente du nom
    if (item.description && item.description !== item.name) {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      const descLines = doc.splitTextToSize(item.description, maxDescWidth);
      descLines.forEach((line: string) => {
        doc.text(line, col1Line + 2, yPos);
        yPos += 5; // Interligne 5mm
      });
      doc.setFontSize(9);
    }

    // Ajouter padding bottom après le texte (0.5mm)
    yPos += 0.5;

    const formatCurrency = (amount: number) => {
      return amount.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
    };

    // Afficher tous les montants alignés verticalement au centre
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(60, 60, 60);
    doc.setFontSize(8.5);
    doc.text(item.quantity.toString(), qtyX, centeredQtyY, { align: 'right' });
    doc.text(formatCurrency(item.unit_price), puX, centeredQtyY, { align: 'right' });
    doc.text(`${item.tax_rate || 0}%`, tvaX, centeredQtyY, { align: 'right' });
    doc.text(formatCurrency(item.total || item.amount), totalX, centeredQtyY, { align: 'right' });
    doc.setFontSize(9);

    // Espacement après chaque item (y compris le dernier)
    doc.setDrawColor(230, 230, 230);
    doc.setLineWidth(pdfConfig.lineWidths.horizontalSeparator);
    doc.line(tableStartX, yPos + pdfConfig.lineOffsets.itemSeparator, col6Line, yPos + pdfConfig.lineOffsets.itemSeparator);
  });

  if (yPos > pageHeight - 60) {
    doc.addPage();
    yPos = 20;
  }

  // Calculer la position finale du tableau (où sera la ligne horizontale du bas)
  const tableEndY = yPos;

  // Continuer après le tableau avec espace configurable
  yPos = tableEndY + pdfConfig.spacing.itemsSection;

  // Vérifier s'il reste assez d'espace pour totaux + conditions + cachet (~75mm)
  // Si pas assez d'espace, passer à la page suivante
  const spaceNeeded = 75; // Espace nécessaire pour totaux, conditions générales et cachet
  if (yPos + spaceNeeded > pageHeight - pdfConfig.margins.bottom) {
    doc.addPage();
    yPos = pdfConfig.margins.top + 10;
  }

  const formatCurrency = (amount: number) => {
    return amount.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  };

  // Section des totaux - alignement à droite avec encadré
  const totalsBoxX = pageWidth - 95;
  const totalsBoxWidth = 80;
  const labelX = totalsBoxX + 5;
  const valueX = totalsBoxX + totalsBoxWidth - 5;

  // Dessiner un encadré léger pour les totaux
  doc.setDrawColor(200, 200, 200);
  doc.setLineWidth(pdfConfig.lineWidths.horizontalSeparator);

  const totalsStartY = yPos;
  const lineSpacing = 7; // Espacement entre les lignes de totaux
  const topPadding = 5; // Padding en haut de l'encadré
  const bottomPadding = 3; // Padding en bas de l'encadré

  // Calculer la hauteur exacte en fonction du nombre de lignes
  let numberOfLines = 3; // Sous-total HT, TVA, TOTAL TTC
  if (order.discount_amount > 0) numberOfLines++;
  if (order.shipping_cost > 0) numberOfLines++;

  const totalsHeight = topPadding + (numberOfLines * lineSpacing) + bottomPadding;

  doc.rect(totalsBoxX, totalsStartY, totalsBoxWidth, totalsHeight);

  // Ajouter padding top
  yPos += topPadding;

  // Sous-total HT
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(pdfConfig.fonts.totalsLabel);
  doc.setTextColor(60, 60, 60);
  doc.text('Sous-total HT :', labelX, yPos);
  doc.setFontSize(pdfConfig.fonts.totalsValue);
  doc.text(`${formatCurrency(order.subtotal)} ${order.currency}`, valueX, yPos, { align: 'right' });
  yPos += lineSpacing;

  // Remise si applicable
  if (order.discount_amount > 0) {
    doc.setFontSize(pdfConfig.fonts.totalsLabel);
    doc.text('Remise :', labelX, yPos);
    doc.setFontSize(pdfConfig.fonts.totalsValue);
    doc.text(`-${formatCurrency(order.discount_amount)} ${order.currency}`, valueX, yPos, { align: 'right' });
    yPos += lineSpacing;
  }

  // TVA
  doc.setFontSize(pdfConfig.fonts.totalsLabel);
  doc.text('TVA :', labelX, yPos);
  doc.setFontSize(pdfConfig.fonts.totalsValue);
  doc.text(`${formatCurrency(order.tax_amount)} ${order.currency}`, valueX, yPos, { align: 'right' });
  yPos += lineSpacing;

  // Frais de livraison si applicable
  if (order.shipping_cost > 0) {
    doc.setFontSize(pdfConfig.fonts.totalsLabel);
    doc.text('Frais de livraison :', labelX, yPos);
    doc.setFontSize(pdfConfig.fonts.totalsValue);
    doc.text(`${formatCurrency(order.shipping_cost)} ${order.currency}`, valueX, yPos, { align: 'right' });
    yPos += lineSpacing;
  }

  // Total TTC (sans ligne de séparation pour simplifier)
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(pdfConfig.fonts.totalsLabel + 1);
  doc.setTextColor(0, 0, 0);
  doc.text('TOTAL TTC :', labelX, yPos);
  doc.setFontSize(pdfConfig.fonts.totalsValue + 1);
  doc.text(`${formatCurrency(order.total_amount)} ${order.currency}`, valueX, yPos, { align: 'right' });

  // Sortir de l'encadré avec un espace suffisant avant les notes/adresse
  yPos += bottomPadding + 15;
  doc.setTextColor(60, 60, 60); // Réinitialiser la couleur

  if (order.notes) {
    if (yPos > pageHeight - 40) {
      doc.addPage();
      yPos = 20;
    }
    doc.setFontSize(9);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(30, 30, 30);
    doc.text('Remarques :', leftColumnX, yPos);
    yPos += 5;

    doc.setFont('helvetica', 'normal');
    doc.setTextColor(60, 60, 60);
    const notesLines = doc.splitTextToSize(order.notes, pageWidth - 30);
    notesLines.forEach((line: string) => {
      if (yPos > pageHeight - 40) {
        doc.addPage();
        yPos = 20;
      }
      doc.text(line, leftColumnX, yPos);
      yPos += 5;
    });
  }

  if (order.shipping_address) {
    if (yPos > pageHeight - 40) {
      doc.addPage();
      yPos = 20;
    }
    yPos += 5;
    doc.setFontSize(9);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(30, 30, 30);
    doc.text('Adresse de livraison :', leftColumnX, yPos);
    yPos += 5;

    doc.setFont('helvetica', 'normal');
    doc.setTextColor(60, 60, 60);
    const shippingLines = [
      order.shipping_address,
      `${order.shipping_city || ''} ${order.shipping_country || ''}`.trim()
    ].filter(line => line);

    shippingLines.forEach(line => {
      if (yPos > pageHeight - 40) {
        doc.addPage();
        yPos = 20;
      }
      doc.text(line, leftColumnX, yPos);
      yPos += 5;
    });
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
    } catch (error) {
          }
  }

  doc.setFontSize(8);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(150, 150, 150);
  doc.text('Powered by Lengo360', pageWidth / 2, pageHeight - 10, { align: 'center' });

  return doc;
};
