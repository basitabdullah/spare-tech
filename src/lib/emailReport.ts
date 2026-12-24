import emailjs from '@emailjs/browser';
import { buildReportSummaryText, MonthlyReportData } from './monthlyReport';

// EmailJS limits total template variables size (~50 KB), so we upload the PDF
// to Firebase Storage and send only the download URL + compact summary text.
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

export async function sendMonthlyReportEmail({
  recipients,
  report,
  pdfUrl,
  filename,
}: {
  recipients: string[];
  report: MonthlyReportData;
  pdfUrl: string;
  filename: string;
}): Promise<SendReportResult> {
  if (!serviceId || !templateId || !publicKey) {
    throw new Error(
      `EmailJS is not configured. Missing: ${getMissingEmailConfigKeys().join(', ')}.`
    );
  }

  const subject = `SpareTech Sales Report - ${report.monthLabel}`;
  const summary = `${buildReportSummaryText(report)}\n\nDownload PDF report: ${pdfUrl}`;
  const sentTo: string[] = [];
  const failed: { email: string; error: string }[] = [];

  // Send one EmailJS request per recipient so templates using {{to_email}} deliver reliably.
  for (const recipient of recipients) {
    try {
      await emailjs.send(
        serviceId,
        templateId,
        {
          to_email: recipient,
          subject,
          summary,
          filename,
          pdf_url: pdfUrl,
        },
        { publicKey }
      );
      sentTo.push(recipient);
    } catch (err) {
      const message =
        err && typeof err === 'object' && 'text' in err
          ? String((err as { text?: unknown }).text)
          : err instanceof Error
            ? err.message
            : 'Failed to send email.';
      failed.push({ email: recipient, error: message });
    }
  }

  return { sentTo, failed };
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
