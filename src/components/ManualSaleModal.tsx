import { useEffect, useMemo, useState } from 'react';
import { addDoc, collection, doc, updateDoc } from 'firebase/firestore';
import { AlertCircle, Check, Plus, Trash2, X } from 'lucide-react';
import { db } from '../firebase/config';
import { formatCurrency } from '../lib/currency';
import {
  formatDateInputValue,
  getItemSoldPrice,
  getSaleItems,
  isManualSale,
  parseDateInputValue,
  toFiniteNumber,
} from '../lib/sales';
import { Sale, SaleLineItem } from '../lib/types';

interface ManualSaleModalProps {
  isOpen: boolean;
  editingSale?: Sale | null;
  onClose: () => void;
  onSaved: (message: string) => void;
}

interface EditableItem {
  productId: string;
  productName: string;
  productCode: string;
  actualPrice: string;
  soldPrice: string;
  quantity: string;
  image?: string;
}

function toEditableNumberString(value: number | undefined): string {
  return value !== undefined && Number.isFinite(value) ? String(value) : '';
}

export default function ManualSaleModal({
  isOpen,
  editingSale = null,
  onClose,
  onSaved,
}: ManualSaleModalProps) {
  const isEditing = Boolean(editingSale);
  const editingCatalogSale = isEditing && editingSale ? !isManualSale(editingSale) : false;

  const [productName, setProductName] = useState('');
  const [actualPrice, setActualPrice] = useState('');
  const [soldPrice, setSoldPrice] = useState('');
  const [quantity, setQuantity] = useState('1');
  const [saleDateStr, setSaleDateStr] = useState(formatDateInputValue());
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [editableItems, setEditableItems] = useState<EditableItem[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    setError('');

    if (editingSale) {
      setSaleDateStr(formatDateInputValue(editingSale.saleDate));
      setCustomerName(editingSale.customerName ?? '');
      setCustomerPhone(editingSale.customerPhone ?? '');
      setCustomerEmail(editingSale.customerEmail ?? '');

      if (isManualSale(editingSale)) {
        const items = getSaleItems(editingSale);
        const first = items[0];
        setProductName(first?.productName ?? editingSale.productName ?? '');
        setActualPrice(
          toEditableNumberString(toFiniteNumber(first?.actualPrice) ?? toFiniteNumber(editingSale.actualPrice))
        );
        setSoldPrice(
          toEditableNumberString(
            first ? getItemSoldPrice(first) : toFiniteNumber(editingSale.soldPrice) ?? toFiniteNumber(editingSale.unitPrice)
          )
        );
        setQuantity(String(first?.quantity ?? editingSale.quantity ?? 1));
        setEditableItems([]);
      } else {
        const items = getSaleItems(editingSale);
        setEditableItems(
          items.map((item) => ({
            productId: item.productId,
            productName: item.productName,
            productCode: item.productCode,
            actualPrice: toEditableNumberString(toFiniteNumber(item.actualPrice)),
            soldPrice: toEditableNumberString(getItemSoldPrice(item)),
            quantity: String(item.quantity || 1),
            ...(item.image ? { image: item.image } : {}),
          }))
        );
      }
    } else {
      setProductName('');
      setActualPrice('');
      setSoldPrice('');
      setQuantity('1');
      setSaleDateStr(formatDateInputValue());
      setCustomerName('');
      setCustomerPhone('');
      setCustomerEmail('');
      setEditableItems([]);
    }
  }, [editingSale, isOpen]);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !saving) {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose, saving]);

  const manualPreview = useMemo(() => {
    const actual = actualPrice.trim() === '' ? NaN : Number(actualPrice);
    const sold = soldPrice.trim() === '' ? NaN : Number(soldPrice);
    const qty = Number(quantity);

    const hasValidPrices = Number.isFinite(actual) && actual >= 0 && Number.isFinite(sold) && sold >= 0;
    const hasValidQty = Number.isFinite(qty) && qty >= 1;

    if (!hasValidPrices || !hasValidQty) {
      return null;
    }

    const totalActual = actual * qty;
    const totalSold = sold * qty;
    const profit = (sold - actual) * qty;

    return { totalActual, totalSold, profit };
  }, [actualPrice, quantity, soldPrice]);

  const catalogPreview = useMemo(() => {
    let totalActual = 0;
    let totalSold = 0;
    let totalProfit = 0;
    let totalQty = 0;
    let missingCost = false;

    for (const item of editableItems) {
      const qty = Math.max(0, parseInt(item.quantity, 10) || 0);
      const sold = Math.max(0, Number(item.soldPrice) || 0);
      const hasActual = item.actualPrice.trim() !== '' && Number.isFinite(Number(item.actualPrice));
      const actual = hasActual ? Math.max(0, Number(item.actualPrice)) : sold;

      if (!hasActual) {
        missingCost = true;
      }

      totalQty += qty;
      totalActual += actual * qty;
      totalSold += sold * qty;
      totalProfit += hasActual ? (sold - actual) * qty : 0;
    }

    return { totalActual, totalSold, totalProfit, totalQty, missingCost };
  }, [editableItems]);

  if (!isOpen) {
    return null;
  }

  const updateCatalogItem = (index: number, field: keyof EditableItem, value: string) => {
    setEditableItems((prev) =>
      prev.map((item, itemIndex) => (itemIndex === index ? { ...item, [field]: value } : item))
    );
  };

  const addCatalogItemRow = () => {
    setEditableItems((prev) => [
      ...prev,
      {
        productId: `item-${Date.now()}`,
        productName: '',
        productCode: 'ITEM',
        actualPrice: '',
        soldPrice: '',
        quantity: '1',
      },
    ]);
  };

  const removeCatalogItemRow = (index: number) => {
    setEditableItems((prev) => prev.filter((_, itemIndex) => itemIndex !== index));
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError('');

    const targetDate = parseDateInputValue(saleDateStr, editingSale?.saleDate);

    if (editingCatalogSale && editingSale) {
      if (editableItems.length === 0) {
        setError('At least one sale item is required.');
        return;
      }

      const normalizedItems: SaleLineItem[] = [];

      for (const item of editableItems) {
        const trimmedName = item.productName.trim();
        const qty = parseInt(item.quantity, 10);
        const sold = Number(item.soldPrice);
        const hasActual = item.actualPrice.trim() !== '';
        const actual = hasActual ? Number(item.actualPrice) : undefined;

        if (!trimmedName) {
          setError('Every item must have a product name.');
          return;
        }
        if (!Number.isFinite(sold) || sold < 0) {
          setError('Sold price must be 0 or greater for every item.');
          return;
        }
        if (hasActual && (!Number.isFinite(actual) || (actual ?? 0) < 0)) {
          setError('Actual price must be 0 or greater.');
          return;
        }
        if (!Number.isFinite(qty) || qty < 1) {
          setError('Quantity must be at least 1 for every item.');
          return;
        }

        const lineTotal = sold * qty;
        const profit = actual !== undefined ? (sold - actual) * qty : 0;

        normalizedItems.push({
          productId: item.productId,
          productName: trimmedName,
          productCode: item.productCode.trim() || 'ITEM',
          quantity: qty,
          ...(actual !== undefined ? { actualPrice: actual } : {}),
          unitPrice: sold,
          soldPrice: sold,
          lineTotal,
          profit,
          ...(item.image ? { image: item.image } : {}),
        });
      }

      const totalQuantity = normalizedItems.reduce((sum, item) => sum + item.quantity, 0);
      const totalAmount = normalizedItems.reduce((sum, item) => sum + item.lineTotal, 0);
      const totalActualAmount = normalizedItems.reduce(
        (sum, item) => sum + (item.actualPrice ?? item.unitPrice) * item.quantity,
        0
      );
      const totalProfit = normalizedItems.reduce((sum, item) => sum + (item.profit ?? 0), 0);
      const firstItem = normalizedItems[0];

      setSaving(true);
      try {
        await updateDoc(doc(db, 'sales', editingSale.id), {
          items: normalizedItems,
          quantity: totalQuantity,
          totalAmount,
          totalActualAmount,
          profit: totalProfit,
          ...(normalizedItems.length === 1 && firstItem
            ? {
                productId: firstItem.productId,
                productName: firstItem.productName,
                productCode: firstItem.productCode,
                unitPrice: firstItem.unitPrice,
                soldPrice: firstItem.soldPrice,
                ...(firstItem.actualPrice !== undefined ? { actualPrice: firstItem.actualPrice } : {}),
              }
            : {}),
          customerName: customerName.trim(),
          customerPhone: customerPhone.trim(),
          customerEmail: customerEmail.trim(),
          saleDate: targetDate,
          updatedAt: new Date(),
        });

        onSaved('Sale updated successfully.');
        onClose();
      } catch (err) {
        console.error('Error updating sale:', err);
        setError('Could not update the sale. Please try again.');
      } finally {
        setSaving(false);
      }

      return;
    }

    // Manual sale create or edit
    const trimmedName = productName.trim();
    const actual = Number(actualPrice);
    const sold = Number(soldPrice);
    const qty = parseInt(quantity, 10);

    if (!trimmedName) {
      setError('Please enter a product name.');
      return;
    }
    if (actualPrice.trim() === '' || !Number.isFinite(actual) || actual < 0) {
      setError('Actual price (cost price) must be 0 or greater.');
      return;
    }
    if (soldPrice.trim() === '' || !Number.isFinite(sold) || sold < 0) {
      setError('Sold price must be 0 or greater.');
      return;
    }
    if (!Number.isFinite(qty) || qty < 1) {
      setError('Quantity must be at least 1.');
      return;
    }

    const totalActualAmount = actual * qty;
    const totalAmount = sold * qty;
    const profit = (sold - actual) * qty;
    const productId = editingSale?.productId || `manual-${Date.now()}`;

    const manualItem: SaleLineItem = {
      productId,
      productName: trimmedName,
      productCode: 'MANUAL',
      quantity: qty,
      actualPrice: actual,
      unitPrice: sold,
      soldPrice: sold,
      lineTotal: totalAmount,
      profit,
    };

    const payload = {
      source: 'manual' as const,
      productId,
      productName: trimmedName,
      productCode: 'MANUAL',
      actualPrice: actual,
      soldPrice: sold,
      unitPrice: sold,
      quantity: qty,
      totalActualAmount,
      totalAmount,
      profit,
      items: [manualItem],
      saleDate: targetDate,
      updatedAt: new Date(),
    };

    setSaving(true);
    try {
      if (editingSale) {
        await updateDoc(doc(db, 'sales', editingSale.id), payload);
        onSaved('Manual sale updated successfully.');
      } else {
        await addDoc(collection(db, 'sales'), {
          ...payload,
          createdAt: new Date(),
        });
        onSaved('Manual sale added successfully.');
      }
      onClose();
    } catch (err) {
      console.error('Error saving manual sale:', err);
      setError('Could not save the manual sale. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-3 sm:p-4">
      <div className="max-h-[90dvh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white shadow-2xl">
        <div className="sticky top-0 z-10 flex items-start justify-between gap-3 border-b bg-white p-4 sm:items-center sm:p-6">
          <div className="min-w-0">
            <h2 className="text-lg font-bold text-gray-900 sm:text-xl">
              {isEditing
                ? editingCatalogSale
                  ? 'Edit Sale'
                  : 'Edit Manual Sale'
                : 'Add Manual Sale'}
            </h2>
            <p className="mt-1 text-xs text-gray-500 sm:text-sm">
              {editingCatalogSale
                ? 'Update line items, prices, quantities, or date for this sale.'
                : 'Record a sale for a product that is not listed in your inventory.'}
            </p>
          </div>
          <button
            type="button"
            aria-label="Close modal"
            onClick={onClose}
            disabled={saving}
            className="flex min-h-[44px] min-w-[44px] flex-shrink-0 items-center justify-center rounded-lg transition hover:bg-gray-100 disabled:opacity-50"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-4 sm:p-6">
          {error && (
            <div className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm text-red-700">
              <AlertCircle className="mt-0.5 h-4 w-4 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {editingCatalogSale ? (
            <>
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="text-sm font-medium text-gray-700">Sale Items</label>
                  <button
                    type="button"
                    onClick={addCatalogItemRow}
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg bg-gray-100 px-3 text-sm font-medium text-gray-700 transition hover:bg-gray-200"
                  >
                    <Plus className="h-4 w-4" />
                    Add Item
                  </button>
                </div>

                {editableItems.map((item, index) => (
                  <div
                    key={`${item.productId}-${index}`}
                    className="space-y-3 rounded-xl border border-gray-200 bg-gray-50 p-3.5"
                  >
                    <div className="flex items-start gap-2">
                      <div className="min-w-0 flex-1">
                        <label className="mb-1 block text-xs font-medium text-gray-600">
                          Product Name
                        </label>
                        <input
                          type="text"
                          value={item.productName}
                          onChange={(e) => updateCatalogItem(index, 'productName', e.target.value)}
                          required
                          className="min-h-[44px] w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-base outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500"
                        />
                      </div>
                      {editableItems.length > 1 && (
                        <button
                          type="button"
                          aria-label="Remove item"
                          onClick={() => removeCatalogItemRow(index)}
                          className="mt-5 flex min-h-[44px] min-w-[44px] flex-shrink-0 items-center justify-center rounded-lg bg-red-50 text-red-600 transition hover:bg-red-100"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                      <div>
                        <label className="mb-1 block text-xs font-medium text-gray-600">
                          Actual Price (Rs)
                        </label>
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          value={item.actualPrice}
                          onChange={(e) => updateCatalogItem(index, 'actualPrice', e.target.value)}
                          placeholder="Optional"
                          className="min-h-[44px] w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-base outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-medium text-gray-600">
                          Sold Price (Rs)
                        </label>
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          required
                          value={item.soldPrice}
                          onChange={(e) => updateCatalogItem(index, 'soldPrice', e.target.value)}
                          className="min-h-[44px] w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-base outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-medium text-gray-600">
                          Quantity
                        </label>
                        <input
                          type="number"
                          min="1"
                          step="1"
                          required
                          value={item.quantity}
                          onChange={(e) => updateCatalogItem(index, 'quantity', e.target.value)}
                          className="min-h-[44px] w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-base outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500"
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <div>
                <label htmlFor="edit-sale-date" className="mb-1 block text-sm font-medium text-gray-700">
                  Date
                </label>
                <input
                  id="edit-sale-date"
                  type="date"
                  value={saleDateStr}
                  onChange={(e) => setSaleDateStr(e.target.value)}
                  required
                  className="min-h-[44px] w-full rounded-lg border border-gray-300 px-4 py-2.5 text-base outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="space-y-3 rounded-xl border border-gray-200 bg-gray-50 p-3.5">
                <p className="text-sm font-medium text-gray-700">Customer Details (Optional)</p>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <input
                    type="text"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Customer name"
                    className="min-h-[44px] w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-base outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500"
                  />
                  <input
                    type="tel"
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="Phone number"
                    className="min-h-[44px] w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-base outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <input
                  type="email"
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  placeholder="Email address"
                  className="min-h-[44px] w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-base outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="rounded-xl border border-blue-100 bg-blue-50 p-4">
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                  <div>
                    <p className="text-xs text-gray-600">Total Actual</p>
                    <p className="font-bold text-gray-900">{formatCurrency(catalogPreview.totalActual)}</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-600">Total Sold ({catalogPreview.totalQty})</p>
                    <p className="font-bold text-blue-700">{formatCurrency(catalogPreview.totalSold)}</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-600">Estimated Profit</p>
                    <p
                      className={`font-bold ${
                        catalogPreview.totalProfit >= 0 ? 'text-emerald-700' : 'text-red-600'
                      }`}
                    >
                      {formatCurrency(catalogPreview.totalProfit)}
                    </p>
                  </div>
                </div>
                {catalogPreview.missingCost && (
                  <p className="mt-2 text-xs text-gray-600">
                    Items without an actual/cost price are counted at ₹0.00 profit.
                  </p>
                )}
              </div>
            </>
          ) : (
            <>
              <div>
                <label htmlFor="manual-product-name" className="mb-1 block text-sm font-medium text-gray-700">
                  Product Name
                </label>
                <input
                  id="manual-product-name"
                  type="text"
                  value={productName}
                  onChange={(e) => setProductName(e.target.value)}
                  required
                  placeholder="e.g., iPhone 13 Display Replacement"
                  className="min-h-[44px] w-full rounded-lg border border-gray-300 px-4 py-2.5 text-base outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="manual-actual-price" className="mb-1 block text-sm font-medium text-gray-700">
                    Actual Price / Cost (Rs)
                  </label>
                  <input
                    id="manual-actual-price"
                    type="number"
                    min="0"
                    step="0.01"
                    required
                    value={actualPrice}
                    onChange={(e) => setActualPrice(e.target.value)}
                    placeholder="0.00"
                    className="min-h-[44px] w-full rounded-lg border border-gray-300 px-4 py-2.5 text-base outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label htmlFor="manual-sold-price" className="mb-1 block text-sm font-medium text-gray-700">
                    Sold Price (Rs)
                  </label>
                  <input
                    id="manual-sold-price"
                    type="number"
                    min="0"
                    step="0.01"
                    required
                    value={soldPrice}
                    onChange={(e) => setSoldPrice(e.target.value)}
                    placeholder="0.00"
                    className="min-h-[44px] w-full rounded-lg border border-gray-300 px-4 py-2.5 text-base outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="manual-quantity" className="mb-1 block text-sm font-medium text-gray-700">
                    Quantity
                  </label>
                  <input
                    id="manual-quantity"
                    type="number"
                    min="1"
                    step="1"
                    required
                    value={quantity}
                    onChange={(e) => setQuantity(e.target.value)}
                    className="min-h-[44px] w-full rounded-lg border border-gray-300 px-4 py-2.5 text-base outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label htmlFor="manual-sale-date" className="mb-1 block text-sm font-medium text-gray-700">
                    Date
                  </label>
                  <input
                    id="manual-sale-date"
                    type="date"
                    required
                    value={saleDateStr}
                    onChange={(e) => setSaleDateStr(e.target.value)}
                    className="min-h-[44px] w-full rounded-lg border border-gray-300 px-4 py-2.5 text-base outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div
                className={`rounded-xl border p-4 ${
                  manualPreview && manualPreview.profit < 0
                    ? 'border-red-200 bg-red-50'
                    : 'border-emerald-200 bg-emerald-50'
                }`}
              >
                <p className="text-xs font-medium uppercase tracking-wide text-gray-600">
                  Live Profit Preview
                </p>
                {manualPreview ? (
                  <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-3">
                    <div>
                      <p className="text-xs text-gray-600">Total Cost</p>
                      <p className="font-bold text-gray-900">
                        {formatCurrency(manualPreview.totalActual)}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-gray-600">Total Sale</p>
                      <p className="font-bold text-gray-900">
                        {formatCurrency(manualPreview.totalSold)}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-gray-600">
                        {manualPreview.profit < 0 ? 'Loss' : 'Profit'}
                      </p>
                      <p
                        className={`text-lg font-bold ${
                          manualPreview.profit < 0 ? 'text-red-600' : 'text-emerald-700'
                        }`}
                      >
                        {formatCurrency(manualPreview.profit)}
                      </p>
                    </div>
                  </div>
                ) : (
                  <p className="mt-1 text-sm text-gray-600">
                    Enter actual price, sold price, and quantity to preview profit.
                  </p>
                )}
              </div>
            </>
          )}

          <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="min-h-[44px] flex-1 rounded-lg border border-gray-300 px-4 py-2.5 font-medium text-gray-700 transition hover:bg-gray-50 disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 font-medium text-white transition hover:bg-blue-700 disabled:opacity-50"
            >
              {saving ? (
                <div className="h-5 w-5 animate-spin rounded-full border-2 border-white border-t-transparent" />
              ) : (
                <Check className="h-5 w-5" />
              )}
              {isEditing ? 'Update Sale' : 'Save Manual Sale'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
