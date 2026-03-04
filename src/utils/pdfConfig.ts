import jsPDF from 'jspdf';

export interface DocumentConfig {
  margins: {
    top: number;
    bottom: number;
    left: number;
    right: number;
  };
  spacing: {
    headerToContent: number;
    itemsSection: number;
    betweenItems: number;
    totalsSection: number;
  };
  fonts: {
    headerTitle: number;
    headerInfo: number;
    sectionTitle: number;
    itemContent: number;
    itemHeader: number;
    totalsLabel: number;
    totalsValue: number;
    footer: number;
  };
  columns: {
    descriptionWidth: number;
    quantityWidth: number;
    unitPriceWidth: number;
    totalWidth: number;
  };
  lineHeights: {
    itemRow: number;
    headerRow: number;
  };
  lineWidths: {
    horizontalSeparator: number;
    verticalBorder: number;
    tableBorder: number;
    headerBar: number;
  };
  lineOffsets: {
    itemSeparator: number;
    tableBorders: number;
    headerLine: number;
    totalsSeparator: number;
    verticalBorder: number;
  };
  colors: {
    primaryText: string;
    secondaryText: string;
    tableHeaderBg: string;
    tableHeaderText: string;
    tableBorder: string;
    separatorLine: string;
  };
  display: {
    showLogo: boolean;
    showStamp: boolean;
    showPageNumbers: boolean;
    tableBorders: boolean;
    alternateRowBg: boolean;
  };
  stamp: {
    width: number;
    height: number;
    positionX: 'left' | 'center' | 'right';
    positionY: 'top' | 'middle' | 'bottom';
    offsetX: number;
    offsetY: number;
    opacity: number;
  };
}

export interface PDFVisualConfig {
  quote: DocumentConfig;
  invoice: DocumentConfig;
  order: DocumentConfig;
}

// Fonction pour fusionner une configuration de document
const mergeDocumentConfig = (defaultConfig: DocumentConfig, customConfig: Partial<DocumentConfig>): DocumentConfig => {
  return {
    margins: {
      ...defaultConfig.margins,
      ...(customConfig.margins || {})
    },
    spacing: {
      ...defaultConfig.spacing,
      ...(customConfig.spacing || {})
    },
    fonts: {
      ...defaultConfig.fonts,
      ...(customConfig.fonts || {})
    },
    columns: {
      ...defaultConfig.columns,
      ...(customConfig.columns || {})
    },
    lineHeights: {
      ...defaultConfig.lineHeights,
      ...(customConfig.lineHeights || {})
    },
    lineWidths: {
      ...defaultConfig.lineWidths,
      ...(customConfig.lineWidths || {})
    },
    lineOffsets: {
      ...defaultConfig.lineOffsets,
      ...(customConfig.lineOffsets || {})
    },
    colors: {
      ...defaultConfig.colors,
      ...(customConfig.colors || {})
    },
    display: {
      ...defaultConfig.display,
      ...(customConfig.display || {})
    },
    stamp: {
      ...defaultConfig.stamp,
      ...(customConfig.stamp || {})
    }
  };
};

// Fonction pour fusionner profondément les configurations PDF
export const mergePDFConfig = (defaultConfig: PDFVisualConfig, customConfig: Partial<PDFVisualConfig>): PDFVisualConfig => {
  return {
    quote: mergeDocumentConfig(defaultConfig.quote, customConfig.quote || {}),
    invoice: mergeDocumentConfig(defaultConfig.invoice, customConfig.invoice || {}),
    order: mergeDocumentConfig(defaultConfig.order, customConfig.order || {})
  };
};

// Configuration par défaut pour un document
const defaultDocumentConfig: DocumentConfig = {
  margins: {
    top: 15,
    bottom: 15,
    left: 15,
    right: 15
  },
  spacing: {
    headerToContent: 10,
    itemsSection: 10,
    betweenItems: 0.5,
    totalsSection: 8
  },
  fonts: {
    headerTitle: 22,
    headerInfo: 9,
    sectionTitle: 11,
    itemContent: 9,
    itemHeader: 10,
    totalsLabel: 10,
    totalsValue: 11,
    footer: 8
  },
  columns: {
    descriptionWidth: 80,
    quantityWidth: 20,
    unitPriceWidth: 30,
    totalWidth: 30
  },
  lineHeights: {
    itemRow: 8,
    headerRow: 10
  },
  lineWidths: {
    horizontalSeparator: 0.1,
    verticalBorder: 0.1,
    tableBorder: 0.3,
    headerBar: 3
  },
  lineOffsets: {
    itemSeparator: 0,
    tableBorders: 0,
    headerLine: 0,
    totalsSeparator: 0,
    verticalBorder: 0
  },
  colors: {
    primaryText: '#1F2937',
    secondaryText: '#6B7280',
    tableHeaderBg: '#F3F4F6',
    tableHeaderText: '#374151',
    tableBorder: '#E5E7EB',
    separatorLine: '#D1D5DB'
  },
  display: {
    showLogo: true,
    showStamp: true,
    showPageNumbers: true,
    tableBorders: true,
    alternateRowBg: true
  },
  stamp: {
    width: 40,
    height: 40,
    positionX: 'right',
    positionY: 'bottom',
    offsetX: -15,
    offsetY: -50,
    opacity: 1.0
  }
};

