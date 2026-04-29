// filepath: src/pages/SalesHistory.tsx
import { useEffect, useMemo, useState } from 'react';
import { collection, getDocs, orderBy, query } from 'firebase/firestore';
import { Calendar, DollarSign, ReceiptText, Search, ShoppingCart, User } from 'lucide-react';
import { db } from '../firebase/config';
import { formatCurrency } from '../lib/currency';
import { getSaleItems, getSaleTotalQuantity } from '../lib/sales';
import { Sale } from '../lib/types';

const MONTH_OPTIONS = [
  { value: '0', label: 'January' },
  { value: '1', label: 'February' },
  { value: '2', label: 'March' },
  { value: '3', label: 'April' },
  { value: '4', label: 'May' },
  { value: '5', label: 'June' },
  { value: '6', label: 'July' },
  { value: '7', label: 'August' },
  { value: '8', label: 'September' },
  { value: '9', label: 'October' },
  { value: '10', label: 'November' },
  { value: '11', label: 'December' },
] as const;

export default function SalesHistory() {
  const [sales, setSales] = useState<Sale[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedYear, setSelectedYear] = useState('all');
  const [selectedMonth, setSelectedMonth] = useState('all');

  useEffect(() => {
    const fetchSales = async () => {
      try {
        const salesQuery = query(collection(db, 'sales'), orderBy('saleDate', 'desc'));
        const snapshot = await getDocs(salesQuery);
        const nextSales = snapshot.docs.map((doc) => ({
          id: doc.id,
          ...doc.data(),
          saleDate: doc.data().saleDate?.toDate?.(),
          createdAt: doc.data().createdAt?.toDate?.(),
        })) as Sale[];

        setSales(nextSales);
      } catch (error) {
        console.error('Error loading sales history:', error);
      } finally {
        setLoading(false);
      }
    };

    void fetchSales();
  }, []);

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

  return (
    <div className="p-6">
      <div className="mb-8 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">All Sales</h1>
          <p className="text-gray-600">Browse every recorded sale up to today.</p>
        </div>
        <div className="grid w-full gap-4 md:max-w-3xl md:grid-cols-[minmax(0,1.6fr)_minmax(0,0.7fr)_minmax(0,0.7fr)]">
          <div>
            <label className="mb-2 block text-sm font-medium text-gray-700">Search sales</label>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by product, code, customer, phone, or email..."
                className="w-full rounded-lg border border-gray-300 py-3 pl-10 pr-4 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>
          <div>
            <label className="mb-2 block text-sm font-medium text-gray-700">Month</label>
            <select
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              className="w-full rounded-lg border border-gray-300 px-4 py-3 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500"
            >
              <option value="all">All months</option>
              {MONTH_OPTIONS.map((month) => (
                <option key={month.value} value={month.value}>
                  {month.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-2 block text-sm font-medium text-gray-700">Year</label>
            <select
              value={selectedYear}
              onChange={(e) => setSelectedYear(e.target.value)}
              className="w-full rounded-lg border border-gray-300 px-4 py-3 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500"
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
      </div>

      <div className="mb-6 grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="rounded-xl bg-gradient-to-br from-blue-500 to-blue-600 p-6 text-white">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-blue-100">Revenue To Date</p>
              <p className="mt-1 text-3xl font-bold">{formatCurrency(totalRevenue)}</p>
            </div>
            <DollarSign className="h-10 w-10 text-blue-200" />
          </div>
        </div>
        <div className="rounded-xl bg-gradient-to-br from-green-500 to-green-600 p-6 text-white">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-green-100">Items Sold To Date</p>
              <p className="mt-1 text-3xl font-bold">{totalItems}</p>
            </div>
            <ShoppingCart className="h-10 w-10 text-green-200" />
          </div>
        </div>
        <div className="rounded-xl bg-gradient-to-br from-purple-500 to-purple-600 p-6 text-white">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-purple-100">Transactions To Date</p>
              <p className="mt-1 text-3xl font-bold">{salesUpToNow.length}</p>
            </div>
            <ReceiptText className="h-10 w-10 text-purple-200" />
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
        <div className="mb-6 flex items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold text-gray-900">Sales History</h2>
            <p className="text-sm text-gray-500">Newest transactions appear first.</p>
          </div>
          <div className="text-sm text-gray-500">
            {filteredSales.length} transaction{filteredSales.length === 1 ? '' : 's'}
          </div>
        </div>

        {loading ? (
          <div className="py-12 text-center">
            <div className="mx-auto h-10 w-10 animate-spin rounded-full border-b-2 border-blue-600" />
          </div>
        ) : filteredSales.length === 0 ? (
          <div className="rounded-xl border border-dashed border-gray-300 bg-gray-50 px-6 py-12 text-center">
            <ReceiptText className="mx-auto mb-4 h-12 w-12 text-gray-300" />
            <p className="text-lg font-semibold text-gray-900">No sales found</p>
            <p className="mt-2 text-gray-500">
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

              return (
                <div
                  key={sale.id}
                  className="rounded-xl border border-gray-200 bg-gray-50/70 p-5"
                >
                  <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_220px] lg:items-stretch">
                    <div className="min-w-0 flex-1">
                      <div className="mb-3 flex flex-wrap items-center gap-3 text-sm text-gray-500">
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
                      </div>

                      <div className="space-y-3">
                        {items.map((item) => (
                          <div
                            key={`${sale.id}-${item.productId}`}
                            className="rounded-lg bg-white p-4 shadow-sm"
                          >
                            <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                              <div className="min-w-0">
                                <p className="font-semibold text-gray-900">{item.productName}</p>
                                <p className="text-sm text-gray-500">{item.productCode}</p>
                              </div>
                              <div className="text-left sm:text-right">
                                <p className="font-semibold text-gray-900">
                                  {formatCurrency(item.lineTotal)}
                                </p>
                                <p className="text-sm text-gray-500">
                                  {item.quantity} x {formatCurrency(item.unitPrice)}
                                </p>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>

                      {(sale.customerName || sale.customerPhone || sale.customerEmail) && (
                        <div className="mt-4 rounded-lg border border-gray-200 bg-white px-4 py-3">
                          <p className="mb-1 inline-flex items-center gap-2 text-sm font-medium text-gray-700">
                            <User className="h-4 w-4" />
                            Customer
                          </p>
                          <p className="text-sm text-gray-500">
                            {[sale.customerName, sale.customerPhone, sale.customerEmail]
                              .filter(Boolean)
                              .join(' | ')}
                          </p>
                        </div>
                      )}
                    </div>

                    <div className="flex h-full flex-col justify-center rounded-xl bg-white px-5 py-4 text-left shadow-sm lg:text-right">
                      <p className="text-sm text-gray-500">Transaction Total</p>
                      <p className="mt-1 text-2xl font-bold text-gray-900">
                        {formatCurrency(sale.totalAmount)}
                      </p>
                      <p className="mt-2 text-sm text-gray-500">
                        {totalQuantity} item{totalQuantity === 1 ? '' : 's'}
                      </p>
                      <p className="text-sm text-gray-500">
                        {items.length} product{items.length === 1 ? '' : 's'}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
