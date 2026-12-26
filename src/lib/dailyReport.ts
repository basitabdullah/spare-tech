import emailjs from '@emailjs/browser';
import { getMissingEmailConfigKeys } from './emailReport';
import {
  formatDateInputValue,
  getItemProfit,
  getItemSoldPrice,
  getSaleItems,
  isManualSale,
  toFiniteNumber,
} from './sales';
import { Sale } from './types';

export interface DailyReportRow {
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

export interface DailyProfitAllocation {
  label: string;
  percentage: number;
  amount: number;
}

export interface DailyReportData {
  dateStr: string;
  dateLabel: string;
  generatedAt: Date;
  rows: DailyReportRow[];
  saleCount: number;
  totalQuantity: number;
  totalActualAmount: number;
  totalSoldAmount: number;
  totalProfit: number;
  missingCostRows: number;
  allocations: DailyProfitAllocation[];
}

const inrNumberFormatter = new Intl.NumberFormat('en-IN', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const MAX_SUMMARY_BYTES = 16_000;
const MAX_HTML_BYTES = 26_000;

const serviceId = import.meta.env.VITE_EMAILJS_SERVICE_ID?.trim();
const templateId = import.meta.env.VITE_EMAILJS_TEMPLATE_ID?.trim();
const publicKey = import.meta.env.VITE_EMAILJS_PUBLIC_KEY?.trim();

function formatInr(amount: number): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  const prefix = safe < 0 ? '-₹' : '₹';
  return `${prefix}${inrNumberFormatter.format(Math.abs(safe))}`;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function clampTextBytes(text: string, maxBytes: number, suffix = ''): string {
  const encoder = new TextEncoder();
  if (encoder.encode(text).length <= maxBytes) {
    return text;
  }
  let trimmed = text;
  while (trimmed.length > 0 && encoder.encode(trimmed + suffix).length > maxBytes) {
    trimmed = trimmed.slice(0, Math.floor(trimmed.length * 0.85));
  }
  return `${trimmed}${suffix}`;
}

function extractEmailJsError(err: unknown): string {
  if (err && typeof err === 'object' && 'text' in err) {
    return String((err as { text?: unknown }).text);
  }
  if (err instanceof Error) {
    return err.message;
  }
  return 'Failed to send email.';
}

export function buildDailyReport(sales: Sale[], dateStr: string): DailyReportData {
  const fallbackStr = formatDateInputValue(new Date());
  const normalizedDateStr = /^\d{4}-\d{2}-\d{2}$/.test(dateStr) ? dateStr : fallbackStr;
  const [yearStr, monthStr, dayStr] = normalizedDateStr.split('-');
  const year = Number(yearStr);
  const monthIndex = Number(monthStr) - 1;
  const day = Number(dayStr);

  const selectedDate = new Date(year, monthIndex, day);
  const dateLabel = selectedDate.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });

  const daySales = sales
    .filter((sale) => {
      if (!sale.saleDate) {
        return false;
      }
      return (
        sale.saleDate.getFullYear() === year &&
        sale.saleDate.getMonth() === monthIndex &&
        sale.saleDate.getDate() === day
      );
    })
    .sort((left, right) => {
      const leftTime = left.saleDate?.getTime() ?? 0;
      const rightTime = right.saleDate?.getTime() ?? 0;
      return leftTime - rightTime;
    });

  const rows: DailyReportRow[] = [];
  let totalQuantity = 0;
  let totalActualAmount = 0;
  let totalSoldAmount = 0;
  let totalProfit = 0;
  let missingCostRows = 0;

