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
    <section id="categories" className="py-32 bg-white">
      <div className="max-w-7xl mx-auto px-6 lg:px-8">
        <div className="text-center mb-20">
          <h2 className="text-5xl md:text-6xl font-bold tracking-tight text-gray-900 mb-6">
            Everything you need.
          </h2>
          <p className="text-xl text-gray-600 max-w-2xl mx-auto">
            Browse our extensive collection of mobile parts and accessories
          </p>
        </div>

        {loading ? (
          <div className="flex justify-center py-12">
            <div className="h-12 w-12 animate-spin rounded-full border-b-2 border-gray-900" />
          </div>
        ) : categories.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-gray-300 bg-gray-50 p-12 text-center">
            <h3 className="text-2xl font-semibold text-gray-900">No categories yet</h3>
            <p className="mt-3 text-gray-600">
              Product categories will appear here once you create products with your own category names.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {categories.map((category) => {
              const categoryIcon =
                getCategoryIconOption(category.iconKey) ??
                getCategoryIconOption(getDefaultCategoryIconKey(category.id || category.name));
              const Icon = categoryIcon?.Icon;

              return (
                <div
                  key={category.id}
                  className="group relative p-8 bg-gray-50 rounded-3xl hover:bg-white hover:shadow-2xl transition-all duration-500 cursor-pointer hover:-translate-y-2"
                >
                  <div className="mb-6 inline-block p-4 bg-white rounded-2xl group-hover:bg-gray-900 transition-colors duration-500 shadow-lg">
                    {Icon ? (
                      <Icon
                        className="text-gray-900 transition-colors duration-500 group-hover:text-white"
                        style={{ fontSize: 32 }}
                      />
                    ) : null}
                  </div>
                  <h3 className="text-2xl font-semibold text-gray-900 mb-3">
                    {category.name}
                  </h3>
                  <p className="text-gray-600 leading-relaxed">
                    {category.count} product{category.count === 1 ? '' : 's'} currently listed in this category.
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
