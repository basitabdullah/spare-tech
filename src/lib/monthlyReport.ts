import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import { storage } from '../firebase/config';
import { getItemProfit, getItemSoldPrice, getSaleItems, isManualSale, MONTH_OPTIONS, toFiniteNumber } from './sales';
import { Sale } from './types';

export interface MonthlyReportRow {
  saleId: string;
  date: Date | undefined;
  productName: string;
  sourceLabel: 'Manual' | 'Catalog';
  quantity: number;
  actualPrice: number | null;
  soldPrice: number;
  actualTotal: number;
  soldTotal: number;
  profit: number;
  hasCostData: boolean;
}

export interface ProfitAllocation {
  label: string;
  percentage: number;
  amount: number;
}

export interface MonthlyReportData {
  year: number;
  monthIndex: number;
  monthLabel: string;
  filename: string;
  generatedAt: Date;
  rows: MonthlyReportRow[];
  saleCount: number;
  totalQuantity: number;
  totalActualAmount: number;
  totalSoldAmount: number;
  totalProfit: number;
  missingCostRows: number;
  allocations: ProfitAllocation[];
}

const pdfNumberFormatter = new Intl.NumberFormat('en-IN', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function formatReportCurrency(amount: number): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  const prefix = safe < 0 ? '-Rs. ' : 'Rs. ';
  return `${prefix}${pdfNumberFormatter.format(Math.abs(safe))}`;
}

export function buildMonthlyReport(
  sales: Sale[],
  year: number,
  monthIndex: number
): MonthlyReportData {
  const monthName = MONTH_OPTIONS[monthIndex]?.label ?? 'Month';
  const monthLabel = `${monthName} ${year}`;
  const paddedMonth = String(monthIndex + 1).padStart(2, '0');
  const filename = `SpareTech-Sales-Report-${year}-${paddedMonth}.pdf`;

  const monthSales = sales
    .filter((sale) => {
      if (!sale.saleDate) {
        return false;
      }
      return sale.saleDate.getFullYear() === year && sale.saleDate.getMonth() === monthIndex;
    })
    .sort((left, right) => {
      const leftTime = left.saleDate?.getTime() ?? 0;
      const rightTime = right.saleDate?.getTime() ?? 0;
      return leftTime - rightTime;
    });

  const rows: MonthlyReportRow[] = [];
  let totalQuantity = 0;
  let totalActualAmount = 0;
  let totalSoldAmount = 0;
  let totalProfit = 0;
  let missingCostRows = 0;

  for (const sale of monthSales) {
    const sourceLabel = isManualSale(sale) ? 'Manual' : 'Catalog';
    const items = getSaleItems(sale);

    for (const item of items) {
      const soldPrice = getItemSoldPrice(item);
      const rawActual = toFiniteNumber(item.actualPrice);
      const hasCostData = rawActual !== undefined;
      const effectiveActual = hasCostData ? rawActual : soldPrice;
      const actualTotal = effectiveActual * item.quantity;
      const soldTotal = soldPrice * item.quantity;
      const profit = hasCostData ? getItemProfit(item) : 0;

      if (!hasCostData) {
        missingCostRows += 1;
      }

      totalQuantity += item.quantity;
      totalActualAmount += actualTotal;
      totalSoldAmount += soldTotal;
      totalProfit += profit;

      rows.push({
        saleId: sale.id,
        date: sale.saleDate,
        productName: item.productName,
        sourceLabel,
        quantity: item.quantity,
        actualPrice: hasCostData ? rawActual : null,
        soldPrice,
        actualTotal,
        soldTotal,
        profit,
        hasCostData,
      });
    }
  }

  const ferozShare = Number((totalProfit * 0.35).toFixed(2));
  const basitShare = Number((totalProfit * 0.35).toFixed(2));
  const shopShare = Number((totalProfit - ferozShare - basitShare).toFixed(2));

  const allocations: ProfitAllocation[] = [
    { label: 'Feroz Abdullah', percentage: 35, amount: ferozShare },
    { label: 'basitabdullah1122@gmail.com', percentage: 35, amount: basitShare },
    { label: 'Shop', percentage: 30, amount: shopShare },
  ];

  return {
    year,
    monthIndex,
    monthLabel,
    filename,
    generatedAt: new Date(),
    rows,
    saleCount: monthSales.length,
    totalQuantity,
    totalActualAmount,
    totalSoldAmount,
    totalProfit,
    missingCostRows,
    allocations,
  };
}