  for (const sale of daySales) {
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

  const allocations: DailyProfitAllocation[] = [
    { label: 'Feroz Abdullah', percentage: 35, amount: ferozShare },
    { label: 'basitabdullah1122@gmail.com', percentage: 35, amount: basitShare },
    { label: 'Shop', percentage: 30, amount: shopShare },
  ];

  return {
    dateStr: normalizedDateStr,
    dateLabel,
    generatedAt: new Date(),
    rows,
    saleCount: daySales.length,
    totalQuantity,
    totalActualAmount,
    totalSoldAmount,
    totalProfit,
    missingCostRows,
    allocations,
  };
}

export function buildDailyReportSummaryText(report: DailyReportData): string {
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
    'SPARETECH — DAILY SALES REPORT',
    `${report.dateLabel}`,
    `Generated: ${generatedLabel}`,
    divider,
    '',
    'FINANCIAL SUMMARY',
    subDivider,
    `Transactions:        ${report.saleCount}`,
    `Total Items Sold:    ${report.totalQuantity}`,
    `Total Actual:        ${formatInr(report.totalActualAmount)}`,
    `Total Sold:          ${formatInr(report.totalSoldAmount)}`,
    `Total Profit:        ${formatInr(report.totalProfit)}`,
    '',
    'PROFIT ALLOCATION (35 / 35 / 30)',
    subDivider,
    ...report.allocations.map(
      (item) => `• ${item.label} (${item.percentage}%): ${formatInr(item.amount)}`
    ),
    '',
    'ITEMIZED SALES',
    subDivider,
  ];

