import { Sale, SaleLineItem } from './types';

export const MONTH_OPTIONS = [
  { value: 0, label: 'January' },
  { value: 1, label: 'February' },
  { value: 2, label: 'March' },
  { value: 3, label: 'April' },
  { value: 4, label: 'May' },
  { value: 5, label: 'June' },
  { value: 6, label: 'July' },
  { value: 7, label: 'August' },
  { value: 8, label: 'September' },
  { value: 9, label: 'October' },
  { value: 10, label: 'November' },
  { value: 11, label: 'December' },
] as const;

export function toFiniteNumber(value: unknown): number | undefined {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return value;
  }

  return undefined;
}

export function isManualSale(sale: Sale): boolean {
  return sale.source === 'manual' || sale.productCode === 'MANUAL';
}

export function getSaleItems(sale: Sale): SaleLineItem[] {
  if (sale.items?.length) {
    return sale.items.map((item) => {
      const soldPrice = toFiniteNumber(item.soldPrice) ?? toFiniteNumber(item.unitPrice) ?? 0;
      const quantity = Math.max(0, toFiniteNumber(item.quantity) ?? 0);
      const actualPrice = toFiniteNumber(item.actualPrice);
      const lineTotal = toFiniteNumber(item.lineTotal) ?? soldPrice * quantity;
      const profit =
        toFiniteNumber(item.profit) ??
        (actualPrice !== undefined ? (soldPrice - actualPrice) * quantity : 0);

      return {
        ...item,
        quantity,
        unitPrice: soldPrice,
        soldPrice,
        actualPrice,
        lineTotal,
        profit,
      };
    });
  }

  const quantity = Math.max(0, toFiniteNumber(sale.quantity) ?? 0);
  const soldPrice = toFiniteNumber(sale.soldPrice) ?? toFiniteNumber(sale.unitPrice);

  if (!sale.productName || quantity <= 0 || soldPrice === undefined) {
    return [];
  }

  const actualPrice = toFiniteNumber(sale.actualPrice);
  const lineTotal = toFiniteNumber(sale.totalAmount) ?? soldPrice * quantity;
  const profit =
    toFiniteNumber(sale.profit) ??
    (actualPrice !== undefined ? (soldPrice - actualPrice) * quantity : 0);

  return [
    {
      productId: sale.productId || `manual-${sale.id}`,
      productName: sale.productName,
      productCode: sale.productCode || (isManualSale(sale) ? 'MANUAL' : 'ITEM'),
      quantity,
      actualPrice,
      unitPrice: soldPrice,
      soldPrice,
      lineTotal,
      profit,
    },
  ];
}

export function getSaleTotalQuantity(sale: Sale): number {
  const items = getSaleItems(sale);

  if (items.length > 0) {
    return items.reduce((sum, item) => sum + item.quantity, 0);
  }

  return sale.quantity ?? 0;
}

export function getItemSoldPrice(item: SaleLineItem): number {
  return toFiniteNumber(item.soldPrice) ?? toFiniteNumber(item.unitPrice) ?? 0;
}

export function getItemProfit(item: SaleLineItem): number {
  const actualPrice = toFiniteNumber(item.actualPrice);
  if (actualPrice === undefined) {
    return 0;
  }

  const soldPrice = getItemSoldPrice(item);
  return (soldPrice - actualPrice) * item.quantity;
}

export function getSaleProfit(sale: Sale): { profit: number; hasCostData: boolean } {
  const items = getSaleItems(sale);

  if (items.length === 0) {
    const actualPrice = toFiniteNumber(sale.actualPrice);
    if (actualPrice === undefined) {
      return { profit: 0, hasCostData: false };
    }
    const quantity = Math.max(0, toFiniteNumber(sale.quantity) ?? 0);
    const soldPrice = toFiniteNumber(sale.soldPrice) ?? toFiniteNumber(sale.unitPrice) ?? 0;
    return {
      profit: (soldPrice - actualPrice) * quantity,
      hasCostData: true,
    };
  }

  let hasAnyCost = false;
  let totalProfit = 0;

  for (const item of items) {
    if (toFiniteNumber(item.actualPrice) !== undefined) {
      hasAnyCost = true;
      totalProfit += getItemProfit(item);
    }
  }

  return { profit: totalProfit, hasCostData: hasAnyCost };
}

export function formatDateInputValue(date?: Date): string {
  const target = date instanceof Date && !Number.isNaN(date.getTime()) ? date : new Date();
  const year = target.getFullYear();
  const month = String(target.getMonth() + 1).padStart(2, '0');
  const day = String(target.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function parseDateInputValue(value: string, existingDate?: Date): Date {
  const [yearStr, monthStr, dayStr] = value.split('-');
  const year = Number(yearStr);
  const month = Number(monthStr);
  const day = Number(dayStr);

  if (!year || !month || !day) {
    return existingDate ?? new Date();
  }

  const now = existingDate ?? new Date();
  return new Date(year, month - 1, day, now.getHours(), now.getMinutes(), now.getSeconds(), 0);
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

export function mapSaleDoc(id: string, data: Record<string, unknown>): Sale {
  const saleDateValue = data.saleDate as { toDate?: () => Date } | Date | undefined;
  const createdAtValue = data.createdAt as { toDate?: () => Date } | Date | undefined;
  const updatedAtValue = data.updatedAt as { toDate?: () => Date } | Date | undefined;

  return {
    id,
    ...(data as Omit<Sale, 'id' | 'saleDate' | 'createdAt' | 'updatedAt'>),
    saleDate:
      saleDateValue && typeof (saleDateValue as { toDate?: () => Date }).toDate === 'function'
        ? (saleDateValue as { toDate: () => Date }).toDate()
        : saleDateValue instanceof Date
          ? saleDateValue
          : undefined,
    createdAt:
      createdAtValue && typeof (createdAtValue as { toDate?: () => Date }).toDate === 'function'
        ? (createdAtValue as { toDate: () => Date }).toDate()
        : createdAtValue instanceof Date
          ? createdAtValue
          : undefined,
    updatedAt:
      updatedAtValue && typeof (updatedAtValue as { toDate?: () => Date }).toDate === 'function'
        ? (updatedAtValue as { toDate: () => Date }).toDate()
        : updatedAtValue instanceof Date
          ? updatedAtValue
          : undefined,
  };
}
