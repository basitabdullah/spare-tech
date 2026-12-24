import { useEffect, useMemo, useState } from 'react';
import { AlertCircle, CheckCircle2, Download, Mail, Plus, Send, X } from 'lucide-react';
import {
  buildMailtoUrl,
  getMissingEmailConfigKeys,
  isEmailServiceConfigured,
  sendMonthlyReportEmail,
} from '../lib/emailReport';
import {
  downloadMonthlyReportPdf,
  generateMonthlyReportPdf,
  MonthlyReportData,
} from '../lib/monthlyReport';
import { isValidEmail } from '../lib/sales';

interface SendReportEmailModalProps {
  isOpen: boolean;
  report: MonthlyReportData;
  onClose: () => void;
}

const DEFAULT_RECIPIENTS = [
  'basitabdullah1122@gmail.com',
  'ferozabdullah1122@gmail.com',
];

export default function SendReportEmailModal({
  isOpen,
  report,
  onClose,
}: SendReportEmailModalProps) {
  const [recipients, setRecipients] = useState<string[]>(DEFAULT_RECIPIENTS);
  const [emailInput, setEmailInput] = useState('');
  const [error, setError] = useState('');
  const [warning, setWarning] = useState('');
  const [success, setSuccess] = useState('');
  const [sending, setSending] = useState(false);
  const [statusText, setStatusText] = useState('');
  const [uploadedPdfUrl, setUploadedPdfUrl] = useState('');

  const emailConfigured = isEmailServiceConfigured();
  const missingKeys = getMissingEmailConfigKeys();

  const prebuiltPdf = useMemo(
    () => (isOpen ? generateMonthlyReportPdf(report) : null),
    [isOpen, report]
  );

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    setRecipients(DEFAULT_RECIPIENTS);
    setEmailInput('');
    setError('');
    setWarning('');
    setSuccess('');
    setStatusText('');
    setUploadedPdfUrl('');
  }, [isOpen, report.filename]);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !sending) {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose, sending]);

  if (!isOpen) {
    return null;
  }

  const pdfKb = prebuiltPdf ? (prebuiltPdf.sizeBytes / 1024).toFixed(1) : '0';

  const handleAddRecipient = () => {
    setError('');
    setWarning('');
    setSuccess('');
    const candidate = emailInput.trim().toLowerCase();

    if (!candidate) {
      setError('Enter an email address to add.');
      return;
    }
    if (!isValidEmail(candidate)) {
      setError('Enter a valid email address.');
      return;
    }
    if (recipients.some((existing) => existing.toLowerCase() === candidate)) {
      setError('That email address is already added.');
      return;
    }

    setRecipients((prev) => [...prev, candidate]);
    setEmailInput('');
  };

  const handleRemoveRecipient = (target: string) => {
    setRecipients((prev) => prev.filter((email) => email !== target));
  };

  const handleDownloadPdf = () => {
    if (prebuiltPdf) {
      prebuiltPdf.doc.save(prebuiltPdf.filename);
      return;
    }
    downloadMonthlyReportPdf(report);
  };

  const handleSend = async () => {
    setError('');
    setWarning('');
    setSuccess('');

    if (recipients.length === 0) {
      setError('Add at least one recipient email address.');
      return;
    }

    if (!emailConfigured) {
      setError(
        'EmailJS is not configured yet. Use Download PDF and Open Mail Draft below to send manually.'
      );
      return;
    }

    setSending(true);
    try {
      const result = await sendMonthlyReportEmail({
        recipients,
        report,
        prebuiltPdf: prebuiltPdf ?? undefined,
        onStatus: setStatusText,
      });

      if (result.pdfUrl) {
        setUploadedPdfUrl(result.pdfUrl);
      }

      if (result.mode === 'summary-only') {
        setWarning(
          `PDF link upload failed — sent summary-only email without PDF link. ${
            result.uploadError ? `Exact error: ${result.uploadError}` : ''
          }`
        );
      }

      const modeText =
        result.mode === 'summary-only'
          ? 'Summary email sent (no PDF link)'
          : 'Report sent with PDF download link';

      if (result.sentTo.length > 0 && result.failed.length === 0) {
        setSuccess(`${modeText} to ${result.sentTo.join(', ')}.`);
      } else if (result.sentTo.length > 0 && result.failed.length > 0) {
        setSuccess(`${modeText} to: ${result.sentTo.join(', ')}.`);
        setError(
          `Failed for: ${result.failed.map((item) => `${item.email} (${item.error})`).join('; ')}`
        );
      } else {
        setError(
          `Could not send report: ${result.failed
            .map((item) => `${item.email} (${item.error})`)
            .join('; ')}`
        );
      }
    } catch (err) {
      console.error('Error sending report email:', err);
      setError(
        err instanceof Error
          ? err.message
          : 'Failed to send report email via EmailJS. Check your configuration and try again.'
      );
    } finally {
      setSending(false);
      setStatusText('');
    }
  };

  const mailtoUrl = buildMailtoUrl({
    recipients,
    report,
    filename: report.filename,
    pdfUrl: uploadedPdfUrl || undefined,
  });

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 p-3 sm:p-4">
      <div className="max-h-[90dvh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white shadow-2xl">
        <div className="sticky top-0 z-10 flex items-start justify-between gap-3 border-b bg-white p-4 sm:items-center sm:p-6">
          <div className="min-w-0">
            <h2 className="text-lg font-bold text-gray-900 sm:text-xl">Send Report by Email</h2>
            <p className="mt-1 text-xs text-gray-500 sm:text-sm">
              {report.monthLabel} · {report.filename}
            </p>
          </div>
          <button
            type="button"
            aria-label="Close email modal"
            onClick={onClose}
            disabled={sending}
            className="flex min-h-[44px] min-w-[44px] flex-shrink-0 items-center justify-center rounded-lg transition hover:bg-gray-100 disabled:opacity-50"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-4 p-4 sm:p-6">
          <p className="rounded-xl border border-blue-100 bg-blue-50 px-3.5 py-2.5 text-xs leading-5 text-blue-800 sm:text-sm">
            Compressed PDF (<strong>{pdfKb} KB</strong>) is uploaded to Cloudinary (with Firebase
            Storage fallback) and emailed with a direct <strong>PDF download link</strong> + full
            sales summary (no attachment param, compatible with EmailJS Free plan).
          </p>

          {!emailConfigured && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
              <div className="flex items-start gap-2.5">
                <AlertCircle className="mt-0.5 h-5 w-5 flex-shrink-0 text-amber-600" />
                <div className="min-w-0">
                  <p className="font-semibold">EmailJS not configured yet</p>
                  <p className="mt-1 text-xs leading-5 text-amber-800 sm:text-sm">
                    Add these keys to <code className="rounded bg-amber-100 px-1">.env</code> and
                    restart the dev server: {missingKeys.join(', ')}. Meanwhile, download the PDF
                    and open a prefilled mail draft to attach it manually.
                  </p>
                </div>
              </div>
            </div>
          )}

          {warning && (
            <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-sm text-amber-900">
              <AlertCircle className="mt-0.5 h-4 w-4 flex-shrink-0 text-amber-600" />
              <span className="min-w-0 break-words">{warning}</span>
            </div>
          )}

          {error && (
            <div className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm text-red-700">
              <AlertCircle className="mt-0.5 h-4 w-4 flex-shrink-0" />
              <span className="min-w-0 break-words">{error}</span>
            </div>
          )}

          {success && (
            <div className="flex items-start gap-2.5 rounded-xl border border-green-200 bg-green-50 p-3.5 text-sm text-green-700">
              <CheckCircle2 className="mt-0.5 h-4 w-4 flex-shrink-0" />
              <div className="min-w-0 space-y-1">
                <p className="break-words">{success}</p>
                {uploadedPdfUrl && (
                  <a
                    href={uploadedPdfUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-block text-xs font-medium text-green-800 underline hover:text-green-900"
                  >
                    Open uploaded PDF link
                  </a>
                )}
              </div>
            </div>
          )}

          <div>
            <label htmlFor="recipient-email-input" className="mb-1.5 block text-sm font-medium text-gray-700">
              Add Recipient
            </label>
            <div className="flex flex-col gap-2 sm:flex-row">
              <input
                id="recipient-email-input"
                type="email"
                value={emailInput}
                onChange={(e) => setEmailInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddRecipient();
                  }
                }}
                placeholder="recipient@example.com"
                className="min-h-[44px] flex-1 rounded-lg border border-gray-300 px-4 py-2.5 text-base outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500"
              />
              <button
                type="button"
                onClick={handleAddRecipient}
                className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg bg-gray-900 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-gray-800"
              >
                <Plus className="h-4 w-4" />
                Add
              </button>
            </div>
          </div>

          <div>
            <p className="mb-2 text-sm font-medium text-gray-700">
              Recipients ({recipients.length})
            </p>
            {recipients.length === 0 ? (
              <p className="rounded-lg border border-dashed border-gray-300 bg-gray-50 px-3 py-3 text-sm text-gray-500">
                No recipients selected. Add at least one email above.
              </p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {recipients.map((email) => (
                  <span
                    key={email}
                    className="inline-flex max-w-full items-center gap-1.5 rounded-full border border-blue-200 bg-blue-50 py-1.5 pl-3 pr-1.5 text-xs font-medium text-blue-800 sm:text-sm"
                  >
                    <span className="truncate">{email}</span>
                    <button
                      type="button"
                      aria-label={`Remove ${email}`}
                      onClick={() => handleRemoveRecipient(email)}
                      className="flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full text-blue-700 transition hover:bg-blue-200/70"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>

          {!emailConfigured ? (
            <div className="grid grid-cols-1 gap-2.5 pt-2 sm:grid-cols-2">
              <button
                type="button"
                onClick={handleDownloadPdf}
                className="flex min-h-[44px] items-center justify-center gap-2 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm font-medium text-gray-800 transition hover:bg-gray-50"
              >
                <Download className="h-4 w-4" />
                Download PDF
              </button>
              <a
                href={recipients.length > 0 ? mailtoUrl : undefined}
                onClick={(e) => {
                  if (recipients.length === 0) {
                    e.preventDefault();
                    setError('Add at least one recipient email address first.');
                  }
                }}
                className="flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-blue-700"
              >
                <Mail className="h-4 w-4" />
                Open Mail Draft
              </a>
            </div>
          ) : (
            <div className="space-y-2.5 pt-2">
              <button
                type="button"
                onClick={handleSend}
                disabled={sending || recipients.length === 0}
                className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {sending ? (
                  <div className="h-5 w-5 animate-spin rounded-full border-2 border-white border-t-transparent" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
                {sending ? statusText || 'Sending...' : 'Send Report'}
              </button>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={handleDownloadPdf}
                  className="flex min-h-[44px] items-center justify-center gap-2 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm font-medium text-gray-800 transition hover:bg-gray-50"
                >
                  <Download className="h-4 w-4" />
                  Download PDF
                </button>
                <a
                  href={recipients.length > 0 ? mailtoUrl : undefined}
                  onClick={(e) => {
                    if (recipients.length === 0) {
                      e.preventDefault();
                      setError('Add at least one recipient email address first.');
                    }
                  }}
                  className="flex min-h-[44px] items-center justify-center gap-2 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm font-medium text-gray-800 transition hover:bg-gray-50"
                >
                  <Mail className="h-4 w-4" />
                  Open Mail Draft
                </a>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
