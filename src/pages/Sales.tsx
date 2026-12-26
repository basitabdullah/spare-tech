// filepath: src/pages/Sales.tsx
import { useEffect, useMemo, useState } from 'react';
import {
  collection,
  addDoc,
  deleteDoc,
  doc,
  getDocs,
  query,
  orderBy,
} from 'firebase/firestore';
import { db } from '../firebase/config';
import { formatCurrency } from '../lib/currency';
import {
  getSaleItems,
  getSaleProfit,
  getSaleTotalQuantity,
  isManualSale,
  mapSaleDoc,
  toFiniteNumber,
} from '../lib/sales';
import { Product, Sale, SaleInput, SaleLineItem } from '../lib/types';
import {
  Search,
  Plus,
  Minus,
  ShoppingCart,
  DollarSign,
  Calendar,
  Package,
  Check,
  X,
  Edit,
  Trash2,
  FileText,
  CalendarDays,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import ManualSaleModal from '../components/ManualSaleModal';
import MonthlyReportModal from '../components/MonthlyReportModal';
import DailyReportModal from '../components/DailyReportModal';

function createSaleLineItem(product: Product): SaleLineItem {
  const actualPrice = toFiniteNumber(product.actualPrice);
  const soldPrice = product.sellingPrice;
  const profit = actualPrice !== undefined ? soldPrice - actualPrice : 0;

  return {
    productId: product.id,
    productName: product.name,
    productCode: product.productCode,
    quantity: 1,
    ...(actualPrice !== undefined ? { actualPrice } : {}),
    unitPrice: soldPrice,
    soldPrice,
    lineTotal: soldPrice,
    profit,
    ...(product.image ? { image: product.image } : {}),
  };
}

function updateLineQuantity(item: SaleLineItem, quantity: number): SaleLineItem {
  const soldPrice = toFiniteNumber(item.soldPrice) ?? item.unitPrice;
  const actualPrice = toFiniteNumber(item.actualPrice);
  const lineTotal = quantity * soldPrice;
  const profit = actualPrice !== undefined ? (soldPrice - actualPrice) * quantity : 0;

  return {
    ...item,
    quantity,
    lineTotal,
    profit,
  };
}

export default function Sales() {
  const [products, setProducts] = useState<Product[]>([]);
  const [allSales, setAllSales] = useState<Sale[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [saleItems, setSaleItems] = useState<SaleLineItem[]>([]);
  const [showProductSearch, setShowProductSearch] = useState(false);
  const [processingSale, setProcessingSale] = useState(false);
  const [toastMessage, setToastMessage] = useState('');
  const [showManualModal, setShowManualModal] = useState(false);
  const [editingSale, setEditingSale] = useState<Sale | null>(null);
  const [showReportModal, setShowReportModal] = useState(false);
  const [showDailyReportModal, setShowDailyReportModal] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [customerDetails, setCustomerDetails] = useState({
    customerName: '',
    customerPhone: '',
    customerEmail: '',
  });

  useEffect(() => {
    void fetchData();
  }, []);

  const showToast = (message: string) => {
    setToastMessage(message);
    window.setTimeout(() => {
      setToastMessage((current) => (current === message ? '' : current));
    }, 2800);
  };

  const fetchData = async () => {
    try {
      const productsQuery = query(collection(db, 'products'), orderBy('name'));
      const salesQuery = query(collection(db, 'sales'), orderBy('saleDate', 'desc'));
      const [productsSnapshot, salesSnapshot] = await Promise.all([
        getDocs(productsQuery),
        getDocs(salesQuery),
      ]);

      const productsData = productsSnapshot.docs.map((productDoc) => ({
        id: productDoc.id,
        ...productDoc.data(),
        createdAt: productDoc.data().createdAt?.toDate?.(),
        updatedAt: productDoc.data().updatedAt?.toDate?.(),
      })) as Product[];
      setProducts(productsData);

      const now = new Date();
      const salesData = salesSnapshot.docs
        .map((saleDoc) => mapSaleDoc(saleDoc.id, saleDoc.data() as Record<string, unknown>))
        .filter((sale) => !sale.saleDate || sale.saleDate <= now);
      setAllSales(salesData);
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  const monthlySales = useMemo(() => {
    const now = new Date();
    const currentYear = now.getFullYear();
    const currentMonth = now.getMonth();

    return allSales.filter(
      (sale) =>
        sale.saleDate &&
        sale.saleDate.getFullYear() === currentYear &&
        sale.saleDate.getMonth() === currentMonth
    );
  }, [allSales]);

  const todaySales = useMemo(() => {
    const today = new Date();
    const startOfToday = new Date(today.getFullYear(), today.getMonth(), today.getDate());

    return allSales.filter((sale) => sale.saleDate && sale.saleDate >= startOfToday);
  }, [allSales]);

  const filteredProducts = useMemo(() => {
    const normalizedQuery = searchQuery.trim().toLowerCase();

    if (!normalizedQuery) {
      return products;
    }

    return products.filter(
      (product) =>
        product.name.toLowerCase().includes(normalizedQuery) ||
        product.productCode.toLowerCase().includes(normalizedQuery)
    );
  }, [products, searchQuery]);

  const saleTotal = useMemo(
    () => saleItems.reduce((sum, item) => sum + item.lineTotal, 0),
    [saleItems]
  );

  const saleQuantity = useMemo(
    () => saleItems.reduce((sum, item) => sum + item.quantity, 0),
    [saleItems]
  );

  const handleSelectProduct = (product: Product) => {
    setSaleItems((prev) => {
      const existingItem = prev.find((item) => item.productId === product.id);

      if (existingItem) {
        return prev.map((item) =>
          item.productId === product.id ? updateLineQuantity(item, item.quantity + 1) : item
        );
      }

      return [...prev, createSaleLineItem(product)];
    });

    setSearchQuery('');
    setShowProductSearch(false);
  };

  const handleItemQuantityChange = (productId: string, nextQuantity: number) => {
    setSaleItems((prev) =>
      prev.map((item) =>
        item.productId === productId ? updateLineQuantity(item, Math.max(1, nextQuantity)) : item
      )
    );
  };

  const handleRemoveItem = (productId: string) => {
    setSaleItems((prev) => prev.filter((item) => item.productId !== productId));
  };

  const handleCustomerDetailsChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setCustomerDetails((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleMakeSale = async () => {
    if (saleItems.length === 0) {
      return;
    }

    setProcessingSale(true);

    try {
      const cleanedCustomerDetails = {
        customerName: customerDetails.customerName.trim(),
        customerPhone: customerDetails.customerPhone.trim(),
        customerEmail: customerDetails.customerEmail.trim(),
      };

      const items = saleItems.map((item) => {
        const soldPrice = toFiniteNumber(item.soldPrice) ?? item.unitPrice;
        const actualPrice = toFiniteNumber(item.actualPrice);
        const lineTotal = item.quantity * soldPrice;
        const profit = actualPrice !== undefined ? (soldPrice - actualPrice) * item.quantity : 0;

        return {
          productId: item.productId,
          productName: item.productName,
          productCode: item.productCode,
          quantity: item.quantity,
          ...(actualPrice !== undefined ? { actualPrice } : {}),
          unitPrice: soldPrice,
          soldPrice,
          lineTotal,
          profit,
          ...(item.image ? { image: item.image } : {}),
        };
      });

      const totalActualAmount = items.reduce(
        (sum, item) => sum + (item.actualPrice ?? item.unitPrice) * item.quantity,
        0
      );
      const totalAmount = items.reduce((sum, item) => sum + item.lineTotal, 0);
      const totalProfit = items.reduce((sum, item) => sum + (item.profit ?? 0), 0);

      const saleData: SaleInput = {
        source: 'catalog',
        items,
        ...(cleanedCustomerDetails.customerName
          ? { customerName: cleanedCustomerDetails.customerName }
          : {}),
        ...(cleanedCustomerDetails.customerPhone
          ? { customerPhone: cleanedCustomerDetails.customerPhone }
          : {}),
        ...(cleanedCustomerDetails.customerEmail
          ? { customerEmail: cleanedCustomerDetails.customerEmail }
          : {}),
        quantity: items.reduce((sum, item) => sum + item.quantity, 0),
        totalActualAmount,
        totalAmount,
        profit: totalProfit,
      };

      const firstItem = items[0];

      await addDoc(collection(db, 'sales'), {
        source: 'catalog',
        ...(items.length === 1 && firstItem
          ? {
              productId: firstItem.productId,
              productName: firstItem.productName,
              productCode: firstItem.productCode,
              unitPrice: firstItem.unitPrice,
              soldPrice: firstItem.soldPrice,
              ...(firstItem.actualPrice !== undefined ? { actualPrice: firstItem.actualPrice } : {}),
            }
          : {}),
        items: saleData.items,
        ...(saleData.customerName ? { customerName: saleData.customerName } : {}),
        ...(saleData.customerPhone ? { customerPhone: saleData.customerPhone } : {}),
        ...(saleData.customerEmail ? { customerEmail: saleData.customerEmail } : {}),
        quantity: saleData.quantity,
        totalActualAmount: saleData.totalActualAmount,
        totalAmount: saleData.totalAmount,
        profit: saleData.profit,
        saleDate: new Date(),
        createdAt: new Date(),
      });

      showToast('Sale completed successfully!');

      setSaleItems([]);
      setCustomerDetails({
        customerName: '',
        customerPhone: '',
        customerEmail: '',
      });
      await fetchData();
    } catch (error) {
      console.error('Error making sale:', error);
    } finally {
      setProcessingSale(false);
    }
  };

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
      await fetchData();
    } catch (error) {
      console.error('Error deleting sale:', error);
    } finally {
      setDeletingId(null);
    }
  };

  const getTotalSales = () => {
    return monthlySales.reduce((sum, sale) => sum + sale.totalAmount, 0);
  };

  const getTotalItems = () => {
    return monthlySales.reduce((sum, sale) => sum + getSaleTotalQuantity(sale), 0);
  };

  return (
    <div className="p-4 sm:p-6">
      {toastMessage && (
        <div className="fixed left-4 right-4 top-20 z-50 flex items-center justify-center gap-2 rounded-lg bg-green-600 px-5 py-3 text-sm font-medium text-white shadow-lg sm:left-auto sm:right-4 sm:top-4 sm:text-base">
          <Check className="h-5 w-5 flex-shrink-0" />
          {toastMessage}
        </div>
      )}

      {/* Header + Actions */}
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold text-gray-900 sm:text-2xl">Sales</h1>
          <p className="text-sm text-gray-600 sm:text-base">
            Record catalog or manual sales and generate daily or monthly reports.
          </p>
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

      {/* Monthly KPIs */}
      <div className="mb-6 grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4">
        <div className="rounded-xl bg-gradient-to-br from-blue-500 to-blue-600 p-4 text-white sm:p-6">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs text-blue-100 sm:text-sm">This Month's Revenue</p>
              <p className="mt-1 break-words text-2xl font-bold sm:text-3xl">{formatCurrency(getTotalSales())}</p>
            </div>
            <DollarSign className="h-8 w-8 flex-shrink-0 text-blue-200 sm:h-10 sm:w-10" />
          </div>
        </div>
        <div className="rounded-xl bg-gradient-to-br from-green-500 to-green-600 p-4 text-white sm:p-6">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs text-green-100 sm:text-sm">Items Sold This Month</p>
              <p className="mt-1 break-words text-2xl font-bold sm:text-3xl">{getTotalItems()}</p>
            </div>
            <ShoppingCart className="h-8 w-8 flex-shrink-0 text-green-200 sm:h-10 sm:w-10" />
          </div>
        </div>
        <div className="rounded-xl bg-gradient-to-br from-purple-500 to-purple-600 p-4 text-white sm:p-6">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs text-purple-100 sm:text-sm">Transactions This Month</p>
              <p className="mt-1 break-words text-2xl font-bold sm:text-3xl">{monthlySales.length}</p>
            </div>
            <Calendar className="h-8 w-8 flex-shrink-0 text-purple-200 sm:h-10 sm:w-10" />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2 lg:items-start">
        <div className="min-w-0 rounded-xl border border-gray-200 bg-white p-4 shadow-sm sm:p-6 lg:max-h-[calc(100vh-11rem)] lg:overflow-y-auto">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-2 sm:mb-6">
            <h2 className="text-lg font-bold text-gray-900 sm:text-xl">Make a Sale</h2>
            <button
              type="button"
              onClick={() => {
                setEditingSale(null);
                setShowManualModal(true);
              }}
              className="inline-flex min-h-[44px] items-center gap-1 text-sm font-medium text-blue-600 transition hover:text-blue-700"
            >
              <Plus className="h-4 w-4" />
              Unlisted item? Manual sale
            </button>
          </div>

          <div className="mb-6">
            <label className="mb-2 block text-sm font-medium text-gray-700">Add Products</label>
            <div className="relative">
              <button
                type="button"
                onClick={() => setShowProductSearch((prev) => !prev)}
                className="flex min-h-[48px] w-full items-center gap-3 rounded-lg border border-gray-300 px-3.5 py-3 text-left transition hover:bg-gray-50 sm:p-4"
              >
                <Search className="h-5 w-5 flex-shrink-0 text-gray-400" />
                <span className="truncate text-sm text-gray-500 sm:text-base">
                  Search and add products to this sale...
                </span>
              </button>

              {showProductSearch && (
                <div className="absolute left-0 right-0 top-full z-20 mt-2 max-h-72 overflow-y-auto rounded-lg border border-gray-200 bg-white shadow-lg">
                  <div className="sticky top-0 border-b bg-white p-3">
                    <input
                      type="text"
                      placeholder="Search products..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="min-h-[44px] w-full rounded-lg border border-gray-300 px-3 py-2 text-base outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500"
                      autoFocus
                    />
                  </div>
                  {filteredProducts.length === 0 ? (
                    <div className="p-4 text-center text-gray-500">No products found</div>
                  ) : (
                    filteredProducts.map((product) => (
                      <button
                        key={product.id}
                        type="button"
                        onClick={() => handleSelectProduct(product)}
                        className="flex min-h-[44px] w-full items-center gap-3 p-3 text-left transition hover:bg-gray-50"
                      >
                        <div className="h-10 w-10 flex-shrink-0 overflow-hidden rounded-lg bg-gray-200">
                          {product.image ? (
                            <img
                              src={product.image}
                              alt={product.name}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center">
                              <Package className="h-4 w-4 text-gray-400" />
                            </div>
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium text-gray-900 sm:text-base">{product.name}</p>
                          <p className="truncate text-xs text-gray-500 sm:text-sm">{product.productCode}</p>
                        </div>
                        <span className="flex-shrink-0 text-sm font-bold text-blue-600 sm:text-base">
                          {formatCurrency(product.sellingPrice)}
                        </span>
                      </button>
                    ))
                  )}
                </div>
              )}
            </div>
            <p className="mt-2 text-xs text-gray-500">
              Selecting the same product again increases its quantity in the sale.
            </p>
          </div>

          <div className="mb-6">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <label className="block text-sm font-medium text-gray-700">Sale Items</label>
              {saleItems.length > 0 && (
                <span className="text-xs text-gray-500 sm:text-sm">
                  {saleItems.length} product{saleItems.length === 1 ? '' : 's'} in cart
                </span>
              )}
            </div>

            {saleItems.length === 0 ? (
              <div className="rounded-lg border border-dashed border-gray-300 bg-gray-50 px-4 py-8 text-center">
                <ShoppingCart className="mx-auto mb-3 h-10 w-10 text-gray-300" />
                <p className="font-medium text-gray-600">No products added yet</p>
                <p className="mt-1 text-sm text-gray-500">
                  Start by searching above and adding products to this sale.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {saleItems.map((item) => (
                  <div
                    key={item.productId}
                    className="rounded-lg border border-gray-200 bg-gray-50 p-3 sm:p-4"
                  >
                    <div className="flex items-start gap-3 sm:gap-4">
                      <div className="h-14 w-14 flex-shrink-0 overflow-hidden rounded-lg bg-gray-200 sm:h-16 sm:w-16">
                        {item.image ? (
                          <img
                            src={item.image}
                            alt={item.productName}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center">
                            <Package className="h-6 w-6 text-gray-400" />
                          </div>
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="truncate text-xs text-gray-500 sm:text-sm">{item.productCode}</p>
                            <p className="break-words text-sm font-semibold text-gray-900 sm:text-base">{item.productName}</p>
                            <p className="text-xs font-medium text-blue-600 sm:text-sm">
                              {formatCurrency(item.unitPrice)} each
                            </p>
                          </div>
                          <button
                            type="button"
                            aria-label={`Remove ${item.productName}`}
                            onClick={() => handleRemoveItem(item.productId)}
                            className="flex min-h-[44px] min-w-[44px] flex-shrink-0 items-center justify-center rounded-lg transition hover:bg-gray-200"
                          >
                            <X className="h-5 w-5 text-gray-500" />
                          </button>
                        </div>
                        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              aria-label={`Decrease quantity for ${item.productName}`}
                              onClick={() => handleItemQuantityChange(item.productId, item.quantity - 1)}
                              className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg bg-white transition hover:bg-gray-100"
                            >
                              <Minus className="h-4 w-4" />
                            </button>
                            <input
                              type="number"
                              min="1"
                              value={item.quantity}
                              onChange={(e) =>
                                handleItemQuantityChange(
                                  item.productId,
                                  Math.max(1, parseInt(e.target.value, 10) || 1)
                                )
                              }
                              className="min-h-[44px] w-16 rounded-lg border border-gray-300 px-2 py-2 text-center text-base font-semibold outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500 sm:w-20 sm:px-3"
                            />
                            <button
                              type="button"
                              aria-label={`Increase quantity for ${item.productName}`}
                              onClick={() => handleItemQuantityChange(item.productId, item.quantity + 1)}
                              className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg bg-white transition hover:bg-gray-100"
                            >
                              <Plus className="h-4 w-4" />
                            </button>
                          </div>
                          <p className="text-base font-bold text-gray-900 sm:text-lg">
                            {formatCurrency(item.lineTotal)}
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="mb-6">
            <label className="mb-2 block text-sm font-medium text-gray-700">
              Customer Details (Optional)
            </label>
            <div className="grid grid-cols-1 gap-3 sm:gap-4 md:grid-cols-2">
              <input
                type="text"
                name="customerName"
                value={customerDetails.customerName}
                onChange={handleCustomerDetailsChange}
                placeholder="Customer name"
                className="min-h-[44px] w-full rounded-lg border border-gray-300 px-4 py-3 text-base outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500"
              />
              <input
                type="tel"
                name="customerPhone"
                value={customerDetails.customerPhone}
                onChange={handleCustomerDetailsChange}
                placeholder="Phone number"
                className="min-h-[44px] w-full rounded-lg border border-gray-300 px-4 py-3 text-base outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <input
              type="email"
              name="customerEmail"
              value={customerDetails.customerEmail}
              onChange={handleCustomerDetailsChange}
              placeholder="Email address"
              className="mt-3 min-h-[44px] w-full rounded-lg border border-gray-300 px-4 py-3 text-base outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500 sm:mt-4"
            />
          </div>

          {saleItems.length > 0 && (
            <div className="mb-6 rounded-lg bg-blue-50 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-sm text-gray-700 sm:text-base">
                  Total ({saleQuantity} item{saleQuantity === 1 ? '' : 's'})
                </span>
                <span className="break-words text-2xl font-bold text-blue-600 sm:text-3xl">
                  {formatCurrency(saleTotal)}
                </span>
              </div>
            </div>
          )}

          <button
            type="button"
            onClick={handleMakeSale}
            disabled={saleItems.length === 0 || processingSale}
            className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-lg bg-green-600 px-4 py-3 text-base font-semibold text-white transition hover:bg-green-700 disabled:cursor-not-allowed disabled:bg-gray-300"
          >
            {processingSale ? (
              <div className="h-5 w-5 animate-spin rounded-full border-2 border-white border-t-transparent" />
            ) : (
              <Check className="h-5 w-5" />
            )}
            Complete Sale
          </button>
        </div>

        <div className="min-w-0 rounded-xl border border-gray-200 bg-white p-4 shadow-sm sm:p-6 lg:max-h-[calc(100vh-10rem)] lg:overflow-y-auto">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-2 sm:mb-6">
            <h2 className="text-lg font-bold text-gray-900 sm:text-xl">Today's Sales</h2>
            <Link
              to="/admin/sales/history"
              className="inline-flex min-h-[44px] items-center whitespace-nowrap text-sm font-medium text-blue-600 transition hover:text-blue-700"
            >
              View all sales
            </Link>
          </div>

          {loading ? (
            <div className="py-8 text-center">
              <div className="mx-auto h-8 w-8 animate-spin rounded-full border-b-2 border-blue-600"></div>
            </div>
          ) : todaySales.length === 0 ? (
            <div className="py-8 text-center">
              <ShoppingCart className="mx-auto mb-3 h-12 w-12 text-gray-300" />
              <p className="text-gray-500">No sales today</p>
            </div>
          ) : (
            <div className="space-y-3">
              {todaySales.map((sale) => {
                const items = getSaleItems(sale);
                const totalQuantity = getSaleTotalQuantity(sale);
                const primaryItem = items[0];
                const manual = isManualSale(sale);
                const { profit, hasCostData } = getSaleProfit(sale);

                return (
                  <div
                    key={sale.id}
                    className="rounded-xl border border-gray-100 bg-gray-50 p-3.5"
                  >
                    <div className="flex flex-wrap items-start gap-3 sm:flex-nowrap">
                      <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-green-100">
                        <Check className="h-5 w-5 text-green-600" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="truncate text-sm font-semibold text-gray-900 sm:text-base">
                            {primaryItem
                              ? items.length > 1
                                ? `${primaryItem.productName} +${items.length - 1} more`
                                : primaryItem.productName
                              : 'Sale'}
                          </p>
                          <span
                            className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${
                              manual
                                ? 'bg-amber-100 text-amber-800'
                                : 'bg-blue-50 text-blue-700'
                            }`}
                          >
                            {manual ? 'Manual' : 'Catalog'}
                          </span>
                        </div>
                        <div className="mt-1 space-y-1">
                          {items.slice(0, 2).map((item, idx) => (
                            <p key={`${item.productId}-${idx}`} className="break-words text-xs text-gray-500 sm:text-sm">
                              {item.quantity} x {item.productName} at {formatCurrency(item.unitPrice)}
                            </p>
                          ))}
                          {items.length > 2 && (
                            <p className="text-xs text-gray-500">
                              +{items.length - 2} more product{items.length - 2 === 1 ? '' : 's'}
                            </p>
                          )}
                        </div>
                        {(sale.customerName || sale.customerPhone || sale.customerEmail) && (
                          <p className="mt-1.5 break-words text-xs text-gray-500">
                            {[sale.customerName, sale.customerPhone, sale.customerEmail]
                              .filter(Boolean)
                              .join(' | ')}
                          </p>
                        )}
                      </div>
                      <div className="w-full flex-shrink-0 border-t border-gray-200 pt-2 text-left sm:w-auto sm:border-t-0 sm:pt-0 sm:text-right">
                        <p className="font-bold text-gray-900">{formatCurrency(sale.totalAmount)}</p>
                        <p
                          className={`text-xs font-medium ${
                            hasCostData
                              ? profit < 0
                                ? 'text-red-600'
                                : 'text-emerald-700'
                              : 'text-gray-400'
                          }`}
                        >
                          Profit: {hasCostData ? formatCurrency(profit) : '—'}
                        </p>
                        <p className="text-xs text-gray-500">
                          {totalQuantity} item{totalQuantity === 1 ? '' : 's'}
                          {' · '}
                          {sale.saleDate?.toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </p>
                      </div>
                    </div>

                    <div className="mt-3 flex gap-2 border-t border-gray-200/80 pt-3">
                      <button
                        type="button"
                        onClick={() => handleEditSale(sale)}
                        className="flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 text-sm font-medium text-gray-700 transition hover:bg-gray-100"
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
                );
              })}
            </div>
          )}
        </div>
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
          void fetchData();
        }}
      />

      <MonthlyReportModal
        isOpen={showReportModal}
        sales={allSales}
        onClose={() => setShowReportModal(false)}
      />

      <DailyReportModal
        isOpen={showDailyReportModal}
        sales={allSales}
        onClose={() => setShowDailyReportModal(false)}
      />
    </div>
  );
}
