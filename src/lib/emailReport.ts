import emailjs from '@emailjs/browser';
import { isCloudinaryConfigured, uploadPdfToCloudinary } from './cloudinary';
import {
  buildReportSummaryText,
  generateMonthlyReportPdf,
  GeneratedPdfResult,
  MonthlyReportData,
  uploadMonthlyReportPdf,
} from './monthlyReport';

// EmailJS enforces a 50 KB maximum template variables size.
// Keep attachment base64 under 40,000 chars and total JSON payload under 48,000 bytes.
export const MAX_INLINE_BASE64_CHARS = 40_000;
const MAX_EMAILJS_PAYLOAD_BYTES = 48_000;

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
  | 'inline-attachment'
  | 'firebase-storage-link'
  | 'cloudinary-link'
  | 'summary-only';

export interface SendReportResult {
  sentTo: string[];
  failed: { email: string; error: string }[];
  mode: ReportDeliveryMode;
  pdfUrl?: string;
  pdfSizeBytes: number;
  base64Length: number;
  fallbackNotes: string[];
}

function devLog(label: string, data?: unknown) {
  if (import.meta.env.DEV) {
    console.log(`[Report Email] ${label}`, data ?? '');
  }
}

function estimatePayloadBytes(params: Record<string, string>): number {
  const json = JSON.stringify(params);
  return new TextEncoder().encode(json).length;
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

function isAttachmentOrSizeError(message: string): boolean {
  const lower = message.toLowerCase();
  return (
    lower.includes('size limit') ||
    lower.includes('50kb') ||
    lower.includes('attachment') ||
    lower.includes('too large') ||
    lower.includes('variable')
  );
}

async function sendBatchViaEmailJs(
  recipients: string[],
  buildParams: (recipient: string) => Record<string, string>
): Promise<{ sentTo: string[]; failed: { email: string; error: string }[] }> {
  const sentTo: string[] = [];
  const failed: { email: string; error: string }[] = [];

  for (const recipient of recipients) {
    const params = buildParams(recipient);
    const bytes = estimatePayloadBytes(params);
    devLog(`Sending EmailJS payload to ${recipient}`, {
      paramKeys: Object.keys(params),
      payloadBytes: bytes,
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

function clampSummaryText(text: string, maxBytes: number): string {
  const encoder = new TextEncoder();
  if (encoder.encode(text).length <= maxBytes) {
    return text;
  }
  const suffix = '\n... (truncated for email size limit; download full PDF in SpareTech Admin)';
  let trimmed = text;
  while (trimmed.length > 0 && encoder.encode(trimmed + suffix).length > maxBytes) {
    trimmed = trimmed.slice(0, Math.floor(trimmed.length * 0.85));
  }
  return `${trimmed}${suffix}`;
}

/**
 * Sends a monthly report via EmailJS using a 4-tier fallback chain so payloads
 * stay strictly under EmailJS's 50 KB variable limit and never hard-fail on
 * unavailable storage:
 *  (a) Compressed inline PDF attachment (single `attachment` param) if base64 < 40,000 chars
 *  (b) Firebase Storage upload -> download URL in summary + `pdf_url`
 *  (c) Cloudinary unsigned raw/auto upload -> PDF URL in summary + `pdf_url`
 *  (d) Concise summary-only email with totals, allocations, and item list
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
  const compactSummary = clampSummaryText(
    buildReportSummaryText(report, { includeItems: false }),
    4_000
  );
  const fallbackNotes: string[] = [];

  devLog('Generated compressed PDF', {
    filename: pdf.filename,
    sizeBytes: pdf.sizeBytes,
    base64Length: pdf.base64Length,
  });

  // (a) Inline compressed PDF attachment when safely under 40,000 base64 chars and 48 KB total.
  if (pdf.base64Length > 0 && pdf.base64Length < MAX_INLINE_BASE64_CHARS) {
    const inlineParamsSample: Record<string, string> = {
      to_email: recipients[0] ?? '',
      subject,
      summary: compactSummary,
      filename: pdf.filename,
      attachment: pdf.dataUri,
    };
    const estimatedBytes = estimatePayloadBytes(inlineParamsSample);
    devLog('Path (a) inline attachment estimate', { estimatedBytes });

    if (estimatedBytes < MAX_EMAILJS_PAYLOAD_BYTES) {
      onStatus?.('Sending PDF attachment...');
      const result = await sendBatchViaEmailJs(recipients, (recipient) => ({
        to_email: recipient,
        subject,
        summary: compactSummary,
        filename: pdf.filename,
        attachment: pdf.dataUri,
      }));

      // Return immediately if at least one succeeded, or if failure wasn't a size/attachment rejection.
      const onlyAttachmentError =
        result.sentTo.length === 0 &&
        result.failed.length > 0 &&
        result.failed.every((f) => isAttachmentOrSizeError(f.error));

      if (!onlyAttachmentError) {
        return {
          ...result,
          mode: 'inline-attachment',
          pdfSizeBytes: pdf.sizeBytes,
          base64Length: pdf.base64Length,
          fallbackNotes,
        };
      }

      fallbackNotes.push(
        `Inline attachment rejected (${result.failed[0]?.error ?? 'size/attachment limit'}); trying cloud link.`
      );
    } else {
      fallbackNotes.push(
        `Inline payload (${Math.round(estimatedBytes / 1024)} KB) exceeded safe EmailJS limit; trying cloud link.`
      );
    }
  } else {
    fallbackNotes.push(
      `Compressed PDF base64 (${pdf.base64Length.toLocaleString()} chars) exceeded 40,000 char inline limit; trying cloud link.`
    );
  }

  // (b) Firebase Storage upload for download link.
  let uploadedUrl = '';
  let uploadedFilename = pdf.filename;
  let linkMode: ReportDeliveryMode | null = null;

  onStatus?.('Uploading PDF to Firebase Storage...');
  try {
    const uploaded = await uploadMonthlyReportPdf(report, pdf);
    uploadedUrl = uploaded.url;
    uploadedFilename = uploaded.filename;
    linkMode = 'firebase-storage-link';
    devLog('Path (b) Firebase Storage upload succeeded', { storagePath: uploaded.storagePath });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Firebase Storage unavailable';
    fallbackNotes.push(`Firebase Storage upload skipped (${msg}).`);
    devLog('Path (b) Firebase Storage upload failed', msg);
  }

  // (c) Cloudinary unsigned upload fallback if Firebase Storage failed.
  if (!uploadedUrl && isCloudinaryConfigured()) {
    onStatus?.('Uploading PDF to Cloudinary...');
    try {
      const uploaded = await uploadPdfToCloudinary(pdf.blob, pdf.filename);
      uploadedUrl = uploaded.url;
      linkMode = 'cloudinary-link';
      devLog('Path (c) Cloudinary PDF upload succeeded');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Cloudinary upload failed';
      fallbackNotes.push(`Cloudinary PDF upload skipped (${msg}).`);
      devLog('Path (c) Cloudinary PDF upload failed', msg);
    }
  } else if (!uploadedUrl) {
    fallbackNotes.push('Cloudinary env vars not configured for PDF fallback.');
  }

  if (uploadedUrl && linkMode) {
    onStatus?.('Sending report link...');
    const summaryWithLink = clampSummaryText(
      `${buildReportSummaryText(report, { includeItems: false })}\n\nDownload PDF report: ${uploadedUrl}`,
      30_000
    );
    const result = await sendBatchViaEmailJs(recipients, (recipient) => ({
      to_email: recipient,
      subject,
      summary: summaryWithLink,
      filename: uploadedFilename,
      pdf_url: uploadedUrl,
    }));

    return {
      ...result,
      mode: linkMode,
      pdfUrl: uploadedUrl,
      pdfSizeBytes: pdf.sizeBytes,
      base64Length: pdf.base64Length,
      fallbackNotes,
    };
  }

  // (d) Final guaranteed fallback: concise summary-only email with totals, allocations & item list.
  onStatus?.('Sending summary email...');
  const detailedSummary = clampSummaryText(
    `${buildReportSummaryText(report, { includeItems: true, maxItems: 50 })}\n\nNote: The PDF file could not be attached automatically. Download the full PDF anytime from the SpareTech Admin panel.`,
    35_000
  );
  const result = await sendBatchViaEmailJs(recipients, (recipient) => ({
    to_email: recipient,
    subject,
    summary: detailedSummary,
    filename: pdf.filename,
    pdf_url: '',
  }));

  return {
    ...result,
    mode: 'summary-only',
    pdfSizeBytes: pdf.sizeBytes,
    base64Length: pdf.base64Length,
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
    ? `\n\nDownload PDF report: ${pdfUrl}`
    : `\n\nPlease attach the downloaded PDF report: ${filename}`;
  const body = encodeURIComponent(`${buildReportSummaryText(report)}${footer}`);
  return `mailto:${to}?subject=${subject}&body=${body}`;
}
