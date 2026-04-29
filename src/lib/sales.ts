import { Sale, SaleLineItem } from './types';

export function getSaleItems(sale: Sale): SaleLineItem[] {
  if (sale.items?.length) {
    return sale.items;
  }

  if (!sale.productId || !sale.productName || !sale.productCode || !sale.quantity || sale.unitPrice == null) {
    return [];
  }

  return [
    {
      productId: sale.productId,
      productName: sale.productName,
      productCode: sale.productCode,
      quantity: sale.quantity,
      unitPrice: sale.unitPrice,
      lineTotal: sale.totalAmount || sale.quantity * sale.unitPrice,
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