export function buildReportSummaryText(
  report: MonthlyReportData,
  options?: { includeItems?: boolean; maxItems?: number }
): string {
  const allocationLines = report.allocations
    .map((item) => `- ${item.label} (${item.percentage}%): ${formatReportCurrency(item.amount)}`)
    .join('\n');

  const lines = [
    `SpareTech Monthly Sales Report - ${report.monthLabel}`,
    `Generated: ${report.generatedAt.toLocaleDateString('en-IN', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    })}`,
    '',
    `Transactions: ${report.saleCount}`,
    `Total Items Sold: ${report.totalQuantity}`,
    `Total Actual Amount: ${formatReportCurrency(report.totalActualAmount)}`,
    `Total Sold Amount (Total Sale): ${formatReportCurrency(report.totalSoldAmount)}`,
    `Total Profit: ${formatReportCurrency(report.totalProfit)}`,
    '',
    'Profit Allocation:',
    allocationLines,
  ];

  if (options?.includeItems && report.rows.length > 0) {
    const maxItems = options.maxItems ?? 40;
    const shown = report.rows.slice(0, maxItems);
    lines.push('', 'Items:');
    for (const row of shown) {
      const dateStr = row.date
        ? row.date.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })
        : '-';
      const actualStr =
        row.hasCostData && row.actualPrice !== null ? formatReportCurrency(row.actualPrice) : '-';
      const profitStr = row.hasCostData ? formatReportCurrency(row.profit) : 'Rs. 0.00*';
      lines.push(
        `- ${dateStr} | ${row.productName} (${row.quantity}x) | Actual: ${actualStr} | Sold: ${formatReportCurrency(row.soldPrice)} | Profit: ${profitStr}`
      );
    }
    if (report.rows.length > shown.length) {
      lines.push(`... and ${report.rows.length - shown.length} more item(s) in the PDF.`);
    }
  }

  if (report.missingCostRows > 0) {
    lines.push(
      '',
      `Note: ${report.missingCostRows} item(s) lacked actual/cost price and count as Rs. 0.00 profit.`
    );
  }

  return lines.join('\n');
}

export interface GeneratedPdfResult {
  doc: jsPDF;
  filename: string;
  blob: Blob;
  base64: string;
  dataUri: string;
  sizeBytes: number;
  base64Length: number;
}

