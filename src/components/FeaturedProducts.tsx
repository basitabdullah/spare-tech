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
    <section id="products" className="bg-gradient-to-b from-white to-gray-50 py-32">
      <div className="mx-auto max-w-7xl px-6 lg:px-8">
        <div className="mb-20 text-center">
          <h2 className="mb-6 text-5xl font-bold tracking-tight text-gray-900 md:text-6xl">
            Latest Products
          </h2>
          <p className="text-xl text-gray-600">
            Live products pulled straight from the admin inventory
          </p>
        </div>

        {loading ? (
          <div className="flex justify-center py-12">
            <div className="h-12 w-12 animate-spin rounded-full border-b-2 border-blue-600" />
          </div>
        ) : products.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-gray-300 bg-white p-12 text-center">
            <p className="text-lg font-semibold text-gray-900">No products yet</p>
            <p className="mt-2 text-gray-500">
              Once an admin adds products, they will show up here automatically.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-4">
            {products.map((product) => (
              <div
                key={product.id}
                className="group relative overflow-hidden rounded-3xl bg-white transition-all duration-500 hover:-translate-y-2 hover:shadow-2xl"
              >
                {product.discountPercentage > 0 && (
                  <div className="absolute left-4 top-4 z-10 rounded-full bg-gray-900 px-3 py-1 text-xs font-medium text-white">
                    {product.discountPercentage}% OFF
                  </div>
                )}

                <div className="relative h-72 overflow-hidden bg-gray-100">
                  {product.image ? (
                    <img
                      src={product.image}
                      alt={product.name}
                      className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-110"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center">
                      <ImageIcon className="h-12 w-12 text-gray-300" />
                    </div>
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent opacity-0 transition-opacity duration-500 group-hover:opacity-100" />
                </div>

                <div className="p-6">
                  {product.category && (
                    <p className="mb-2 text-xs font-semibold uppercase tracking-[0.2em] text-blue-600">
                      {product.category}
                    </p>
                  )}
                  <p className="mb-2 text-sm font-medium uppercase tracking-[0.2em] text-gray-400">
                    {product.productCode}
                  </p>
                  <h3 className="line-clamp-2 text-lg font-semibold text-gray-900">{product.name}</h3>

                  <div className="mt-4 flex items-center justify-between">
                    <div className="flex items-end gap-2">
                      <span className="text-2xl font-bold text-gray-900">
                        {formatCurrency(product.sellingPrice)}
                      </span>
                      {product.actualPrice > product.sellingPrice && (
                        <span className="pb-1 text-sm text-gray-400 line-through">
                          {formatCurrency(product.actualPrice)}
                        </span>
                      )}
                    </div>
                    <button
                      type="button"
                      aria-label={`View ${product.name}`}
                      className="rounded-full bg-gray-900 p-3 text-white transition-colors transition-transform group-hover:scale-110 group-hover:bg-gray-800"
                    >
                      <ShoppingCart className="h-5 w-5" />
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
