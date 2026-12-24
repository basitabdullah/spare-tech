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

const emailInrFormatter = new Intl.NumberFormat('en-IN', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

function formatEmailCurrency(amount: number): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  const prefix = safe < 0 ? '-₹' : '₹';
  return `${prefix}${emailInrFormatter.format(Math.abs(safe))}`;
}

function escapeEmailHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function buildReportSummaryText(
  report: MonthlyReportData,
  options?: { includeItems?: boolean; maxItems?: number }
): string {
  const generatedLabel = report.generatedAt.toLocaleString('en-IN', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  const divider = '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━';
  const subDivider = '────────────────────────────────';

  const lines = [
    'SPARETECH — MONTHLY SALES REPORT',
    `${report.monthLabel}`,
    `Generated: ${generatedLabel}`,
    divider,
    '',
    'FINANCIAL SUMMARY',
    subDivider,
    `Transactions:        ${report.saleCount}`,
    `Total Items Sold:    ${report.totalQuantity}`,
    `Total Cost (Actual): ${formatEmailCurrency(report.totalActualAmount)}`,
    `Total Sales (Sold):  ${formatEmailCurrency(report.totalSoldAmount)}`,
    `Net Profit:          ${formatEmailCurrency(report.totalProfit)}`,
    '',
    'PROFIT ALLOCATION (35 / 35 / 30)',
    subDivider,
    ...report.allocations.map(
      (item) => `• ${item.label} (${item.percentage}%): ${formatEmailCurrency(item.amount)}`
    ),
  ];

  if (options?.includeItems) {
    lines.push('', 'ITEMIZED SALES', subDivider);
    if (report.rows.length === 0) {
      lines.push(`No sales recorded for ${report.monthLabel}.`);
    } else {
      const maxItems = options.maxItems ?? 40;
      const shown = report.rows.slice(0, maxItems);
      shown.forEach((row, index) => {
        const dateStr = row.date
          ? row.date.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })
          : '-';
        const actualStr =
          row.hasCostData && row.actualPrice !== null
            ? formatEmailCurrency(row.actualPrice)
            : '—';
        const profitStr = row.hasCostData ? formatEmailCurrency(row.profit) : '₹0.00*';
        lines.push(
          `${index + 1}. ${row.productName} ×${row.quantity} [${row.sourceLabel}]`,
          `   ${dateStr} · Cost: ${actualStr} · Sold: ${formatEmailCurrency(row.soldPrice)} · Profit: ${profitStr}`
        );
      });
      if (report.rows.length > shown.length) {
        lines.push(`...and ${report.rows.length - shown.length} more item(s) in the PDF report.`);
      }
    }
  }

  if (report.missingCostRows > 0) {
    lines.push(
      '',
      `* ${report.missingCostRows} item(s) lacked a recorded cost price and count as ₹0.00 profit.`
    );
  }

  return lines.join('\n');
}

