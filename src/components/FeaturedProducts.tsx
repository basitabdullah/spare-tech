import { ShoppingCart, Image as ImageIcon } from 'lucide-react';
import { useEffect, useState } from 'react';
import { collection, getDocs, limit, orderBy, query } from 'firebase/firestore';
import { db } from '../firebase/config';
import { formatCurrency } from '../lib/currency';
import { Product } from '../lib/types';

export default function FeaturedProducts() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchProducts = async () => {
      try {
        const featuredProductsQuery = query(
          collection(db, 'products'),
          orderBy('createdAt', 'desc'),
          limit(4)
        );
        const snapshot = await getDocs(featuredProductsQuery);
        const nextProducts = snapshot.docs.map((productDoc) => ({
          id: productDoc.id,
          ...productDoc.data(),
          createdAt: productDoc.data().createdAt?.toDate?.(),
          updatedAt: productDoc.data().updatedAt?.toDate?.(),
        })) as Product[];

        setProducts(nextProducts);
      } catch (error) {
        console.error('Error loading featured products:', error);
      } finally {
        setLoading(false);
      }
    };

    void fetchProducts();
  }, []);

  return (
    <section id="products" className="bg-gradient-to-b from-white to-gray-50 py-16 sm:py-24 lg:py-32">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-10 text-center sm:mb-16 lg:mb-20">
          <h2 className="mb-4 text-3xl font-bold tracking-tight text-gray-900 sm:mb-6 sm:text-5xl md:text-6xl">
            Latest Products
          </h2>
          <p className="text-base text-gray-600 sm:text-xl">
            Live products pulled straight from the admin inventory
          </p>
        </div>

        {loading ? (
          <div className="flex justify-center py-12">
            <div className="h-12 w-12 animate-spin rounded-full border-b-2 border-blue-600" />
          </div>
        ) : products.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-gray-300 bg-white p-8 text-center sm:rounded-3xl sm:p-12">
            <p className="text-lg font-semibold text-gray-900">No products yet</p>
            <p className="mt-2 text-sm text-gray-500 sm:text-base">
              Once an admin adds products, they will show up here automatically.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:gap-6 lg:grid-cols-4 lg:gap-8">
            {products.map((product) => (
              <div
                key={product.id}
                className="group relative flex min-w-0 flex-col overflow-hidden rounded-2xl bg-white shadow-sm transition-all duration-500 hover:shadow-2xl sm:rounded-3xl lg:hover:-translate-y-2"
              >
                {product.discountPercentage > 0 && (
                  <div className="absolute left-2 top-2 z-10 rounded-full bg-gray-900 px-2 py-0.5 text-[10px] font-medium text-white sm:left-4 sm:top-4 sm:px-3 sm:py-1 sm:text-xs">
                    {product.discountPercentage}% OFF
                  </div>
                )}

                <div className="relative aspect-square w-full flex-shrink-0 overflow-hidden bg-gray-100">
                  {product.image ? (
                    <img
                      src={product.image}
                      alt={product.name}
                      className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-110"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center">
                      <ImageIcon className="h-10 w-10 text-gray-300 sm:h-12 sm:w-12" />
                    </div>
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent opacity-0 transition-opacity duration-500 group-hover:opacity-100" />
                </div>

                <div className="flex flex-1 flex-col p-3 sm:p-5 lg:p-6">
                  {product.category && (
                    <p className="mb-1 truncate text-[10px] font-semibold uppercase tracking-[0.16em] text-blue-600 sm:mb-2 sm:text-xs sm:tracking-[0.2em]">
                      {product.category}
                    </p>
                  )}
                  <p className="mb-1 truncate text-[11px] font-medium uppercase tracking-[0.14em] text-gray-400 sm:mb-2 sm:text-sm sm:tracking-[0.2em]">
                    {product.productCode}
                  </p>
                  <h3 className="line-clamp-2 text-sm font-semibold text-gray-900 sm:text-lg">{product.name}</h3>

                  <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-3 sm:pt-4">
                    <div className="flex min-w-0 flex-wrap items-baseline gap-x-2 gap-y-0.5">
                      <span className="text-base font-bold text-gray-900 sm:text-xl lg:text-2xl">
                        {formatCurrency(product.sellingPrice)}
                      </span>
                      {product.actualPrice > product.sellingPrice && (
                        <span className="text-xs text-gray-400 line-through sm:text-sm">
                          {formatCurrency(product.actualPrice)}
                        </span>
                      )}
                    </div>
                    <button
                      type="button"
                      aria-label={`View ${product.name}`}
                      className="flex min-h-[44px] min-w-[44px] flex-shrink-0 items-center justify-center rounded-full bg-gray-900 text-white transition-all group-hover:bg-gray-800 sm:group-hover:scale-105"
                    >
                      <ShoppingCart className="h-4 w-4 sm:h-5 sm:w-5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
