import { useEffect, useState } from 'react';
import { collection, getDocs, orderBy, query } from 'firebase/firestore';
import { db } from '../firebase/config';
import { getCategoryIconOption, getDefaultCategoryIconKey } from '../lib/categoryIconOptions';
import { getProductCategorySummaries, ProductCategorySummary } from '../lib/productCategories';
import { Product, ProductCategory } from '../lib/types';

export default function Categories() {
  const [categories, setCategories] = useState<ProductCategorySummary[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const productsQuery = query(collection(db, 'products'), orderBy('createdAt', 'desc'));
        const categoriesQuery = query(collection(db, 'categories'), orderBy('name'));
        const [productsSnapshot, categoriesSnapshot] = await Promise.all([
          getDocs(productsQuery),
          getDocs(categoriesQuery),
        ]);

        const products = productsSnapshot.docs.map((productDoc) => ({
          id: productDoc.id,
          ...productDoc.data(),
          createdAt: productDoc.data().createdAt?.toDate?.(),
          updatedAt: productDoc.data().updatedAt?.toDate?.(),
        })) as Product[];
        const categoryDocs = categoriesSnapshot.docs.map((categoryDoc) => ({
          id: categoryDoc.id,
          ...categoryDoc.data(),
          createdAt: categoryDoc.data().createdAt?.toDate?.(),
          updatedAt: categoryDoc.data().updatedAt?.toDate?.(),
        })) as ProductCategory[];

        setCategories(getProductCategorySummaries(products, categoryDocs));
      } catch (error) {
        console.error('Error loading categories:', error);
      } finally {
        setLoading(false);
      }
    };

    void fetchCategories();
  }, []);

  return (
    <section id="categories" className="bg-white py-16 sm:py-24 lg:py-32">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-10 text-center sm:mb-16 lg:mb-20">
          <h2 className="mb-4 text-3xl font-bold tracking-tight text-gray-900 sm:mb-6 sm:text-5xl md:text-6xl">
            Everything you need.
          </h2>
          <p className="mx-auto max-w-2xl text-base text-gray-600 sm:text-xl">
            Browse our extensive collection of mobile parts and accessories
          </p>
        </div>

        {loading ? (
          <div className="flex justify-center py-12">
            <div className="h-12 w-12 animate-spin rounded-full border-b-2 border-gray-900" />
          </div>
        ) : categories.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-gray-300 bg-gray-50 p-8 text-center sm:rounded-3xl sm:p-12">
            <h3 className="text-xl font-semibold text-gray-900 sm:text-2xl">No categories yet</h3>
            <p className="mt-3 text-sm text-gray-600 sm:text-base">
              Product categories will appear here once you create products with your own category names.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:gap-6 lg:grid-cols-3 lg:gap-8">
            {categories.map((category) => {
              const categoryIcon =
                getCategoryIconOption(category.iconKey) ??
                getCategoryIconOption(getDefaultCategoryIconKey(category.id || category.name));
              const Icon = categoryIcon?.Icon;

              return (
                <div
                  key={category.id}
                  className="group relative min-w-0 cursor-pointer rounded-2xl bg-gray-50 p-4 transition-all duration-500 hover:bg-white hover:shadow-2xl sm:rounded-3xl sm:p-6 lg:p-8 lg:hover:-translate-y-2"
                >
                  <div className="mb-4 inline-block rounded-xl bg-white p-3 shadow-lg transition-colors duration-500 group-hover:bg-gray-900 sm:mb-6 sm:rounded-2xl sm:p-4">
                    {Icon ? (
                      <Icon
                        className="text-gray-900 transition-colors duration-500 group-hover:text-white"
                        style={{ fontSize: 28 }}
                      />
                    ) : null}
                  </div>
                  <h3 className="mb-1.5 break-words text-base font-semibold text-gray-900 sm:mb-3 sm:text-2xl">
                    {category.name}
                  </h3>
                  <p className="text-xs leading-relaxed text-gray-600 sm:text-base">
                    {category.count} product{category.count === 1 ? '' : 's'} listed
                    <span className="hidden sm:inline"> in this category</span>.
                  </p>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