export function generateMonthlyReportPdf(report: MonthlyReportData): GeneratedPdfResult {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
    compress: true,
  });
  const pageWidth = doc.internal.pageSize.getWidth();

  // Header band
  doc.setFillColor(17, 24, 39);
  doc.rect(0, 0, pageWidth, 32, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(20);
  doc.text('SpareTech', 14, 14);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(11);
  doc.setTextColor(209, 213, 219);
  doc.text('Monthly Sales & Profit Report', 14, 21);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(255, 255, 255);
  doc.text(report.monthLabel, pageWidth - 14, 14, { align: 'right' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(209, 213, 219);
  doc.text(
    `Generated: ${report.generatedAt.toLocaleDateString('en-IN', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    })}`,
    pageWidth - 14,
    21,
    { align: 'right' }
  );

  // Summary KPIs
  const summaryTop = 40;
  const cardGap = 4;
  const cardWidth = (pageWidth - 28 - cardGap * 2) / 3;
  const summaryCards = [
    { label: 'Total Actual Amount', value: formatReportCurrency(report.totalActualAmount) },
    { label: 'Total Sold Amount', value: formatReportCurrency(report.totalSoldAmount) },
    { label: 'Total Profit', value: formatReportCurrency(report.totalProfit) },
  ];

  summaryCards.forEach((card, index) => {
    const x = 14 + index * (cardWidth + cardGap);
    doc.setFillColor(243, 244, 246);
    doc.roundedRect(x, summaryTop, cardWidth, 18, 2, 2, 'F');
    doc.setTextColor(107, 114, 128);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.text(card.label, x + 4, summaryTop + 6.5);
    doc.setTextColor(17, 24, 39);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.text(card.value, x + 4, summaryTop + 13.5);
  });

  // Items table
  const tableStartY = summaryTop + 26;

  if (report.rows.length === 0) {
    doc.setDrawColor(209, 213, 219);
    doc.roundedRect(14, tableStartY, pageWidth - 28, 22, 2, 2, 'S');
    doc.setTextColor(75, 85, 99);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.text(
      `No sales were recorded for ${report.monthLabel}. All totals are Rs. 0.00.`,
      pageWidth / 2,
      tableStartY + 12.5,
      { align: 'center' }
    );
  } else {
    autoTable(doc, {
      startY: tableStartY,
      head: [['Date', 'Product', 'Type', 'Qty', 'Actual (Unit)', 'Sold (Unit)', 'Profit']],
      body: report.rows.map((row) => [
        row.date
          ? row.date.toLocaleDateString('en-IN', {
              day: '2-digit',
              month: 'short',
              year: 'numeric',
            })
          : '-',
        row.productName,
        row.sourceLabel,
        String(row.quantity),
        row.hasCostData && row.actualPrice !== null ? formatReportCurrency(row.actualPrice) : '-',
        formatReportCurrency(row.soldPrice),
        row.hasCostData ? formatReportCurrency(row.profit) : 'Rs. 0.00*',
      ]),
      foot: [
        [
          'Totals',
          `${report.saleCount} sale(s)`,
          '',
          String(report.totalQuantity),
          formatReportCurrency(report.totalActualAmount),
          formatReportCurrency(report.totalSoldAmount),
          formatReportCurrency(report.totalProfit),
        ],
      ],
      styles: {
        fontSize: 8.5,
        cellPadding: 3,
        textColor: [31, 41, 55],
      },
      headStyles: {
        fillColor: [37, 99, 235],
        textColor: [255, 255, 255],
        fontStyle: 'bold',
      },
      footStyles: {
        fillColor: [243, 244, 246],
        textColor: [17, 24, 39],
        fontStyle: 'bold',
      },
      columnStyles: {
        3: { halign: 'right' },
        4: { halign: 'right' },
        5: { halign: 'right' },
        6: { halign: 'right' },
      },
      margin: { left: 14, right: 14 },
    });
  }

  const afterTableY =
    report.rows.length === 0
      ? tableStartY + 32
      : ((doc as jsPDF & { lastAutoTable?: { finalY?: number } }).lastAutoTable?.finalY ??
          tableStartY) + 12;

  // Profit Allocation section
  doc.setTextColor(17, 24, 39);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text('Profit Allocation', 14, afterTableY);

  autoTable(doc, {
    startY: afterTableY + 4,
    head: [['Recipient', 'Share', 'Amount']],
    body: report.allocations.map((allocation) => [
      allocation.label,
      `${allocation.percentage}%`,
      formatReportCurrency(allocation.amount),
    ]),
    styles: {
      fontSize: 9.5,
      cellPadding: 3.5,
      textColor: [31, 41, 55],
    },
    headStyles: {
      fillColor: [17, 24, 39],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
    },
    columnStyles: {
      1: { halign: 'right' },
      2: { halign: 'right' },
    },
    margin: { left: 14, right: 14 },
  });

  if (report.missingCostRows > 0) {
    const noteY =
      ((doc as jsPDF & { lastAutoTable?: { finalY?: number } }).lastAutoTable?.finalY ??
        afterTableY + 25) + 8;
    doc.setFont('helvetica', 'italic');
    doc.setFontSize(8);
    doc.setTextColor(107, 114, 128);
    doc.text(
      `* ${report.missingCostRows} item(s) lacked a recorded actual/cost price and are counted at Rs. 0.00 profit (actual treated as sold).`,
      14,
      noteY,
      { maxWidth: pageWidth - 28 }
    );
  }

  const blob = doc.output('blob');
  const dataUri = doc.output('datauristring');
  const base64 = dataUri.includes(',') ? dataUri.split(',')[1] : '';

  return {
    doc,
    filename: report.filename,
    blob,
    base64,
    dataUri,
    sizeBytes: blob.size,
    base64Length: base64.length,
  };
}

export function downloadMonthlyReportPdf(report: MonthlyReportData): string {
  const { doc, filename } = generateMonthlyReportPdf(report);
  doc.save(filename);
  return filename;
}

export async function uploadMonthlyReportPdf(
  report: MonthlyReportData,
  prebuilt?: GeneratedPdfResult
): Promise<{
  url: string;
  storagePath: string;
  filename: string;
}> {
  const { blob, filename } = prebuilt ?? generateMonthlyReportPdf(report);
  const paddedMonth = String(report.monthIndex + 1).padStart(2, '0');
  const folder = `reports/${report.year}-${paddedMonth}`;
  const baseName = filename.replace(/\.pdf$/i, '');
  const timestamp = Date.now();
  const uniqueFilename = `${baseName}-${timestamp}.pdf`;
  const storagePath = `${folder}/${uniqueFilename}`;

  const storageRef = ref(storage, storagePath);
  await uploadBytes(storageRef, blob, {
    contentType: 'application/pdf',
    cacheControl: 'public, max-age=31536000',
  });

  const url = await getDownloadURL(storageRef);

  return {
    url,
    storagePath,
    filename: uniqueFilename,
  };
}
