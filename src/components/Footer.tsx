import { Mail, Phone, MapPin, Facebook, Instagram } from 'lucide-react';

export default function Footer() {
  return (
    <footer id="about" className="bg-gray-900 text-white">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8 lg:py-20">
        <div className="mb-10 grid grid-cols-1 gap-8 sm:grid-cols-2 sm:mb-14 lg:mb-16 lg:grid-cols-4 lg:gap-12">
          <div>
            <div className="mb-4 flex items-center gap-3 sm:mb-6">
              <img
                src="/Screenshot_2026-04-06_220508.png"
                alt="SpareTech logo"
                className="h-10 w-10 rounded-xl object-cover"
              />
              <span className="text-xl font-semibold">SpareTech</span>
            </div>
            <p className="mb-5 leading-relaxed text-gray-400 sm:mb-6">
              Your trusted source for premium mobile spare parts and accessories.
            </p>
            <div className="flex gap-3">
              <a
                href="#"
                aria-label="Facebook"
                className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full bg-white/10 transition-colors hover:bg-white/20"
              >
                <Facebook className="h-5 w-5" />
              </a>
              <a
                href="#"
                aria-label="Instagram"
                className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full bg-white/10 transition-colors hover:bg-white/20"
              >
                <Instagram className="h-5 w-5" />
              </a>
            </div>
          </div>

          <div>
            <h3 className="mb-4 text-lg font-semibold sm:mb-6">Products</h3>
            <ul className="space-y-1 sm:space-y-3">
              <li><a href="#categories" className="inline-flex min-h-[44px] items-center text-gray-400 transition-colors hover:text-white sm:min-h-0">Categories</a></li>
              <li><a href="#products" className="inline-flex min-h-[44px] items-center text-gray-400 transition-colors hover:text-white sm:min-h-0">Latest Products</a></li>
              <li><a href="#parts" className="inline-flex min-h-[44px] items-center text-gray-400 transition-colors hover:text-white sm:min-h-0">Quality Promise</a></li>
            </ul>
          </div>

          <div>
            <h3 className="mb-4 text-lg font-semibold sm:mb-6">Company</h3>
            <ul className="space-y-1 sm:space-y-3">
              <li><a href="#about" className="inline-flex min-h-[44px] items-center text-gray-400 transition-colors hover:text-white sm:min-h-0">About Us</a></li>
              <li><a href="#about" className="inline-flex min-h-[44px] items-center text-gray-400 transition-colors hover:text-white sm:min-h-0">Contact</a></li>
            </ul>
          </div>

          <div className="min-w-0">
            <h3 className="mb-4 text-lg font-semibold sm:mb-6">Contact</h3>
            <ul className="space-y-4">
              <li className="flex items-start gap-3">
                <Mail className="mt-0.5 h-5 w-5 flex-shrink-0 text-gray-400" />
                <span className="min-w-0 break-all text-gray-400">ferozabdullah1122@gmail.com</span>
              </li>
              <li className="flex items-start gap-3">
                <Phone className="mt-0.5 h-5 w-5 flex-shrink-0 text-gray-400" />
                <span className="min-w-0 text-gray-400">+91 9419058451</span>
              </li>
              <li className="flex items-start gap-3">
                <MapPin className="mt-0.5 h-5 w-5 flex-shrink-0 text-gray-400" />
                <span className="min-w-0 break-words text-gray-400">Aftab Market, Lalchowk, Srinagar, J&K, India</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="flex flex-col items-center justify-between gap-4 border-t border-gray-800 pt-8 text-center md:flex-row md:text-left">
          <p className="text-sm text-gray-400">
            &copy; 2026 SpareTech. All rights reserved.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2">
            <a href="#" className="text-sm text-gray-400 transition-colors hover:text-white">Privacy Policy</a>
            <a href="#" className="text-sm text-gray-400 transition-colors hover:text-white">Terms of Service</a>
            <a href="#" className="text-sm text-gray-400 transition-colors hover:text-white">Cookie Policy</a>
          </div>
        </div>
      </div>
    </footer>
  );
}
