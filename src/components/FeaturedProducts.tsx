import { ShoppingCart, Star } from 'lucide-react';

const products = [
  {
    id: 1,
    name: 'iPhone 14 Pro OLED Display',
    price: '$189.99',
    rating: 4.9,
    image: 'https://images.pexels.com/photos/788946/pexels-photo-788946.jpeg?auto=compress&cs=tinysrgb&w=600',
    badge: 'Bestseller',
  },
  {
    id: 2,
    name: 'Premium Wireless Earbuds',
    price: '$79.99',
    rating: 4.8,
    image: 'https://images.pexels.com/photos/3394650/pexels-photo-3394650.jpeg?auto=compress&cs=tinysrgb&w=600',
    badge: 'New',
  },
  {
    id: 3,
    name: 'Magnetic Phone Case',
    price: '$29.99',
    rating: 4.7,
    image: 'https://images.pexels.com/photos/4195325/pexels-photo-4195325.jpeg?auto=compress&cs=tinysrgb&w=600',
    badge: 'Popular',
  },
  {
    id: 4,
    name: 'Fast Charging Cable Set',
    price: '$24.99',
    rating: 4.9,
    image: 'https://images.pexels.com/photos/4526403/pexels-photo-4526403.jpeg?auto=compress&cs=tinysrgb&w=600',
    badge: 'Bestseller',
  },
];

export default function FeaturedProducts() {
  return (
    <section id="accessories" className="py-32 bg-gradient-to-b from-white to-gray-50">
      <div className="max-w-7xl mx-auto px-6 lg:px-8">
        <div className="text-center mb-20">
          <h2 className="text-5xl md:text-6xl font-bold tracking-tight text-gray-900 mb-6">
            Featured Products
          </h2>
          <p className="text-xl text-gray-600">
            Handpicked essentials for your devices
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          {products.map((product) => (
            <div
              key={product.id}
              className="group relative bg-white rounded-3xl overflow-hidden hover:shadow-2xl transition-all duration-500 hover:-translate-y-2"
            >
              {product.badge && (
                <div className="absolute top-4 left-4 z-10 px-3 py-1 bg-gray-900 text-white text-xs font-medium rounded-full">
                  {product.badge}
                </div>
              )}

              <div className="relative h-72 bg-gray-100 overflow-hidden">
                <img
                  src={product.image}
                  alt={product.name}
                  className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
              </div>

              <div className="p-6">
                <div className="flex items-center gap-1 mb-2">
                  <Star className="w-4 h-4 fill-yellow-400 text-yellow-400" />
                  <span className="text-sm font-medium text-gray-700">{product.rating}</span>
                </div>

                <h3 className="text-lg font-semibold text-gray-900 mb-2 line-clamp-2">
                  {product.name}
                </h3>

                <div className="flex items-center justify-between mt-4">
                  <span className="text-2xl font-bold text-gray-900">{product.price}</span>
                  <button className="p-3 bg-gray-900 text-white rounded-full hover:bg-gray-800 transition-colors group-hover:scale-110 transition-transform">
                    <ShoppingCart className="w-5 h-5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="text-center mt-16">
          <button className="px-8 py-4 bg-gray-900 text-white rounded-full font-medium hover:bg-gray-800 transition-all hover:scale-105">
            View All Products
          </button>
        </div>
      </div>
    </section>
  );
}