export function buildReportEmailHtml(
  report: MonthlyReportData,
  pdfUrl?: string
): string {
  const generatedLabel = escapeEmailHtml(
    report.generatedAt.toLocaleString('en-IN', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
  );

  const profitColor = report.totalProfit < 0 ? '#dc2626' : '#059669';
  const maxRows = 35;
  const shownRows = report.rows.slice(0, maxRows);

  const itemRowsHtml =
    shownRows.length === 0
      ? `<tr><td colspan="6" style="padding:14px;text-align:center;color:#6b7280;font-size:13px;">No sales recorded for ${escapeEmailHtml(report.monthLabel)}.</td></tr>`
      : shownRows
          .map((row, index) => {
            const bg = index % 2 === 0 ? '#ffffff' : '#f9fafb';
            const dateStr = row.date
              ? row.date.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })
              : '—';
            const actualStr =
              row.hasCostData && row.actualPrice !== null
                ? formatEmailCurrency(row.actualPrice)
                : '—';
            const profitStr = row.hasCostData ? formatEmailCurrency(row.profit) : '₹0.00*';
            const rowProfitColor = row.profit < 0 ? '#dc2626' : '#047857';
            return `<tr style="background:${bg};">
              <td style="padding:8px 8px;border-bottom:1px solid #e5e7eb;font-size:12px;color:#4b5563;white-space:nowrap;">${escapeEmailHtml(dateStr)}</td>
              <td style="padding:8px 8px;border-bottom:1px solid #e5e7eb;font-size:12px;color:#111827;font-weight:600;">${escapeEmailHtml(row.productName)}</td>
              <td style="padding:8px 8px;border-bottom:1px solid #e5e7eb;font-size:12px;color:#374151;text-align:right;white-space:nowrap;">${row.quantity}</td>
              <td style="padding:8px 8px;border-bottom:1px solid #e5e7eb;font-size:12px;color:#374151;text-align:right;white-space:nowrap;">${escapeEmailHtml(actualStr)}</td>
              <td style="padding:8px 8px;border-bottom:1px solid #e5e7eb;font-size:12px;color:#111827;text-align:right;white-space:nowrap;">${escapeEmailHtml(formatEmailCurrency(row.soldPrice))}</td>
              <td style="padding:8px 8px;border-bottom:1px solid #e5e7eb;font-size:12px;color:${rowProfitColor};font-weight:600;text-align:right;white-space:nowrap;">${escapeEmailHtml(profitStr)}</td>
            </tr>`;
          })
          .join('');

  const itemsTotalsRowHtml =
    shownRows.length === 0
      ? ''
      : `<tfoot>
          <tr style="background:#f3f4f6;font-weight:700;color:#111827;">
            <td colspan="2" style="padding:9px 8px;border-top:2px solid #d1d5db;font-size:12px;">Totals (${report.saleCount} sale${report.saleCount === 1 ? '' : 's'})</td>
            <td style="padding:9px 8px;border-top:2px solid #d1d5db;font-size:12px;text-align:right;white-space:nowrap;">${report.totalQuantity}</td>
            <td style="padding:9px 8px;border-top:2px solid #d1d5db;font-size:12px;text-align:right;white-space:nowrap;">${escapeEmailHtml(formatEmailCurrency(report.totalActualAmount))}</td>
            <td style="padding:9px 8px;border-top:2px solid #d1d5db;font-size:12px;text-align:right;white-space:nowrap;">${escapeEmailHtml(formatEmailCurrency(report.totalSoldAmount))}</td>
            <td style="padding:9px 8px;border-top:2px solid #d1d5db;font-size:12px;color:${profitColor};text-align:right;white-space:nowrap;">${escapeEmailHtml(formatEmailCurrency(report.totalProfit))}</td>
          </tr>
        </tfoot>`;

  const extraNote =
    report.rows.length > shownRows.length
      ? `<p style="margin:8px 0 0;font-size:11px;color:#6b7280;">+${report.rows.length - shownRows.length} more item(s) included in the PDF report.</p>`
      : '';

  const missingCostNote =
    report.missingCostRows > 0
      ? `<p style="margin:6px 0 0;font-size:11px;color:#6b7280;">* ${report.missingCostRows} item(s) lacked a recorded cost price and count as ₹0.00 profit.</p>`
      : '';

  const allocationRowsHtml = report.allocations
    .map(
      (a, idx) => `<tr style="background:${idx % 2 === 0 ? '#ffffff' : '#f9fafb'};">
        <td style="padding:9px 12px;border-bottom:1px solid #e5e7eb;font-size:13px;color:#111827;">${escapeEmailHtml(a.label)}</td>
        <td style="padding:9px 12px;border-bottom:1px solid #e5e7eb;font-size:13px;color:#4b5563;text-align:right;white-space:nowrap;">${a.percentage}%</td>
        <td style="padding:9px 12px;border-bottom:1px solid #e5e7eb;font-size:13px;color:#111827;font-weight:700;text-align:right;white-space:nowrap;">${escapeEmailHtml(formatEmailCurrency(a.amount))}</td>
      </tr>`
    )
    .join('');

  const safePdfUrl = pdfUrl ? escapeEmailHtml(pdfUrl) : '';
  const pdfCtaHtml = pdfUrl
    ? `<div style="margin:22px 0 8px;text-align:center;">
        <a href="${safePdfUrl}" target="_blank" rel="noopener noreferrer" style="display:inline-block;background:#2563eb;color:#ffffff;text-decoration:none;font-size:14px;font-weight:700;padding:13px 26px;border-radius:10px;">Download PDF Report</a>
        <p style="margin:10px 0 0;font-size:11px;color:#4b5563;word-break:break-all;">Direct link: <a href="${safePdfUrl}" target="_blank" rel="noopener noreferrer" style="color:#2563eb;text-decoration:underline;">${safePdfUrl}</a></p>
        <p style="margin:6px 0 0;font-size:11px;color:#6b7280;">If the PDF opens blank inside Gmail on your phone, tap the 3-dot menu and choose <strong>Open in browser</strong>.</p>
      </div>`
    : `<p style="margin:16px 0 0;padding:10px 12px;background:#fffbeb;border:1px solid #fde68a;border-radius:8px;font-size:12px;color:#92400e;">PDF link could not be generated automatically. Download the full PDF anytime from the SpareTech Admin panel.</p>`;

  return `<div style="margin:0;padding:16px 10px;background:#f3f4f6;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#111827;">
    <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="max-width:640px;margin:0 auto;background:#ffffff;border-radius:16px;overflow:hidden;border:1px solid #e5e7eb;">
      <tr>
        <td style="background:#111827;padding:22px 20px;color:#ffffff;">
          <p style="margin:0;font-size:21px;font-weight:700;letter-spacing:-0.01em;">SpareTech</p>
          <p style="margin:4px 0 0;font-size:14px;color:#e5e7eb;">${escapeEmailHtml(report.monthLabel)} · Monthly Sales Report</p>
          <p style="margin:6px 0 0;font-size:11px;color:#9ca3af;">Generated: ${generatedLabel}</p>
        </td>
      </tr>
      <tr>
        <td style="padding:20px;">
          <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="border-collapse:separate;border-spacing:6px 0;margin:0 -6px 18px;">
            <tr>
              <td width="33%" style="background:#f9fafb;border:1px solid #e5e7eb;border-radius:10px;padding:11px;vertical-align:top;">
                <p style="margin:0;font-size:11px;color:#6b7280;">Total Actual</p>
                <p style="margin:4px 0 0;font-size:15px;font-weight:700;color:#111827;">${escapeEmailHtml(formatEmailCurrency(report.totalActualAmount))}</p>
              </td>
              <td width="33%" style="background:#eff6ff;border:1px solid #bfdbfe;border-radius:10px;padding:11px;vertical-align:top;">
                <p style="margin:0;font-size:11px;color:#1d4ed8;">Total Sold</p>
                <p style="margin:4px 0 0;font-size:15px;font-weight:700;color:#1e3a8a;">${escapeEmailHtml(formatEmailCurrency(report.totalSoldAmount))}</p>
              </td>
              <td width="33%" style="background:#ecfdf5;border:1px solid #a7f3d0;border-radius:10px;padding:11px;vertical-align:top;">
                <p style="margin:0;font-size:11px;color:#047857;">Total Profit</p>
                <p style="margin:4px 0 0;font-size:15px;font-weight:700;color:${profitColor};">${escapeEmailHtml(formatEmailCurrency(report.totalProfit))}</p>
              </td>
            </tr>
          </table>

          <p style="margin:0 0 8px;font-size:13px;font-weight:700;color:#111827;">Profit Allocation</p>
          <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="border:1px solid #e5e7eb;border-radius:10px;overflow:hidden;border-collapse:collapse;margin-bottom:20px;">
            <thead>
              <tr style="background:#111827;color:#ffffff;">
                <th style="padding:8px 12px;font-size:11px;text-align:left;font-weight:600;">Recipient</th>
                <th style="padding:8px 12px;font-size:11px;text-align:right;font-weight:600;">Share</th>
                <th style="padding:8px 12px;font-size:11px;text-align:right;font-weight:600;">Amount</th>
              </tr>
            </thead>
            <tbody>${allocationRowsHtml}</tbody>
          </table>

          <p style="margin:0 0 8px;font-size:13px;font-weight:700;color:#111827;">Items (${report.saleCount} sale${report.saleCount === 1 ? '' : 's'}, ${report.totalQuantity} item${report.totalQuantity === 1 ? '' : 's'})</p>
          <div style="overflow-x:auto;">
            <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="border:1px solid #e5e7eb;border-radius:10px;overflow:hidden;border-collapse:collapse;min-width:440px;">
              <thead>
                <tr style="background:#2563eb;color:#ffffff;">
                  <th style="padding:8px 8px;font-size:11px;text-align:left;font-weight:600;white-space:nowrap;">Date</th>
                  <th style="padding:8px 8px;font-size:11px;text-align:left;font-weight:600;">Product</th>
                  <th style="padding:8px 8px;font-size:11px;text-align:right;font-weight:600;white-space:nowrap;">Qty</th>
                  <th style="padding:8px 8px;font-size:11px;text-align:right;font-weight:600;white-space:nowrap;">Actual</th>
                  <th style="padding:8px 8px;font-size:11px;text-align:right;font-weight:600;white-space:nowrap;">Sold</th>
                  <th style="padding:8px 8px;font-size:11px;text-align:right;font-weight:600;white-space:nowrap;">Profit</th>
                </tr>
              </thead>
              <tbody>${itemRowsHtml}</tbody>
              ${itemsTotalsRowHtml}
            </table>
          </div>
          ${extraNote}
          ${missingCostNote}
          ${pdfCtaHtml}
        </td>
      </tr>
      <tr>
        <td style="background:#f9fafb;padding:12px 20px;border-top:1px solid #e5e7eb;text-align:center;">
          <p style="margin:0;font-size:11px;color:#6b7280;">Sent automatically by SpareTech Admin · ${escapeEmailHtml(report.filename)}</p>
        </td>
      </tr>
    </table>
  </div>`;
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
  const pageHeight = doc.internal.pageSize.getHeight();
  const marginX = 14;
  const contentWidth = pageWidth - marginX * 2;

  // Header band + blue accent rule
  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, pageWidth, 33, 'F');
  doc.setFillColor(37, 99, 235);
  doc.rect(0, 33, pageWidth, 1.6, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(21);
  doc.text('SpareTech', marginX, 15);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10.5);
  doc.setTextColor(203, 213, 225);
  doc.text('Monthly Sales & Profit Report', marginX, 22.5);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.setTextColor(255, 255, 255);
  doc.text(report.monthLabel, pageWidth - marginX, 14.5, { align: 'right' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(203, 213, 225);
  doc.text(
    `Generated: ${report.generatedAt.toLocaleDateString('en-IN', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    })} · ${report.saleCount} sale${report.saleCount === 1 ? '' : 's'}`,
    pageWidth - marginX,
    22,
    { align: 'right' }
  );

  // Summary KPI cards
  const summaryTop = 42;
  const cardGap = 4;
  const cardWidth = (contentWidth - cardGap * 2) / 3;
  const isLoss = report.totalProfit < 0;
  const marginPct =
    report.totalSoldAmount > 0
      ? ((report.totalProfit / report.totalSoldAmount) * 100).toFixed(1)
      : '0.0';

  const summaryCards: Array<{
    label: string;
    value: string;
    sub: string;
    fill: [number, number, number];
    border: [number, number, number];
    labelColor: [number, number, number];
    valueColor: [number, number, number];
  }> = [
    {
      label: 'TOTAL ACTUAL COST',
      value: formatReportCurrency(report.totalActualAmount),
      sub: `${report.totalQuantity} item${report.totalQuantity === 1 ? '' : 's'} sold`,
      fill: [248, 250, 252],
      border: [226, 232, 240],
      labelColor: [100, 116, 139],
      valueColor: [15, 23, 42],
    },
    {
      label: 'TOTAL SOLD AMOUNT',
      value: formatReportCurrency(report.totalSoldAmount),
      sub: `${report.saleCount} transaction${report.saleCount === 1 ? '' : 's'}`,
      fill: [239, 246, 255],
      border: [191, 219, 254],
      labelColor: [29, 78, 216],
      valueColor: [30, 58, 138],
    },
    {
      label: 'TOTAL PROFIT',
      value: formatReportCurrency(report.totalProfit),
      sub: `Margin: ${marginPct}%`,
      fill: isLoss ? [254, 242, 242] : [236, 253, 245],
      border: isLoss ? [254, 202, 202] : [167, 243, 208],
      labelColor: isLoss ? [185, 28, 28] : [4, 120, 87],
      valueColor: isLoss ? [153, 27, 27] : [6, 95, 70],
    },
  ];

  summaryCards.forEach((card, index) => {
    const x = marginX + index * (cardWidth + cardGap);
    doc.setFillColor(...card.fill);
    doc.setDrawColor(...card.border);
    doc.setLineWidth(0.35);
    doc.roundedRect(x, summaryTop, cardWidth, 21, 2.2, 2.2, 'FD');

    doc.setTextColor(...card.labelColor);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.2);
    doc.text(card.label, x + 4, summaryTop + 6);

    doc.setTextColor(...card.valueColor);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.text(card.value, x + 4, summaryTop + 13);

    doc.setTextColor(100, 116, 139);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.text(card.sub, x + 4, summaryTop + 18);
  });

  // Items section heading
  const itemsHeadingY = summaryTop + 30;
  doc.setFillColor(37, 99, 235);
  doc.rect(marginX, itemsHeadingY - 3.6, 1.4, 4.4, 'F');
  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('Sale Items', marginX + 3.4, itemsHeadingY);

  const tableStartY = itemsHeadingY + 3.5;

  if (report.rows.length === 0) {
    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(203, 213, 225);
    doc.setLineWidth(0.3);
    doc.roundedRect(marginX, tableStartY, contentWidth, 22, 2, 2, 'FD');
    doc.setTextColor(71, 85, 105);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.text(
      `No sales were recorded for ${report.monthLabel}. All totals are Rs. 0.00.`,
      pageWidth / 2,
      tableStartY + 12.5,
      { align: 'center' }
    );
  } else {
    autoTable(doc, {
      startY: tableStartY,
      head: [['Date', 'Product', 'Type', 'Qty', 'Actual', 'Sold', 'Profit']],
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
      theme: 'grid',
      styles: {
        fontSize: 8.2,
        cellPadding: { top: 2.8, right: 2.6, bottom: 2.8, left: 2.6 },
        textColor: [30, 41, 59],
        lineColor: [226, 232, 240],
        lineWidth: 0.2,
      },
      headStyles: {
        fillColor: [37, 99, 235],
        textColor: [255, 255, 255],
        fontStyle: 'bold',
        fontSize: 8,
      },
      alternateRowStyles: {
        fillColor: [248, 250, 252],
      },
      footStyles: {
        fillColor: [241, 245, 249],
        textColor: [15, 23, 42],
        fontStyle: 'bold',
        fontSize: 8.2,
      },
      columnStyles: {
        0: { cellWidth: 23 },
        2: { cellWidth: 16 },
        3: { halign: 'right', cellWidth: 12 },
        4: { halign: 'right', cellWidth: 25 },
        5: { halign: 'right', cellWidth: 25 },
        6: { halign: 'right', cellWidth: 25 },
      },
      didParseCell: (data) => {
        if (data.section === 'head' || data.section === 'foot') {
          if (data.column.index >= 3) {
            data.cell.styles.halign = 'right';
          }
        }
        if (data.section === 'body' && data.column.index === 6) {
          const rowData = report.rows[data.row.index];
          if (rowData && rowData.hasCostData) {
            data.cell.styles.textColor = rowData.profit < 0 ? [185, 28, 28] : [4, 120, 87];
            data.cell.styles.fontStyle = 'bold';
          }
        }
        if (data.section === 'foot' && data.column.index === 6) {
          data.cell.styles.textColor = isLoss ? [185, 28, 28] : [4, 120, 87];
        }
      },
      margin: { left: marginX, right: marginX, bottom: 18 },
    });
  }

  let afterTableY =
    report.rows.length === 0
      ? tableStartY + 31
      : ((doc as jsPDF & { lastAutoTable?: { finalY?: number } }).lastAutoTable?.finalY ??
          tableStartY) + 11;

  // Keep Profit Allocation block together on a new page if remaining space is tight.
  if (afterTableY + 46 > pageHeight - 16) {
    doc.addPage();
    afterTableY = 20;
  }

  // Profit Allocation section
  doc.setFillColor(15, 23, 42);
  doc.rect(marginX, afterTableY - 3.6, 1.4, 4.4, 'F');
  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('Profit Allocation (35 / 35 / 30)', marginX + 3.4, afterTableY);

  autoTable(doc, {
    startY: afterTableY + 3.5,
    head: [['Recipient', 'Share', 'Amount']],
    body: report.allocations.map((allocation) => [
      allocation.label,
      `${allocation.percentage}%`,
      formatReportCurrency(allocation.amount),
    ]),
    foot: [['Total Allocated', '100%', formatReportCurrency(report.totalProfit)]],
    theme: 'grid',
    styles: {
      fontSize: 9.2,
      cellPadding: 3.3,
      textColor: [30, 41, 59],
      lineColor: [226, 232, 240],
      lineWidth: 0.2,
    },
    headStyles: {
      fillColor: [15, 23, 42],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 8.6,
    },
    alternateRowStyles: {
      fillColor: [248, 250, 252],
    },
    footStyles: {
      fillColor: [241, 245, 249],
      textColor: [15, 23, 42],
      fontStyle: 'bold',
    },
    columnStyles: {
      1: { halign: 'right', cellWidth: 26 },
      2: { halign: 'right', cellWidth: 38 },
    },
    didParseCell: (data) => {
      if ((data.section === 'head' || data.section === 'foot') && data.column.index >= 1) {
        data.cell.styles.halign = 'right';
      }
      if (data.section === 'body' && data.column.index === 2) {
        data.cell.styles.fontStyle = 'bold';
      }
    },
    margin: { left: marginX, right: marginX, bottom: 18 },
  });

  if (report.missingCostRows > 0) {
    const noteY =
      ((doc as jsPDF & { lastAutoTable?: { finalY?: number } }).lastAutoTable?.finalY ??
        afterTableY + 28) + 7;
    doc.setFont('helvetica', 'italic');
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text(
      `* ${report.missingCostRows} item(s) lacked a recorded actual/cost price and are counted at Rs. 0.00 profit (actual treated as sold).`,
      marginX,
      noteY,
      { maxWidth: contentWidth }
    );
  }

  // Page footer on every page
  const totalPages = doc.getNumberOfPages();
  for (let page = 1; page <= totalPages; page += 1) {
    doc.setPage(page);
    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(0.25);
    doc.line(marginX, pageHeight - 12, pageWidth - marginX, pageHeight - 12);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(100, 116, 139);
    doc.text(
      `SpareTech · Monthly Sales & Profit Report (${report.monthLabel})`,
      marginX,
      pageHeight - 7.5
    );
    doc.text(`Page ${page} of ${totalPages}`, pageWidth - marginX, pageHeight - 7.5, {
      align: 'right',
    });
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
