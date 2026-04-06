import { Smartphone, Menu, X, ShoppingCart } from 'lucide-react';
import { useState } from 'react';

export default function Header() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <header className="fixed top-0 left-0 right-0 z-50 bg-white/80 backdrop-blur-xl border-b border-gray-200">
      <nav className="max-w-7xl mx-auto px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          <div className="flex items-center gap-2">
            <Smartphone className="w-7 h-7 text-gray-900" strokeWidth={2} />
            <span className="text-xl font-semibold tracking-tight">SpareTech</span>
          </div>

          <div className="hidden md:flex items-center gap-8">
            <a href="#products" className="text-sm font-medium text-gray-700 hover:text-gray-900 transition-colors">
              Products
            </a>
            <a href="#accessories" className="text-sm font-medium text-gray-700 hover:text-gray-900 transition-colors">
              Accessories
            </a>
            <a href="#parts" className="text-sm font-medium text-gray-700 hover:text-gray-900 transition-colors">
              Spare Parts
            </a>
            <a href="#about" className="text-sm font-medium text-gray-700 hover:text-gray-900 transition-colors">
              About
            </a>
            <button className="flex items-center gap-2 text-sm font-medium text-gray-700 hover:text-gray-900 transition-colors">
              <ShoppingCart className="w-5 h-5" />
            </button>
          </div>

          <button
            className="md:hidden p-2"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          >
            {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>

        {mobileMenuOpen && (
          <div className="md:hidden py-4 space-y-4">
            <a href="#products" className="block text-sm font-medium text-gray-700">
              Products
            </a>
            <a href="#accessories" className="block text-sm font-medium text-gray-700">
              Accessories
            </a>
            <a href="#parts" className="block text-sm font-medium text-gray-700">
              Spare Parts
            </a>
            <a href="#about" className="block text-sm font-medium text-gray-700">
              About
            </a>
          </div>
        )}
      </nav>
    </header>
  );
}
