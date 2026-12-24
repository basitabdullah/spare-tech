import emailjs from '@emailjs/browser';
import { isCloudinaryConfigured, uploadPdfToCloudinary } from './cloudinary';
import {
  buildReportEmailHtml,
  buildReportSummaryText,
  generateMonthlyReportPdf,
  GeneratedPdfResult,
  MonthlyReportData,
  uploadMonthlyReportPdf,
} from './monthlyReport';

// EmailJS Free plan silently drops attachment params and limits variables to 50 KB.
// Always upload the compressed PDF to Cloudinary first and send only small link + formatted summary/HTML params.
const MAX_SUMMARY_BYTES = 16_000;
const MAX_HTML_BYTES = 26_000;

const serviceId = import.meta.env.VITE_EMAILJS_SERVICE_ID?.trim();
const templateId = import.meta.env.VITE_EMAILJS_TEMPLATE_ID?.trim();
const publicKey = import.meta.env.VITE_EMAILJS_PUBLIC_KEY?.trim();

export function getMissingEmailConfigKeys(): string[] {
  const missing: string[] = [];

  if (!serviceId) missing.push('VITE_EMAILJS_SERVICE_ID');
  if (!templateId) missing.push('VITE_EMAILJS_TEMPLATE_ID');
  if (!publicKey) missing.push('VITE_EMAILJS_PUBLIC_KEY');

  return missing;
}

export function isEmailServiceConfigured(): boolean {
  return getMissingEmailConfigKeys().length === 0;
}

export type ReportDeliveryMode =
  | 'cloudinary-link'
  | 'firebase-storage-link'
  | 'summary-only';

export interface SendReportResult {
  sentTo: string[];
  failed: { email: string; error: string }[];
  mode: ReportDeliveryMode;
  pdfUrl?: string;
  pdfSizeBytes: number;
  uploadError?: string;
  fallbackNotes: string[];
}

function devLog(label: string, data?: unknown) {
  if (import.meta.env.DEV) {
    console.log(`[Report Email] ${label}`, data ?? '');
  }
}

