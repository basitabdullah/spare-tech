import { useEffect, useMemo, useState } from 'react';
import { CalendarDays, Mail, X } from 'lucide-react';
import { formatCurrency } from '../lib/currency';
import { buildDailyReport } from '../lib/dailyReport';
import { formatDateInputValue } from '../lib/sales';
import { Sale } from '../lib/types';
import SendDailyReportEmailModal from './SendDailyReportEmailModal';

interface DailyReportModalProps {
  isOpen: boolean;
  sales: Sale[];
  onClose: () => void;
}

export default function DailyReportModal({
  isOpen,
  sales,
  onClose,
}: DailyReportModalProps) {
  const [selectedDate, setSelectedDate] = useState(() => formatDateInputValue(new Date()));
  const [showEmailModal, setShowEmailModal] = useState(false);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    setSelectedDate(formatDateInputValue(new Date()));
    setShowEmailModal(false);
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen || showEmailModal) {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose, showEmailModal]);

  const report = useMemo(
    () => buildDailyReport(sales, selectedDate),
    [sales, selectedDate]
  );

  if (!isOpen) {
    return null;
  }

  return (
    <>
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-3 sm:p-4">
        <div className="flex max-h-[92dvh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
          <div className="flex items-start justify-between gap-3 border-b bg-white p-4 sm:items-center sm:p-6">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <CalendarDays className="h-5 w-5 flex-shrink-0 text-blue-600" />
                <h2 className="text-lg font-bold text-gray-900 sm:text-xl">Daily Report</h2>
              </div>
              <p className="mt-1 text-xs text-gray-500 sm:text-sm">
                Sales items, profit totals, and allocation breakdown for {report.dateLabel}.
              </p>
            </div>
            <button
              type="button"
              aria-label="Close daily report"
              onClick={onClose}
              className="flex min-h-[44px] min-w-[44px] flex-shrink-0 items-center justify-center rounded-lg transition hover:bg-gray-100"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="flex-1 space-y-5 overflow-y-auto p-4 sm:p-6">
            {/* Date Picker + Send */}
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div className="w-full sm:max-w-xs">
                <label
                  htmlFor="daily-report-date"
                  className="mb-1 block text-xs font-medium text-gray-700 sm:text-sm"
                >
                  Report Date
                </label>
                <input
                  id="daily-report-date"
                  type="date"
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  className="min-h-[44px] w-full rounded-lg border border-gray-300 bg-white px-3.5 py-2 text-base outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <button
                type="button"
                onClick={() => setShowEmailModal(true)}
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-blue-700"
              >
                <Mail className="h-4 w-4" />
                Send Daily Report
              </button>
            </div>

            {/* Summary KPIs */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="rounded-xl border border-gray-200 bg-gray-50 p-4">
                <p className="text-xs font-medium text-gray-500">Total Actual Amount</p>
                <p className="mt-1 break-words text-xl font-bold text-gray-900 sm:text-2xl">
                  {formatCurrency(report.totalActualAmount)}
                </p>
              </div>
              <div className="rounded-xl border border-blue-200 bg-blue-50 p-4">
                <p className="text-xs font-medium text-blue-700">Total Sold Amount (Total Sale)</p>
                <p className="mt-1 break-words text-xl font-bold text-blue-900 sm:text-2xl">
                  {formatCurrency(report.totalSoldAmount)}
                </p>
              </div>
              <div
                className={`rounded-xl border p-4 ${
                  report.totalProfit < 0
                    ? 'border-red-200 bg-red-50'
                    : 'border-emerald-200 bg-emerald-50'
                }`}
              >
                <p
                  className={`text-xs font-medium ${
                    report.totalProfit < 0 ? 'text-red-700' : 'text-emerald-700'
                  }`}
                >
                  Total Profit
                </p>
                <p
                  className={`mt-1 break-words text-xl font-bold sm:text-2xl ${
                    report.totalProfit < 0 ? 'text-red-700' : 'text-emerald-800'
                  }`}
                >
                  {formatCurrency(report.totalProfit)}
                </p>
              </div>
            </div>

            {/* Items Table */}
            <div>
              <h3 className="mb-3 text-base font-semibold text-gray-900">Sale Items</h3>
              {report.rows.length === 0 ? (
                <div className="rounded-xl border border-dashed border-gray-300 bg-gray-50 px-4 py-8 text-center">
                  <p className="font-medium text-gray-700">
                    No sales recorded for {report.dateLabel}
                  </p>
                  <p className="mt-1 text-sm text-gray-500">
                    All totals and profit allocations are {formatCurrency(0)}.
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto rounded-xl border border-gray-200">
                  <table className="min-w-[680px] w-full divide-y divide-gray-200 text-sm">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-4 py-3 text-left font-semibold text-gray-700">Time</th>
                        <th className="px-4 py-3 text-left font-semibold text-gray-700">Product</th>
                        <th className="px-4 py-3 text-right font-semibold text-gray-700">Qty</th>
                        <th className="px-4 py-3 text-right font-semibold text-gray-700">Actual Price</th>
                        <th className="px-4 py-3 text-right font-semibold text-gray-700">Sold Price</th>
                        <th className="px-4 py-3 text-right font-semibold text-gray-700">Profit</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 bg-white">
                      {report.rows.map((row, index) => (
                        <tr key={`${row.saleId}-${index}`} className="hover:bg-gray-50">
                          <td className="whitespace-nowrap px-4 py-3 text-gray-600">
                            {row.date
                              ? row.date.toLocaleTimeString('en-IN', {
                                  hour: '2-digit',
                                  minute: '2-digit',
                                })
                              : '—'}
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-medium text-gray-900">{row.productName}</span>
                              <span
                                className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${
                                  row.sourceLabel === 'Manual'
                                    ? 'bg-amber-100 text-amber-800'
                                    : 'bg-blue-50 text-blue-700'
                                }`}
                              >
                                {row.sourceLabel}
                              </span>
                            </div>
                          </td>
                          <td className="whitespace-nowrap px-4 py-3 text-right text-gray-700">
                            {row.quantity}
                          </td>
                          <td className="whitespace-nowrap px-4 py-3 text-right text-gray-700">
                            {row.hasCostData && row.actualPrice !== null
                              ? formatCurrency(row.actualPrice)
                              : '—'}
                          </td>
                          <td className="whitespace-nowrap px-4 py-3 text-right text-gray-900">
                            {formatCurrency(row.soldPrice)}
                          </td>
                          <td
                            className={`whitespace-nowrap px-4 py-3 text-right font-medium ${
                              row.profit < 0 ? 'text-red-600' : 'text-emerald-700'
                            }`}
                          >
                            {row.hasCostData ? formatCurrency(row.profit) : `${formatCurrency(0)}*`}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot className="border-t-2 border-gray-200 bg-gray-50 font-semibold text-gray-900">
                      <tr>
                        <td className="px-4 py-3" colSpan={2}>
                          Totals ({report.saleCount} sale{report.saleCount === 1 ? '' : 's'})
                        </td>
                        <td className="px-4 py-3 text-right">{report.totalQuantity}</td>
                        <td className="px-4 py-3 text-right">
                          {formatCurrency(report.totalActualAmount)}
                        </td>
                        <td className="px-4 py-3 text-right">
                          {formatCurrency(report.totalSoldAmount)}
                        </td>
                        <td
                          className={`px-4 py-3 text-right ${
                            report.totalProfit < 0 ? 'text-red-600' : 'text-emerald-700'
                          }`}
                        >
                          {formatCurrency(report.totalProfit)}
                        </td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              )}

              {report.missingCostRows > 0 && (
                <p className="mt-2 text-xs text-gray-500">
                  * {report.missingCostRows} item{report.missingCostRows === 1 ? '' : 's'} lacked an actual/cost price and {report.missingCostRows === 1 ? 'is' : 'are'} counted at {formatCurrency(0)} profit (actual treated as sold).
                </p>
              )}
            </div>

            {/* Profit Allocation */}
            <div>
              <h3 className="mb-3 text-base font-semibold text-gray-900">Profit Allocation</h3>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                {report.allocations.map((allocation) => (
                  <div
                    key={allocation.label}
                    className="rounded-xl border border-gray-200 bg-gray-50 p-4"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="min-w-0 break-words text-sm font-medium text-gray-900">
                        {allocation.label}
                      </p>
                      <span className="flex-shrink-0 rounded-full bg-gray-900 px-2.5 py-0.5 text-xs font-semibold text-white">
                        {allocation.percentage}%
                      </span>
                    </div>
                    <p
                      className={`mt-2 break-words text-xl font-bold ${
                        allocation.amount < 0 ? 'text-red-600' : 'text-gray-900'
                      }`}
                    >
                      {formatCurrency(allocation.amount)}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      <SendDailyReportEmailModal
        isOpen={showEmailModal}
        report={report}
        onClose={() => setShowEmailModal(false)}
      />
    </>
  );
}
