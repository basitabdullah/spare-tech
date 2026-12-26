// filepath: src/pages/SalesHistory.tsx
import { useEffect, useMemo, useState } from 'react';
import { collection, deleteDoc, doc, getDocs, orderBy, query } from 'firebase/firestore';
import {
  Calendar,
  CalendarDays,
  Check,
  DollarSign,
  Edit,
  FileText,
  Plus,
  ReceiptText,
  Search,
  ShoppingCart,
  Trash2,
  User,
} from 'lucide-react';
import { db } from '../firebase/config';
import { formatCurrency } from '../lib/currency';
import {
  getItemProfit,
  getSaleItems,
  getSaleProfit,
  getSaleTotalQuantity,
  isManualSale,
  mapSaleDoc,
  MONTH_OPTIONS,
  toFiniteNumber,
} from '../lib/sales';
import { Sale } from '../lib/types';
import ManualSaleModal from '../components/ManualSaleModal';
import MonthlyReportModal from '../components/MonthlyReportModal';
import DailyReportModal from '../components/DailyReportModal';

export default function SalesHistory() {
  const [sales, setSales] = useState<Sale[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedYear, setSelectedYear] = useState('all');
  const [selectedMonth, setSelectedMonth] = useState('all');
  const [showManualModal, setShowManualModal] = useState(false);
  const [editingSale, setEditingSale] = useState<Sale | null>(null);
  const [showReportModal, setShowReportModal] = useState(false);
  const [showDailyReportModal, setShowDailyReportModal] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState('');

  useEffect(() => {
    void fetchSales();
  }, []);

  const showToast = (message: string) => {
    setToastMessage(message);
    window.setTimeout(() => {
      setToastMessage((current) => (current === message ? '' : current));
    }, 2800);
  };

  const fetchSales = async () => {
    try {
      const salesQuery = query(collection(db, 'sales'), orderBy('saleDate', 'desc'));
      const snapshot = await getDocs(salesQuery);
      const nextSales = snapshot.docs.map((saleDoc) =>
        mapSaleDoc(saleDoc.id, saleDoc.data() as Record<string, unknown>)
      );

      setSales(nextSales);
    } catch (error) {
      console.error('Error loading sales history:', error);
    } finally {
      setLoading(false);
    }
  };

  const salesUpToNow = useMemo(() => {
    const now = new Date();
    return sales.filter((sale) => !sale.saleDate || sale.saleDate <= now);
  }, [sales]);

  const availableYears = useMemo(() => {
    const years = new Set<number>();

    salesUpToNow.forEach((sale) => {
      if (sale.saleDate) {
        years.add(sale.saleDate.getFullYear());
      }
    });

    return Array.from(years).sort((left, right) => right - left);
  }, [salesUpToNow]);

  const filteredSales = useMemo(() => {
    const normalizedQuery = searchQuery.trim().toLowerCase();

    return salesUpToNow.filter((sale) => {
      if (selectedYear !== 'all') {
        if (!sale.saleDate || sale.saleDate.getFullYear() !== Number(selectedYear)) {
          return false;
        }
      }

      if (selectedMonth !== 'all') {
        if (!sale.saleDate || sale.saleDate.getMonth() !== Number(selectedMonth)) {
          return false;
        }
      }

      if (!normalizedQuery) {
        return true;
      }

      const items = getSaleItems(sale);
      const itemSearch = items.some(
        (item) =>
          item.productName.toLowerCase().includes(normalizedQuery) ||
          item.productCode.toLowerCase().includes(normalizedQuery)
      );
      const customerSearch = [sale.customerName, sale.customerPhone, sale.customerEmail]
        .filter(Boolean)
        .some((value) => value?.toLowerCase().includes(normalizedQuery));

      return itemSearch || customerSearch;
    });
  }, [salesUpToNow, searchQuery, selectedMonth, selectedYear]);

  const totalRevenue = useMemo(
    () => salesUpToNow.reduce((sum, sale) => sum + sale.totalAmount, 0),
    [salesUpToNow]
  );

  const totalItems = useMemo(
    () => salesUpToNow.reduce((sum, sale) => sum + getSaleTotalQuantity(sale), 0),
    [salesUpToNow]
  );

  const handleEditSale = (sale: Sale) => {
    setEditingSale(sale);
    setShowManualModal(true);
  };

  const handleDeleteSale = async (sale: Sale) => {
    const label = sale.productName || getSaleItems(sale)[0]?.productName || 'this sale';
    if (!window.confirm(`Delete "${label}" (${formatCurrency(sale.totalAmount)})?`)) {
      return;
    }

    setDeletingId(sale.id);
    try {
      await deleteDoc(doc(db, 'sales', sale.id));
      showToast('Sale deleted successfully.');
      await fetchSales();
    } catch (error) {
      console.error('Error deleting sale:', error);
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="p-4 sm:p-6">
      {toastMessage && (
        <div className="fixed left-4 right-4 top-20 z-50 flex items-center justify-center gap-2 rounded-lg bg-green-600 px-5 py-3 text-sm font-medium text-white shadow-lg sm:left-auto sm:right-4 sm:top-4 sm:text-base">
          <Check className="h-5 w-5 flex-shrink-0" />
          {toastMessage}
        </div>
      )}

      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold text-gray-900 sm:text-2xl">All Sales</h1>
          <p className="text-sm text-gray-600 sm:text-base">Browse every recorded sale up to today.</p>
        </div>
        <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap">
          <button
            type="button"
            onClick={() => setShowDailyReportModal(true)}
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm font-medium text-gray-800 transition hover:bg-gray-50"
          >
            <CalendarDays className="h-4 w-4" />
            Daily Report
          </button>
          <button
            type="button"
            onClick={() => setShowReportModal(true)}
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm font-medium text-gray-800 transition hover:bg-gray-50"
          >
            <FileText className="h-4 w-4" />
            Monthly Report
          </button>
          <button
            type="button"
            onClick={() => {
              setEditingSale(null);
              setShowManualModal(true);
            }}
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-blue-700"
          >
            <Plus className="h-5 w-5" />
            Add Manual Sale
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="mb-6 grid w-full grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 md:grid-cols-[minmax(0,1.6fr)_minmax(0,0.7fr)_minmax(0,0.7fr)]">
        <div className="sm:col-span-2 md:col-span-1">
          <label className="mb-1.5 block text-sm font-medium text-gray-700 sm:mb-2">Search sales</label>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by product, code, customer..."
              className="min-h-[44px] w-full rounded-lg border border-gray-300 py-3 pl-10 pr-4 text-base outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>
        <div>
          <label className="mb-1.5 block text-sm font-medium text-gray-700 sm:mb-2">Month</label>
          <select
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            className="min-h-[44px] w-full rounded-lg border border-gray-300 bg-white px-4 py-3 text-base outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500"
          >
            <option value="all">All months</option>
            {MONTH_OPTIONS.map((month) => (
              <option key={month.value} value={month.value.toString()}>
                {month.label}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="mb-1.5 block text-sm font-medium text-gray-700 sm:mb-2">Year</label>
          <select
            value={selectedYear}
            onChange={(e) => setSelectedYear(e.target.value)}
            className="min-h-[44px] w-full rounded-lg border border-gray-300 bg-white px-4 py-3 text-base outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500"
          >
            <option value="all">All years</option>
            {availableYears.map((year) => (
              <option key={year} value={year.toString()}>
                {year}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Summary KPIs */}
      <div className="mb-6 grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4">
        <div className="rounded-xl bg-gradient-to-br from-blue-500 to-blue-600 p-4 text-white sm:p-6">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs text-blue-100 sm:text-sm">Revenue To Date</p>
              <p className="mt-1 break-words text-2xl font-bold sm:text-3xl">{formatCurrency(totalRevenue)}</p>
            </div>
            <DollarSign className="h-8 w-8 flex-shrink-0 text-blue-200 sm:h-10 sm:w-10" />
          </div>
        </div>
        <div className="rounded-xl bg-gradient-to-br from-green-500 to-green-600 p-4 text-white sm:p-6">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs text-green-100 sm:text-sm">Items Sold To Date</p>
              <p className="mt-1 break-words text-2xl font-bold sm:text-3xl">{totalItems}</p>
            </div>
            <ShoppingCart className="h-8 w-8 flex-shrink-0 text-green-200 sm:h-10 sm:w-10" />
          </div>
        </div>
        <div className="rounded-xl bg-gradient-to-br from-purple-500 to-purple-600 p-4 text-white sm:p-6">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs text-purple-100 sm:text-sm">Transactions To Date</p>
              <p className="mt-1 break-words text-2xl font-bold sm:text-3xl">{salesUpToNow.length}</p>
            </div>
            <ReceiptText className="h-8 w-8 flex-shrink-0 text-purple-200 sm:h-10 sm:w-10" />
          </div>
        </div>
      </div>

      {/* History List */}
      <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm sm:p-6">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-2 sm:mb-6">
          <div>
            <h2 className="text-lg font-bold text-gray-900 sm:text-xl">Sales History</h2>
            <p className="text-xs text-gray-500 sm:text-sm">Newest transactions appear first.</p>
          </div>
          <div className="text-xs font-medium text-gray-500 sm:text-sm">
            {filteredSales.length} transaction{filteredSales.length === 1 ? '' : 's'}
          </div>
        </div>

        {loading ? (
          <div className="py-12 text-center">
            <div className="mx-auto h-10 w-10 animate-spin rounded-full border-b-2 border-blue-600" />
          </div>
        ) : filteredSales.length === 0 ? (
          <div className="rounded-xl border border-dashed border-gray-300 bg-gray-50 px-4 py-10 text-center sm:px-6 sm:py-12">
            <ReceiptText className="mx-auto mb-4 h-12 w-12 text-gray-300" />
            <p className="text-lg font-semibold text-gray-900">No sales found</p>
            <p className="mt-2 text-sm text-gray-500 sm:text-base">
              {sales.length === 0
                ? 'Sales you record will show up here.'
                : 'Try changing your search, month, or year filters to see more transactions.'}
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {filteredSales.map((sale) => {
              const items = getSaleItems(sale);
              const totalQuantity = getSaleTotalQuantity(sale);
              const manual = isManualSale(sale);
              const { profit, hasCostData } = getSaleProfit(sale);

              return (
                <div
                  key={sale.id}
                  className="rounded-xl border border-gray-200 bg-gray-50/70 p-3.5 sm:p-5"
                >
                  <div className="grid gap-3 sm:gap-4 lg:grid-cols-[minmax(0,1fr)_240px] lg:items-stretch">
                    <div className="min-w-0 flex-1">
                      <div className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-gray-500 sm:text-sm">
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="h-4 w-4" />
                          {sale.saleDate?.toLocaleDateString([], {
                            year: 'numeric',
                            month: 'short',
                            day: 'numeric',
                          }) ?? 'Date unavailable'}
                        </span>
                        <span>
                          {sale.saleDate?.toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit',
                          }) ?? ''}
                        </span>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                            manual
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-blue-50 text-blue-700'
                          }`}
                        >
                          {manual ? 'Manual Sale' : 'Catalog Sale'}
                        </span>
                      </div>

                      <div className="space-y-2.5 sm:space-y-3">
                        {items.map((item, idx) => {
                          const hasItemCost = toFiniteNumber(item.actualPrice) !== undefined;
                          const itemProfit = getItemProfit(item);

                          return (
                            <div
                              key={`${sale.id}-${item.productId}-${idx}`}
                              className="rounded-lg bg-white p-3 shadow-sm sm:p-4"
                            >
                              <div className="flex flex-col gap-1.5 sm:flex-row sm:items-start sm:justify-between sm:gap-3">
                                <div className="min-w-0">
                                  <p className="break-words text-sm font-semibold text-gray-900 sm:text-base">
                                    {item.productName}
                                  </p>
                                  <p className="text-xs text-gray-500 sm:text-sm">
                                    {item.productCode}
                                    {' · Cost: '}
                                    {hasItemCost ? formatCurrency(item.actualPrice!) : '—'}
                                  </p>
                                </div>
                                <div className="text-left sm:flex-shrink-0 sm:text-right">
                                  <p className="text-sm font-semibold text-gray-900 sm:text-base">
                                    {formatCurrency(item.lineTotal)}
                                  </p>
                                  <p className="text-xs text-gray-500 sm:text-sm">
                                    {item.quantity} x {formatCurrency(item.unitPrice)}
                                  </p>
                                  <p
                                    className={`text-xs font-medium ${
                                      hasItemCost
                                        ? itemProfit < 0
                                          ? 'text-red-600'
                                          : 'text-emerald-700'
                                        : 'text-gray-400'
                                    }`}
                                  >
                                    Profit: {hasItemCost ? formatCurrency(itemProfit) : '—'}
                                  </p>
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      {(sale.customerName || sale.customerPhone || sale.customerEmail) && (
                        <div className="mt-3 rounded-lg border border-gray-200 bg-white px-3.5 py-3 sm:mt-4 sm:px-4">
                          <p className="mb-1 inline-flex items-center gap-2 text-xs font-medium text-gray-700 sm:text-sm">
                            <User className="h-4 w-4 flex-shrink-0" />
                            Customer
                          </p>
                          <p className="break-words text-xs text-gray-500 sm:text-sm">
                            {[sale.customerName, sale.customerPhone, sale.customerEmail]
                              .filter(Boolean)
                              .join(' | ')}
                          </p>
                        </div>
                      )}
                    </div>

                    <div className="flex flex-col justify-between gap-3 rounded-xl bg-white px-4 py-3.5 shadow-sm lg:h-full lg:px-5 lg:py-4">
                      <div className="flex flex-row items-center justify-between gap-3 lg:flex-col lg:items-end lg:gap-0 lg:text-right">
                        <div>
                          <p className="text-xs text-gray-500 sm:text-sm">Transaction Total</p>
                          <p className="mt-0.5 text-xl font-bold text-gray-900 sm:text-2xl lg:mt-1">
                            {formatCurrency(sale.totalAmount)}
                          </p>
                          <p
                            className={`mt-1 text-xs font-medium sm:text-sm ${
                              hasCostData
                                ? profit < 0
                                  ? 'text-red-600'
                                  : 'text-emerald-700'
                                : 'text-gray-400'
                            }`}
                          >
                            Profit: {hasCostData ? formatCurrency(profit) : '—'}
                          </p>
                        </div>
                        <div className="text-right text-xs text-gray-500 sm:text-sm lg:mt-2">
                          <p>
                            {totalQuantity} item{totalQuantity === 1 ? '' : 's'}
                          </p>
                          <p>
                            {items.length} product{items.length === 1 ? '' : 's'}
                          </p>
                        </div>
                      </div>

                      <div className="flex gap-2 border-t border-gray-100 pt-3">
                        <button
                          type="button"
                          onClick={() => handleEditSale(sale)}
                          className="flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-lg bg-gray-100 px-3 text-sm font-medium text-gray-700 transition hover:bg-gray-200"
                        >
                          <Edit className="h-4 w-4" />
                          Edit
                        </button>
                        <button
                          type="button"
                          disabled={deletingId === sale.id}
                          onClick={() => void handleDeleteSale(sale)}
                          className="flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-lg bg-red-50 px-3 text-sm font-medium text-red-600 transition hover:bg-red-100 disabled:opacity-50"
                        >
                          <Trash2 className="h-4 w-4" />
                          Delete
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <ManualSaleModal
        isOpen={showManualModal}
        editingSale={editingSale}
        onClose={() => {
          setShowManualModal(false);
          setEditingSale(null);
        }}
        onSaved={(message) => {
          showToast(message);
          void fetchSales();
        }}
      />

      <MonthlyReportModal
        isOpen={showReportModal}
        sales={salesUpToNow}
        onClose={() => setShowReportModal(false)}
      />

      <DailyReportModal
        isOpen={showDailyReportModal}
        sales={salesUpToNow}
        onClose={() => setShowDailyReportModal(false)}
      />
    </div>
  );
}
