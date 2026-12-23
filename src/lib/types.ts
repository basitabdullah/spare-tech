// filepath: src/lib/types.ts
export type UserRole = 'admin' | 'user';

export interface UserProfile {
  uid: string;
  email: string;
  role: UserRole;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface Product {
  id: string;
  productCode: string;
  name: string;
  category?: string;
  price?: number;
  actualPrice: number;
  sellingPrice: number;
  image: string;
  imagePath?: string;
  imagePublicId?: string;
  imageAssetId?: string;
  discountPercentage: number;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface ProductCategory {
  id: string;
  name: string;
  iconKey?: string;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface HeroSlide {
  id: string;
  eyebrow?: string;
  title: string;
  description?: string;
  altText?: string;
  image: string;
  imagePublicId?: string;
  imageAssetId?: string;
  sortOrder: number;
  isActive: boolean;
  createdAt?: Date;
  updatedAt?: Date;
}

export type SaleSource = 'catalog' | 'manual';

export interface SaleLineItem {
  productId: string;
  productName: string;
  productCode: string;
  quantity: number;
  actualPrice?: number;
  unitPrice: number;
  soldPrice?: number;
  lineTotal: number;
  profit?: number;
  image?: string;
}

export interface Sale {
  id: string;
  source?: SaleSource;
  productId?: string;
  productName?: string;
  productCode?: string;
  customerName?: string;
  customerPhone?: string;
  customerEmail?: string;
  quantity?: number;
  actualPrice?: number;
  unitPrice?: number;
  soldPrice?: number;
  totalActualAmount?: number;
  profit?: number;
  items?: SaleLineItem[];
  totalAmount: number;
  saleDate?: Date;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface SaleInput {
  source?: SaleSource;
  items: SaleLineItem[];
  customerName?: string;
  customerPhone?: string;
  customerEmail?: string;
  quantity: number;
  totalActualAmount?: number;
  totalAmount: number;
  profit?: number;
}
