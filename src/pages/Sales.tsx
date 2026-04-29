// filepath: src/pages/Sales.tsx
import { useEffect, useMemo, useState } from 'react';
import {
  collection,
  addDoc,
  getDocs,
  query,
  orderBy,
  where,
} from 'firebase/firestore';
import { db } from '../firebase/config';
import { formatCurrency } from '../lib/currency';
import { getSaleItems, getSaleTotalQuantity } from '../lib/sales';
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
} from 'lucide-react';
import { Link } from 'react-router-dom';

function createSaleLineItem(product: Product): SaleLineItem {
  return {
    productId: product.id,
    productName: product.name,
    productCode: product.productCode,
    quantity: 1,
    unitPrice: product.sellingPrice,
    lineTotal: product.sellingPrice,
    ...(product.image ? { image: product.image } : {}),
  };
}

function updateLineQuantity(item: SaleLineItem, quantity: number): SaleLineItem {
  return {
    ...item,
    quantity,
    lineTotal: quantity * item.unitPrice,
  };
}

export default function Sales() {
  const [products, setProducts] = useState<Product[]>([]);
  const [monthlySales, setMonthlySales] = useState<Sale[]>([]);
  const [todaySales, setTodaySales] = useState<Sale[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [saleItems, setSaleItems] = useState<SaleLineItem[]>([]);
  const [showProductSearch, setShowProductSearch] = useState(false);
  const [processingSale, setProcessingSale] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [customerDetails, setCustomerDetails] = useState({
    customerName: '',
    customerPhone: '',
    customerEmail: '',
  });

  useEffect(() => {
    void fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const productsQuery = query(collection(db, 'products'), orderBy('name'));
      const productsSnapshot = await getDocs(productsQuery);
      const productsData = productsSnapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
        createdAt: doc.data().createdAt?.toDate(),
        updatedAt: doc.data().updatedAt?.toDate(),
      })) as Product[];
      setProducts(productsData);

      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const now = new Date();
      const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

      const monthlySalesQuery = query(
        collection(db, 'sales'),
        where('saleDate', '>=', monthStart),
        orderBy('saleDate', 'desc')
      );
      const monthlySalesSnapshot = await getDocs(monthlySalesQuery);
      const nextMonthlySales = monthlySalesSnapshot.docs
        .map((doc) => ({
          id: doc.id,
          ...doc.data(),
          saleDate: doc.data().saleDate?.toDate(),
          createdAt: doc.data().createdAt?.toDate(),
        }))
        .filter((sale) => !sale.saleDate || sale.saleDate <= now) as Sale[];
      setMonthlySales(nextMonthlySales);

      const todaySalesQuery = query(
        collection(db, 'sales'),
        where('saleDate', '>=', today),
        orderBy('saleDate', 'desc')
      );
      const todaySalesSnapshot = await getDocs(todaySalesQuery);
      const nextTodaySales = todaySalesSnapshot.docs
        .map((doc) => ({
          id: doc.id,
          ...doc.data(),
          saleDate: doc.data().saleDate?.toDate(),
          createdAt: doc.data().createdAt?.toDate(),
        }))
        .filter((sale) => !sale.saleDate || sale.saleDate <= now) as Sale[];
      setTodaySales(nextTodaySales);
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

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

      const items = saleItems.map((item) => ({
        productId: item.productId,
        productName: item.productName,
        productCode: item.productCode,
        quantity: item.quantity,
        unitPrice: item.unitPrice,
        lineTotal: item.quantity * item.unitPrice,
        ...(item.image ? { image: item.image } : {}),
      }));

      const saleData: SaleInput = {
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
        totalAmount: items.reduce((sum, item) => sum + item.lineTotal, 0),
      };

      const firstItem = items[0];

      await addDoc(collection(db, 'sales'), {
        ...(items.length === 1 && firstItem
          ? {
              productId: firstItem.productId,
              productName: firstItem.productName,
              productCode: firstItem.productCode,
              unitPrice: firstItem.unitPrice,
            }
          : {}),
        items: saleData.items,
        ...(saleData.customerName ? { customerName: saleData.customerName } : {}),
        ...(saleData.customerPhone ? { customerPhone: saleData.customerPhone } : {}),
        ...(saleData.customerEmail ? { customerEmail: saleData.customerEmail } : {}),
        quantity: saleData.quantity,
        totalAmount: saleData.totalAmount,
        saleDate: new Date(),
        createdAt: new Date(),
      });

      setShowSuccess(true);
      setTimeout(() => setShowSuccess(false), 2000);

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

  const getTotalSales = () => {
    return monthlySales.reduce((sum, sale) => sum + sale.totalAmount, 0);
  };

  const getTotalItems = () => {
    return monthlySales.reduce((sum, sale) => sum + getSaleTotalQuantity(sale), 0);
  };

  return (
    <div className="p-6">
      {showSuccess && (
        <div className="fixed right-4 top-4 z-50 flex items-center gap-2 rounded-lg bg-green-500 px-6 py-3 text-white shadow-lg animate-pulse">
          <Check className="h-5 w-5" />
          Sale completed successfully!
        </div>
      )}

      <div className="mb-6 grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="rounded-xl bg-gradient-to-br from-blue-500 to-blue-600 p-6 text-white">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-blue-100">This Month's Revenue</p>
              <p className="mt-1 text-3xl font-bold">{formatCurrency(getTotalSales())}</p>
            </div>
            <DollarSign className="h-10 w-10 text-blue-200" />
          </div>
        </div>
        <div className="rounded-xl bg-gradient-to-br from-green-500 to-green-600 p-6 text-white">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-green-100">Items Sold This Month</p>
              <p className="mt-1 text-3xl font-bold">{getTotalItems()}</p>
            </div>
            <ShoppingCart className="h-10 w-10 text-green-200" />
          </div>
        </div>
        <div className="rounded-xl bg-gradient-to-br from-purple-500 to-purple-600 p-6 text-white">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-purple-100">Transactions This Month</p>
              <p className="mt-1 text-3xl font-bold">{monthlySales.length}</p>
            </div>
            <Calendar className="h-10 w-10 text-purple-200" />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2 lg:items-start">
        <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm max-h-[calc(100vh-11rem)] overflow-y-auto">
          <h2 className="mb-6 text-xl font-bold text-gray-900">Make a Sale</h2>

          <div className="mb-6">
            <label className="mb-2 block text-sm font-medium text-gray-700">Add Products</label>
            <div className="relative">
              <button
                type="button"
                onClick={() => setShowProductSearch((prev) => !prev)}
                className="flex w-full items-center gap-3 rounded-lg border border-gray-300 p-4 transition hover:bg-gray-50"
              >
                <Search className="h-5 w-5 text-gray-400" />
                <span className="text-gray-500">Search and add products to this sale...</span>
              </button>

              {showProductSearch && (
                <div className="absolute left-0 right-0 top-full z-10 mt-2 max-h-72 overflow-y-auto rounded-lg border border-gray-200 bg-white shadow-lg">
                  <div className="border-b p-3">
                    <input
                      type="text"
                      placeholder="Search products..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="w-full rounded-lg border border-gray-300 px-3 py-2 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500"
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
                        className="flex w-full items-center gap-3 p-3 text-left transition hover:bg-gray-50"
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
                          <p className="truncate font-medium text-gray-900">{product.name}</p>
                          <p className="text-sm text-gray-500">{product.productCode}</p>
                        </div>
                        <span className="font-bold text-blue-600">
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
            <div className="mb-3 flex items-center justify-between">
              <label className="block text-sm font-medium text-gray-700">Sale Items</label>
              {saleItems.length > 0 && (
                <span className="text-sm text-gray-500">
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
                    className="rounded-lg border border-gray-200 bg-gray-50 p-4"
                  >
                    <div className="flex items-start gap-4">
                      <div className="h-16 w-16 flex-shrink-0 overflow-hidden rounded-lg bg-gray-200">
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
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <p className="text-sm text-gray-500">{item.productCode}</p>
                            <p className="font-semibold text-gray-900">{item.productName}</p>
                            <p className="text-sm font-medium text-blue-600">
                              {formatCurrency(item.unitPrice)} each
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleRemoveItem(item.productId)}
                            className="rounded-lg p-2 transition hover:bg-gray-200"
                          >
                            <X className="h-5 w-5 text-gray-500" />
                          </button>
                        </div>
                        <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
                          <div className="flex items-center gap-3">
                            <button
                              type="button"
                              onClick={() => handleItemQuantityChange(item.productId, item.quantity - 1)}
                              className="rounded-lg bg-white p-2 transition hover:bg-gray-100"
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
                              className="w-20 rounded-lg border border-gray-300 px-3 py-2 text-center font-semibold outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500"
                            />
                            <button
                              type="button"
                              onClick={() => handleItemQuantityChange(item.productId, item.quantity + 1)}
                              className="rounded-lg bg-white p-2 transition hover:bg-gray-100"
                            >
                              <Plus className="h-4 w-4" />
                            </button>
                          </div>
                          <p className="text-lg font-bold text-gray-900">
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
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <input
                type="text"
                name="customerName"
                value={customerDetails.customerName}
                onChange={handleCustomerDetailsChange}
                placeholder="Customer name"
                className="w-full rounded-lg border border-gray-300 px-4 py-3 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500"
              />
              <input
                type="tel"
                name="customerPhone"
                value={customerDetails.customerPhone}
                onChange={handleCustomerDetailsChange}
                placeholder="Phone number"
                className="w-full rounded-lg border border-gray-300 px-4 py-3 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <input
              type="email"
              name="customerEmail"
              value={customerDetails.customerEmail}
              onChange={handleCustomerDetailsChange}
              placeholder="Email address"
              className="mt-4 w-full rounded-lg border border-gray-300 px-4 py-3 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {saleItems.length > 0 && (
            <div className="mb-6 rounded-lg bg-blue-50 p-4">
              <div className="flex items-center justify-between">
                <span className="text-gray-700">
                  Total ({saleQuantity} item{saleQuantity === 1 ? '' : 's'})
                </span>
                <span className="text-3xl font-bold text-blue-600">
                  {formatCurrency(saleTotal)}
                </span>
              </div>
            </div>
          )}

          <button
            type="button"
            onClick={handleMakeSale}
            disabled={saleItems.length === 0 || processingSale}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-green-600 px-4 py-3 font-semibold text-white transition hover:bg-green-700 disabled:cursor-not-allowed disabled:bg-gray-300"
          >
            {processingSale ? (
              <div className="h-5 w-5 animate-spin rounded-full border-2 border-white border-t-transparent" />
            ) : (
              <Check className="h-5 w-5" />
            )}
            Complete Sale
          </button>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm lg:max-h-[calc(100vh-10rem)] lg:overflow-y-auto">
          <div className="mb-6 flex items-center justify-between gap-3">
            <h2 className="text-xl font-bold text-gray-900">Today's Sales</h2>
            <Link
              to="/admin/sales/history"
              className="text-sm font-medium text-blue-600 transition hover:text-blue-700"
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

                return (
                  <div key={sale.id} className="flex items-center gap-4 rounded-lg bg-gray-50 p-3">
                    <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-green-100">
                      <Check className="h-5 w-5 text-green-600" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium text-gray-900">
                        {primaryItem
                          ? items.length > 1
                            ? `${primaryItem.productName} +${items.length - 1} more`
                            : primaryItem.productName
                          : 'Sale'}
                      </p>
                      <div className="mt-1 space-y-1">
                        {items.slice(0, 2).map((item) => (
                          <p key={item.productId} className="text-sm text-gray-500">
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
                        <p className="mt-2 truncate text-xs text-gray-500">
                          {[sale.customerName, sale.customerPhone, sale.customerEmail]
                            .filter(Boolean)
                            .join(' | ')}
                        </p>
                      )}
                    </div>
                    <div className="text-right">
                      <p className="font-bold text-gray-900">{formatCurrency(sale.totalAmount)}</p>
                      <p className="text-xs text-gray-500">
                        {totalQuantity} item{totalQuantity === 1 ? '' : 's'}
                      </p>
                      <p className="text-xs text-gray-500">
                        {sale.saleDate?.toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