function estimatePayloadBytes(params: Record<string, string>): number {
  return new TextEncoder().encode(JSON.stringify(params)).length;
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

async function sendBatchViaEmailJs(
  recipients: string[],
  buildParams: (recipient: string) => Record<string, string>
): Promise<{ sentTo: string[]; failed: { email: string; error: string }[] }> {
  const sentTo: string[] = [];
  const failed: { email: string; error: string }[] = [];

  for (const recipient of recipients) {
    const params = buildParams(recipient);
    devLog(`Sending EmailJS payload to ${recipient}`, {
      paramKeys: Object.keys(params),
      payloadBytes: estimatePayloadBytes(params),
    });

    try {
      await emailjs.send(serviceId!, templateId!, params, { publicKey: publicKey! });
      sentTo.push(recipient);
    } catch (err) {
      failed.push({ email: recipient, error: extractEmailJsError(err) });
    }
  }

  return { sentTo, failed };
}

/**
 * Sends a monthly report via EmailJS with small text/link/HTML params ONLY (no attachment param):
 *  1) Always upload compressed PDF to Cloudinary unsigned (folder: sparetech-reports, .pdf ext)
 *  2) If Cloudinary fails, try Firebase Storage upload -> download URL
 *  3) Else send summary-only email (totals, 35/35/30 allocation, items) with clear warning
 */
export async function sendMonthlyReportEmail({
  recipients,
  report,
  prebuiltPdf,
  onStatus,
}: {
  recipients: string[];
  report: MonthlyReportData;
  prebuiltPdf?: GeneratedPdfResult;
  onStatus?: (status: string) => void;
}): Promise<SendReportResult> {
  if (!serviceId || !templateId || !publicKey) {
    throw new Error(
      `EmailJS is not configured. Missing: ${getMissingEmailConfigKeys().join(', ')}.`
    );
  }

  const pdf = prebuiltPdf ?? generateMonthlyReportPdf(report);
  const subject = `SpareTech Sales Report - ${report.monthLabel}`;
  const fallbackNotes: string[] = [];
  let uploadedUrl = '';
  let uploadedFilename = pdf.filename;
  let mode: ReportDeliveryMode = 'summary-only';
  let uploadError: string | undefined;

  devLog('Generated compressed PDF', {
    filename: pdf.filename,
    sizeBytes: pdf.sizeBytes,
  });

  // 1) Primary: Cloudinary unsigned upload (raw/auto with .pdf extension / fl_attachment).
  if (isCloudinaryConfigured()) {
    onStatus?.('Uploading PDF to Cloudinary...');
    try {
      const uploaded = await uploadPdfToCloudinary(pdf.blob, pdf.filename);
      uploadedUrl = uploaded.url;
      mode = 'cloudinary-link';
      devLog('Cloudinary PDF upload succeeded', {
        resourceType: uploaded.resourceType,
        publicId: uploaded.publicId,
        deliveryMode: uploaded.deliveryMode,
        contentType: uploaded.contentType,
        hasPdfExt: /\.pdf(\?|$)/i.test(uploadedUrl),
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Cloudinary upload failed.';
      uploadError = message;
      fallbackNotes.push(message);
      devLog('Cloudinary PDF upload failed', message);
    }
  } else {
    const message = 'Cloudinary env vars (VITE_CLOUDINARY_CLOUD_NAME / VITE_CLOUDINARY_UPLOAD_PRESET) are missing.';
    uploadError = message;
    fallbackNotes.push(message);
  }

  // 2) Fallback: Firebase Storage upload.
  if (!uploadedUrl) {
    onStatus?.('Trying Firebase Storage upload...');
    try {
      const uploaded = await uploadMonthlyReportPdf(report, pdf);
      uploadedUrl = uploaded.url;
      uploadedFilename = uploaded.filename;
      mode = 'firebase-storage-link';
      devLog('Firebase Storage PDF upload succeeded', { storagePath: uploaded.storagePath });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Firebase Storage upload failed.';
      fallbackNotes.push(`Firebase Storage: ${message}`);
      devLog('Firebase Storage PDF upload failed', message);
    }
  }

  // 3) Build clean formatted text + branded HTML (strictly under EmailJS 50 KB limit).
  const baseSummary = buildReportSummaryText(report, { includeItems: true, maxItems: 50 });
  const linkFooter = uploadedUrl
    ? [
        '',
        '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━',
        'DOWNLOAD PDF REPORT',
        uploadedUrl,
        '',
        '(Tip: If the PDF opens blank inside Gmail on your phone, tap the 3-dot menu and choose "Open in browser".)',
      ].join('\n')
    : '\n\nNote: PDF download link could not be generated automatically. Please download the PDF from the SpareTech Admin panel.';

  const summary = clampTextBytes(
    `${baseSummary}${linkFooter}`,
    MAX_SUMMARY_BYTES,
    '\n... (truncated; full report available in PDF)'
  );

  const rawHtml = buildReportEmailHtml(report, uploadedUrl || undefined);
  const emailHtmlFits = new TextEncoder().encode(rawHtml).length <= MAX_HTML_BYTES;
  // Send the styled HTML email in `message` (renders unescaped with {{{message}}} in EmailJS)
  // while keeping plain-text `summary` as a fallback parameter (never duplicate the HTML twice).
  const messageParam = emailHtmlFits ? rawHtml : summary;

  const formattedTime = new Date().toLocaleString('en-IN');

  onStatus?.(uploadedUrl ? 'Sending report link...' : 'Sending summary email...');
  const result = await sendBatchViaEmailJs(recipients, (recipient) => ({
    to_email: recipient,
    subject,
    title: subject,
    name: 'SpareTech',
    email: recipient,
    time: formattedTime,
    summary,
    message: messageParam,
    filename: uploadedFilename,
    pdf_url: uploadedUrl,
  }));

  return {
    ...result,
    mode,
    pdfUrl: uploadedUrl || undefined,
    pdfSizeBytes: pdf.sizeBytes,
    uploadError: uploadedUrl ? undefined : uploadError,
    fallbackNotes,
  };
}

export function buildMailtoUrl({
  recipients,
  report,
  filename,
  pdfUrl,
}: {
  recipients: string[];
  report: MonthlyReportData;
  filename: string;
  pdfUrl?: string;
}): string {
  const to = recipients.map((email) => encodeURIComponent(email)).join(',');
  const subject = encodeURIComponent(`SpareTech Sales Report - ${report.monthLabel}`);
  const footer = pdfUrl
    ? `\n\nDownload PDF report:\n${pdfUrl}`
    : `\n\nPlease attach the downloaded PDF report: ${filename}`;
  const body = encodeURIComponent(
    `${buildReportSummaryText(report, { includeItems: true, maxItems: 50 })}${footer}`
  );
  return `mailto:${to}?subject=${subject}&body=${body}`;
}
