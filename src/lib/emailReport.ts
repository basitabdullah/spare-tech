import emailjs from '@emailjs/browser';
import {
  buildReportEmailHtml,
  buildReportSummaryText,
  MonthlyReportData,
} from './monthlyReport';

// Both Daily and Monthly emails send detailed HTML + plain-text summaries via EmailJS
// (no PDF attachments or cloud PDF links). PDF export remains available via Download PDF.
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

export interface SendReportResult {
  sentTo: string[];
  failed: { email: string; error: string }[];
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

export async function sendMonthlyReportEmail({
  recipients,
  report,
}: {
  recipients: string[];
  report: MonthlyReportData;
}): Promise<SendReportResult> {
  if (!serviceId || !templateId || !publicKey) {
    throw new Error(
      `EmailJS is not configured. Missing: ${getMissingEmailConfigKeys().join(', ')}.`
    );
  }

  const subject = `SpareTech Sales Report - ${report.monthLabel}`;
  const summary = clampTextBytes(
    buildReportSummaryText(report, { includeItems: true, maxItems: 60 }),
    MAX_SUMMARY_BYTES,
    '\n... (truncated; view full list in SpareTech Admin)'
  );
  const rawHtml = buildReportEmailHtml(report);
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

export function buildMailtoUrl({
  recipients,
  report,
}: {
  recipients: string[];
  report: MonthlyReportData;
}): string {
  const to = recipients.map((email) => encodeURIComponent(email)).join(',');
  const subject = encodeURIComponent(`SpareTech Sales Report - ${report.monthLabel}`);
  const body = encodeURIComponent(
    buildReportSummaryText(report, { includeItems: true, maxItems: 60 })
  );
  return `mailto:${to}?subject=${subject}&body=${body}`;
}
