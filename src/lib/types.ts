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

export interface SaleLineItem {
  productId: string;
  productName: string;
  productCode: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
  image?: string;
}

export interface Sale {
  id: string;
  productId?: string;
  productName?: string;
  productCode?: string;
  customerName?: string;
  customerPhone?: string;
  customerEmail?: string;
  quantity?: number;
  unitPrice?: number;
  items?: SaleLineItem[];
  totalAmount: number;
  saleDate?: Date;
  createdAt?: Date;
}

export interface SaleInput {
  items: SaleLineItem[];
  customerName?: string;
  customerPhone?: string;
  customerEmail?: string;
  quantity: number;
  totalAmount: number;
}
