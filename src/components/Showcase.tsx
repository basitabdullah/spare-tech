import { Award, Truck, Shield, Headphones } from 'lucide-react';

export default function Showcase() {
  return (
    <section id="parts" className="py-32 bg-gray-900 text-white relative overflow-hidden">
      <div className="absolute inset-0 opacity-10">
        <div className="absolute top-0 left-1/4 w-96 h-96 bg-blue-500 rounded-full blur-3xl" />
        <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-gray-500 rounded-full blur-3xl" />
      </div>

      <div className="relative max-w-7xl mx-auto px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center mb-32">
          <div>
            <h2 className="text-5xl md:text-6xl font-bold tracking-tight mb-6">
              Premium Quality.
              <br />
              <span className="text-gray-400">Always.</span>
            </h2>
            <p className="text-xl text-gray-300 leading-relaxed mb-8">
              We source only the finest quality parts and accessories, ensuring your devices get the treatment they deserve.
            </p>
            <button className="px-8 py-4 bg-white text-gray-900 rounded-full font-medium hover:bg-gray-100 transition-all hover:scale-105">
              Learn More
            </button>
          </div>

          <div className="relative">
            <div className="absolute inset-0 bg-gradient-to-r from-blue-500 to-gray-600 blur-3xl opacity-30" />
            <img
              src="https://images.pexels.com/photos/1092644/pexels-photo-1092644.jpeg?auto=compress&cs=tinysrgb&w=1200"
              alt="Quality parts"
              className="relative rounded-3xl shadow-2xl hover:scale-105 transition-transform duration-500"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          <div className="text-center group">
            <div className="inline-flex p-4 bg-white/10 rounded-2xl mb-4 group-hover:bg-white/20 transition-colors">
              <Award className="w-8 h-8" />
            </div>
            <h3 className="text-xl font-semibold mb-2">Certified Quality</h3>
            <p className="text-gray-400">All products tested and verified</p>
          </div>

          <div className="text-center group">
            <div className="inline-flex p-4 bg-white/10 rounded-2xl mb-4 group-hover:bg-white/20 transition-colors">
              <Truck className="w-8 h-8" />
            </div>
            <h3 className="text-xl font-semibold mb-2">Fast Delivery</h3>
            <p className="text-gray-400">Express shipping available</p>
          </div>

          <div className="text-center group">
            <div className="inline-flex p-4 bg-white/10 rounded-2xl mb-4 group-hover:bg-white/20 transition-colors">
              <Shield className="w-8 h-8" />
            </div>
            <h3 className="text-xl font-semibold mb-2">Warranty</h3>
            <p className="text-gray-400">90-day guarantee on all parts</p>
          </div>

          <div className="text-center group">
            <div className="inline-flex p-4 bg-white/10 rounded-2xl mb-4 group-hover:bg-white/20 transition-colors">
              <Headphones className="w-8 h-8" />
            </div>
            <h3 className="text-xl font-semibold mb-2">Expert Support</h3>
            <p className="text-gray-400">24/7 technical assistance</p>
          </div>
        </div>
      </div>
    </section>
  );
}