export const defaultPDFConfig: PDFVisualConfig = {
  quote: { ...defaultDocumentConfig },
  invoice: { ...defaultDocumentConfig },
  order: { ...defaultDocumentConfig }
};

export const hexToRgb = (hex: string): { r: number; g: number; b: number } => {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  return result
    ? {
        r: parseInt(result[1], 16),
        g: parseInt(result[2], 16),
        b: parseInt(result[3], 16)
      }
    : { r: 255, g: 127, b: 0 };
};

export const mmToPt = (mm: number): number => {
  return mm * 2.83465;
};

export const ptToMm = (pt: number): number => {
  return pt / 2.83465;
};

export interface TableColumn {
  key: string;
  label: string;
  width: number;
  align: 'left' | 'center' | 'right';
}

export const getTableConfig = (
  config: PDFVisualConfig,
  doc: jsPDF,
  columns: TableColumn[]
): {
  startX: number;
  endX: number;
  columns: TableColumn[];
  getColumnPositions: () => number[];
  getColumnCenterX: (columnIndex: number) => number;
} => {
  const pageWidth = doc.internal.pageSize.getWidth();
  const startX = config.margins.left;
  const endX = pageWidth - config.margins.right;

  const getColumnPositions = () => {
    const positions = [startX];
    let currentX = startX;

    columns.forEach((col) => {
      currentX += col.width;
      positions.push(currentX);
    });

    return positions;
  };

  const getColumnCenterX = (columnIndex: number) => {
    const positions = getColumnPositions();
    return (positions[columnIndex] + positions[columnIndex + 1]) / 2;
  };

  return {
    startX,
    endX,
    columns,
    getColumnPositions,
    getColumnCenterX
  };
};

export const drawTableHeader = (
  doc: jsPDF,
  config: PDFVisualConfig,
  columns: TableColumn[],
  yPos: number,
  columnPositions: number[]
): number => {
  const headerBg = hexToRgb(config.colors.tableHeaderBg);
  const headerText = hexToRgb(config.colors.tableHeaderText);
  const borderColor = hexToRgb(config.colors.tableBorder);

  doc.setFillColor(headerBg.r, headerBg.g, headerBg.b);
  doc.rect(
    config.margins.left,
    yPos,
    doc.internal.pageSize.getWidth() - config.margins.left - config.margins.right,
    config.lineHeights.headerRow,
    'F'
  );

  if (config.display.tableBorders) {
    doc.setDrawColor(borderColor.r, borderColor.g, borderColor.b);
    doc.setLineWidth(0.1);
    doc.rect(
      config.margins.left,
      yPos,
      doc.internal.pageSize.getWidth() - config.margins.left - config.margins.right,
      config.lineHeights.headerRow
    );
  }

  doc.setFontSize(config.fonts.itemHeader);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(headerText.r, headerText.g, headerText.b);

  columns.forEach((col, index) => {
    const x = columnPositions[index];
    const width = columnPositions[index + 1] - x;
    const textX =
      col.align === 'left' ? x + 2 : col.align === 'right' ? x + width - 2 : x + width / 2;

    doc.text(col.label, textX, yPos + config.lineHeights.headerRow / 2 + 1.5, {
      align: col.align
    });
  });

  return yPos + config.lineHeights.headerRow;
};

export const drawTableRow = (
  doc: jsPDF,
  config: PDFVisualConfig,
  columns: TableColumn[],
  rowData: { [key: string]: string },
  yPos: number,
  columnPositions: number[],
  isAlternate: boolean
): number => {
  const borderColor = hexToRgb(config.colors.tableBorder);
  const textColor = hexToRgb(config.colors.primaryText);

  if (config.display.alternateRowBg && isAlternate) {
    doc.setFillColor(249, 250, 251);
    doc.rect(
      config.margins.left,
      yPos,
      doc.internal.pageSize.getWidth() - config.margins.left - config.margins.right,
      config.lineHeights.itemRow,
      'F'
    );
  }

  if (config.display.tableBorders) {
    doc.setDrawColor(borderColor.r, borderColor.g, borderColor.b);
    doc.setLineWidth(0.1);
    doc.rect(
      config.margins.left,
      yPos,
      doc.internal.pageSize.getWidth() - config.margins.left - config.margins.right,
      config.lineHeights.itemRow
    );
  }

  doc.setFontSize(config.fonts.itemContent);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(textColor.r, textColor.g, textColor.b);

  columns.forEach((col, index) => {
    const x = columnPositions[index];
    const width = columnPositions[index + 1] - x;
    const textX =
      col.align === 'left' ? x + 2 : col.align === 'right' ? x + width - 2 : x + width / 2;

    const text = rowData[col.key] || '';
    doc.text(text, textX, yPos + config.lineHeights.itemRow / 2 + 1.5, { align: col.align });
  });

  return yPos + config.lineHeights.itemRow;
};