  if (report.rows.length === 0) {
    lines.push(`No sales recorded for ${report.dateLabel}.`);
  } else {
    const maxItems = 60;
    const shown = report.rows.slice(0, maxItems);
    shown.forEach((row, index) => {
      const timeStr = row.date
        ? row.date.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })
        : '-';
      const actualStr =
        row.hasCostData && row.actualPrice !== null ? formatInr(row.actualPrice) : '—';
      const profitStr = row.hasCostData ? formatInr(row.profit) : '₹0.00*';
      lines.push(
        `${index + 1}. ${row.productName} ×${row.quantity} [${row.sourceLabel}]`,
        `   ${timeStr} · Actual: ${actualStr} · Sold: ${formatInr(row.soldPrice)} · Profit: ${profitStr}`
      );
    });
    if (report.rows.length > shown.length) {
      lines.push(`...and ${report.rows.length - shown.length} more item(s).`);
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

export function buildDailyReportEmailHtml(report: DailyReportData): string {
  const generatedLabel = escapeHtml(
    report.generatedAt.toLocaleString('en-IN', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
  );

  const profitColor = report.totalProfit < 0 ? '#dc2626' : '#059669';
  const maxRows = 45;
  const shownRows = report.rows.slice(0, maxRows);

  const itemRowsHtml =
    shownRows.length === 0
      ? `<tr><td colspan="6" style="padding:14px;text-align:center;color:#6b7280;font-size:13px;">No sales recorded for ${escapeHtml(report.dateLabel)}.</td></tr>`
      : shownRows
          .map((row, index) => {
            const bg = index % 2 === 0 ? '#ffffff' : '#f9fafb';
            const timeStr = row.date
              ? row.date.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })
              : '—';
            const actualStr =
              row.hasCostData && row.actualPrice !== null ? formatInr(row.actualPrice) : '—';
            const profitStr = row.hasCostData ? formatInr(row.profit) : '₹0.00*';
            const rowProfitColor = row.profit < 0 ? '#dc2626' : '#047857';
            return `<tr style="background:${bg};">
              <td style="padding:8px 8px;border-bottom:1px solid #e5e7eb;font-size:12px;color:#4b5563;white-space:nowrap;">${escapeHtml(timeStr)}</td>
              <td style="padding:8px 8px;border-bottom:1px solid #e5e7eb;font-size:12px;color:#111827;font-weight:600;">${escapeHtml(row.productName)}</td>
              <td style="padding:8px 8px;border-bottom:1px solid #e5e7eb;font-size:12px;color:#374151;text-align:right;white-space:nowrap;">${row.quantity}</td>
              <td style="padding:8px 8px;border-bottom:1px solid #e5e7eb;font-size:12px;color:#374151;text-align:right;white-space:nowrap;">${escapeHtml(actualStr)}</td>
              <td style="padding:8px 8px;border-bottom:1px solid #e5e7eb;font-size:12px;color:#111827;text-align:right;white-space:nowrap;">${escapeHtml(formatInr(row.soldPrice))}</td>
              <td style="padding:8px 8px;border-bottom:1px solid #e5e7eb;font-size:12px;color:${rowProfitColor};font-weight:600;text-align:right;white-space:nowrap;">${escapeHtml(profitStr)}</td>
            </tr>`;
          })
          .join('');

  const totalsRowHtml =
    shownRows.length === 0
      ? ''
      : `<tfoot>
          <tr style="background:#f3f4f6;font-weight:700;color:#111827;">
            <td colspan="2" style="padding:9px 8px;border-top:2px solid #d1d5db;font-size:12px;">Totals (${report.saleCount} sale${report.saleCount === 1 ? '' : 's'})</td>
            <td style="padding:9px 8px;border-top:2px solid #d1d5db;font-size:12px;text-align:right;white-space:nowrap;">${report.totalQuantity}</td>
            <td style="padding:9px 8px;border-top:2px solid #d1d5db;font-size:12px;text-align:right;white-space:nowrap;">${escapeHtml(formatInr(report.totalActualAmount))}</td>
            <td style="padding:9px 8px;border-top:2px solid #d1d5db;font-size:12px;text-align:right;white-space:nowrap;">${escapeHtml(formatInr(report.totalSoldAmount))}</td>
            <td style="padding:9px 8px;border-top:2px solid #d1d5db;font-size:12px;color:${profitColor};text-align:right;white-space:nowrap;">${escapeHtml(formatInr(report.totalProfit))}</td>
          </tr>
        </tfoot>`;

  const allocationRowsHtml = report.allocations
    .map(
      (a, idx) => `<tr style="background:${idx % 2 === 0 ? '#ffffff' : '#f9fafb'};">
        <td style="padding:9px 12px;border-bottom:1px solid #e5e7eb;font-size:13px;color:#111827;">${escapeHtml(a.label)}</td>
        <td style="padding:9px 12px;border-bottom:1px solid #e5e7eb;font-size:13px;color:#4b5563;text-align:right;white-space:nowrap;">${a.percentage}%</td>
        <td style="padding:9px 12px;border-bottom:1px solid #e5e7eb;font-size:13px;color:#111827;font-weight:700;text-align:right;white-space:nowrap;">${escapeHtml(formatInr(a.amount))}</td>
      </tr>`
    )
    .join('');

  const extraNote =
    report.rows.length > shownRows.length
      ? `<p style="margin:8px 0 0;font-size:11px;color:#6b7280;">+${report.rows.length - shownRows.length} more item(s) available in SpareTech Admin.</p>`
      : '';

  const missingCostNote =
    report.missingCostRows > 0
      ? `<p style="margin:6px 0 0;font-size:11px;color:#6b7280;">* ${report.missingCostRows} item(s) lacked a recorded cost price and count as ₹0.00 profit.</p>`
      : '';

  return `<div style="margin:0;padding:16px 10px;background:#f3f4f6;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#111827;">
    <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="max-width:640px;margin:0 auto;background:#ffffff;border-radius:16px;overflow:hidden;border:1px solid #e5e7eb;">
      <tr>
        <td style="background:#111827;padding:22px 20px;color:#ffffff;">
          <p style="margin:0;font-size:21px;font-weight:700;letter-spacing:-0.01em;">SpareTech</p>
          <p style="margin:4px 0 0;font-size:14px;color:#e5e7eb;">Daily Sales Report · ${escapeHtml(report.dateLabel)}</p>
          <p style="margin:6px 0 0;font-size:11px;color:#9ca3af;">Generated: ${generatedLabel}</p>
        </td>
      </tr>
      <tr>
        <td style="padding:20px;">
          <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="border-collapse:separate;border-spacing:6px 0;margin:0 -6px 18px;">
            <tr>
              <td width="33%" style="background:#f9fafb;border:1px solid #e5e7eb;border-radius:10px;padding:11px;vertical-align:top;">
                <p style="margin:0;font-size:11px;color:#6b7280;">Total Actual</p>
                <p style="margin:4px 0 0;font-size:15px;font-weight:700;color:#111827;">${escapeHtml(formatInr(report.totalActualAmount))}</p>
              </td>
              <td width="33%" style="background:#eff6ff;border:1px solid #bfdbfe;border-radius:10px;padding:11px;vertical-align:top;">
                <p style="margin:0;font-size:11px;color:#1d4ed8;">Total Sold</p>
                <p style="margin:4px 0 0;font-size:15px;font-weight:700;color:#1e3a8a;">${escapeHtml(formatInr(report.totalSoldAmount))}</p>
              </td>
              <td width="33%" style="background:#ecfdf5;border:1px solid #a7f3d0;border-radius:10px;padding:11px;vertical-align:top;">
                <p style="margin:0;font-size:11px;color:#047857;">Total Profit</p>
                <p style="margin:4px 0 0;font-size:15px;font-weight:700;color:${profitColor};">${escapeHtml(formatInr(report.totalProfit))}</p>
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
                  <th style="padding:8px 8px;font-size:11px;text-align:left;font-weight:600;white-space:nowrap;">Time</th>
                  <th style="padding:8px 8px;font-size:11px;text-align:left;font-weight:600;">Product</th>
                  <th style="padding:8px 8px;font-size:11px;text-align:right;font-weight:600;white-space:nowrap;">Qty</th>
                  <th style="padding:8px 8px;font-size:11px;text-align:right;font-weight:600;white-space:nowrap;">Actual</th>
                  <th style="padding:8px 8px;font-size:11px;text-align:right;font-weight:600;white-space:nowrap;">Sold</th>
                  <th style="padding:8px 8px;font-size:11px;text-align:right;font-weight:600;white-space:nowrap;">Profit</th>
                </tr>
              </thead>
              <tbody>${itemRowsHtml}</tbody>
              ${totalsRowHtml}
            </table>
          </div>
          ${extraNote}
          ${missingCostNote}
        </td>
      </tr>
      <tr>
        <td style="background:#f9fafb;padding:12px 20px;border-top:1px solid #e5e7eb;text-align:center;">
          <p style="margin:0;font-size:11px;color:#6b7280;">Sent automatically by SpareTech Admin · Daily Summary (${escapeHtml(report.dateStr)})</p>
        </td>
      </tr>
    </table>
  </div>`;
}

