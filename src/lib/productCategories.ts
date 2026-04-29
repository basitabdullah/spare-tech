import { Product, ProductCategory } from './types';

export interface ProductCategorySummary {
  count: number;
  iconKey?: string;
  id: string;
  name: string;
}

export function normalizeProductCategory(value?: string | null) {
  return value?.trim() ?? '';
}

export function compareProductCategories(a: string, b: string) {
  return a.localeCompare(b, undefined, { sensitivity: 'base' });
}

export function getProductCategoryId(value?: string | null) {
  const normalizedValue = normalizeProductCategory(value).toLowerCase();
  const slug = normalizedValue
    .replace(/[\\/]+/g, '-')
    .replace(/\s+/g, '-')
    .replace(/[^a-z0-9-]+/g, '')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '');

  return slug || normalizedValue.replace(/[\\/]+/g, '-');
}

export function getUniqueProductCategories(products: Product[], categoryDocs: ProductCategory[] = []) {
  const categories = new Map<string, string>();

  products.forEach((product) => {
    const category = normalizeProductCategory(product.category);

    if (category) {
      categories.set(getProductCategoryId(category), category);
    }
  });

  categoryDocs.forEach((categoryDoc) => {
    const category = normalizeProductCategory(categoryDoc.name);

    if (category) {
      categories.set(getProductCategoryId(category), category);
    }
  });

  return Array.from(categories.values()).sort(compareProductCategories);
}

export function findProductCategoryByName(
  categoryDocs: ProductCategory[],
  name?: string | null
) {
  const categoryId = getProductCategoryId(name);

  if (!categoryId) {
    return null;
  }

  return categoryDocs.find((categoryDoc) => categoryDoc.id === categoryId) ?? null;
}

export function getProductCategorySummaries(
  products: Product[],
  categoryDocs: ProductCategory[] = []
): ProductCategorySummary[] {
  const counts = new Map<string, number>();
  const categoryNames = new Map<string, string>();

  products.forEach((product) => {
    const category = normalizeProductCategory(product.category);

    if (!category) {
      return;
    }

    const categoryId = getProductCategoryId(category);
    counts.set(categoryId, (counts.get(categoryId) ?? 0) + 1);
    categoryNames.set(categoryId, category);
  });

  return Array.from(counts.entries())
    .map(([id, count]) => {
      const categoryDoc = categoryDocs.find((entry) => entry.id === id);

      return {
        count,
        ...(categoryDoc?.iconKey ? { iconKey: categoryDoc.iconKey } : {}),
        id,
        name: categoryDoc?.name || categoryNames.get(id) || id,
      };
    })
    .sort((left, right) => right.count - left.count || compareProductCategories(left.name, right.name));
}
