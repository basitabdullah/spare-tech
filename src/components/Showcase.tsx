import { Award, Truck, Shield, Headphones } from 'lucide-react';

export default function Showcase() {
  return (
    <section id="parts" className="relative overflow-hidden bg-gray-900 py-16 text-white sm:py-24 lg:py-32">
      <div className="absolute inset-0 opacity-10">
        <div className="absolute left-1/4 top-0 h-96 w-96 rounded-full bg-blue-500 blur-3xl" />
        <div className="absolute bottom-0 right-1/4 h-96 w-96 rounded-full bg-gray-500 blur-3xl" />
      </div>

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-16 grid grid-cols-1 items-center gap-10 sm:mb-24 lg:mb-32 lg:grid-cols-2 lg:gap-16">
          <div>
            <h2 className="mb-4 text-3xl font-bold tracking-tight sm:mb-6 sm:text-5xl md:text-6xl">
              Premium Quality.
              <br />
              <span className="text-gray-400">Always.</span>
            </h2>
            <p className="mb-6 text-base leading-relaxed text-gray-300 sm:mb-8 sm:text-xl">
              We source only the finest quality parts and accessories, ensuring your devices get the treatment they deserve.
            </p>
            <button
              type="button"
              className="min-h-[48px] w-full rounded-full bg-white px-8 py-3.5 font-medium text-gray-900 transition-all hover:bg-gray-100 sm:w-auto sm:hover:scale-105"
            >
              Learn More
            </button>
          </div>

          <div className="relative">
            <div className="absolute inset-0 bg-gradient-to-r from-blue-500 to-gray-600 blur-3xl opacity-30" />
            <img
              src="https://images.pexels.com/photos/1092644/pexels-photo-1092644.jpeg?auto=compress&cs=tinysrgb&w=1200"
              alt="Quality parts"
              className="relative aspect-[4/3] w-full rounded-2xl object-cover shadow-2xl transition-transform duration-500 sm:rounded-3xl sm:hover:scale-105"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-6 lg:grid-cols-4 lg:gap-8">
          <div className="group text-center">
            <div className="mb-3 inline-flex rounded-2xl bg-white/10 p-3.5 transition-colors group-hover:bg-white/20 sm:mb-4 sm:p-4">
              <Award className="h-7 w-7 sm:h-8 sm:w-8" />
            </div>
            <h3 className="mb-1 text-base font-semibold sm:mb-2 sm:text-xl">Certified Quality</h3>
            <p className="text-xs text-gray-400 sm:text-base">All products tested and verified</p>
          </div>

          <div className="group text-center">
            <div className="mb-3 inline-flex rounded-2xl bg-white/10 p-3.5 transition-colors group-hover:bg-white/20 sm:mb-4 sm:p-4">
              <Truck className="h-7 w-7 sm:h-8 sm:w-8" />
            </div>
            <h3 className="mb-1 text-base font-semibold sm:mb-2 sm:text-xl">Fast Delivery</h3>
            <p className="text-xs text-gray-400 sm:text-base">Express shipping available</p>
          </div>

          <div className="group text-center">
            <div className="mb-3 inline-flex rounded-2xl bg-white/10 p-3.5 transition-colors group-hover:bg-white/20 sm:mb-4 sm:p-4">
              <Shield className="h-7 w-7 sm:h-8 sm:w-8" />
            </div>
            <h3 className="mb-1 text-base font-semibold sm:mb-2 sm:text-xl">Warranty</h3>
            <p className="text-xs text-gray-400 sm:text-base">90-day guarantee on all parts</p>
          </div>

          <div className="group text-center">
            <div className="mb-3 inline-flex rounded-2xl bg-white/10 p-3.5 transition-colors group-hover:bg-white/20 sm:mb-4 sm:p-4">
              <Headphones className="h-7 w-7 sm:h-8 sm:w-8" />
            </div>
            <h3 className="mb-1 text-base font-semibold sm:mb-2 sm:text-xl">Expert Support</h3>
            <p className="text-xs text-gray-400 sm:text-base">24/7 technical assistance</p>
          </div>
        </div>
      </div>
    </section>
  );
}