export async function sendDailyReportEmail({
  recipients,
  report,
}: {
  recipients: string[];
  report: DailyReportData;
}): Promise<{ sentTo: string[]; failed: { email: string; error: string }[] }> {
  if (!serviceId || !templateId || !publicKey) {
    throw new Error(
      `EmailJS is not configured. Missing: ${getMissingEmailConfigKeys().join(', ')}.`
    );
  }

  const subject = `SpareTech Daily Sales Report - ${report.dateLabel}`;
  const summary = clampTextBytes(
    buildDailyReportSummaryText(report),
    MAX_SUMMARY_BYTES,
    '\n... (truncated; view full list in SpareTech Admin)'
  );
  const rawHtml = buildDailyReportEmailHtml(report);
  const messageParam =
    new TextEncoder().encode(rawHtml).length <= MAX_HTML_BYTES ? rawHtml : summary;
  const formattedTime = new Date().toLocaleString('en-IN');

  const sentTo: string[] = [];
  const failed: { email: string; error: string }[] = [];

  for (const recipient of recipients) {
    const params: Record<string, string> = {
      to_email: recipient,
      subject,
      title: subject,
      name: 'SpareTech',
      email: recipient,
      time: formattedTime,
      summary,
      message: messageParam,
      filename: '',
      pdf_url: '',
    };

    try {
      await emailjs.send(serviceId, templateId, params, { publicKey });
      sentTo.push(recipient);
    } catch (err) {
      failed.push({ email: recipient, error: extractEmailJsError(err) });
    }
  }

  return { sentTo, failed };
}

export function buildDailyMailtoUrl({
  recipients,
  report,
}: {
  recipients: string[];
  report: DailyReportData;
}): string {
  const to = recipients.map((email) => encodeURIComponent(email)).join(',');
  const subject = encodeURIComponent(`SpareTech Daily Sales Report - ${report.dateLabel}`);
  const body = encodeURIComponent(buildDailyReportSummaryText(report));
  return `mailto:${to}?subject=${subject}&body=${body}`;
}
