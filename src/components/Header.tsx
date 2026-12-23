import { Menu, X, ShoppingCart, LogIn, LayoutDashboard, UserPlus, LogOut } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const navLinks = [
  { href: '#categories', label: 'Categories' },
  { href: '#products', label: 'Products' },
  { href: '#parts', label: 'Quality' },
  { href: '#about', label: 'About' },
];

export default function Header() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { user, isAdmin, logout } = useAuth();

  const handleLogout = async () => {
    try {
      await logout();
      setMobileMenuOpen(false);
    } catch (error) {
      console.error('Error logging out:', error);
    }
  };

  return (
    <header className="fixed top-0 left-0 right-0 z-50 border-b border-gray-200 bg-white/90 backdrop-blur-xl">
      <nav className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between sm:h-20 lg:h-24">
          <Link to="/" className="flex min-w-0 items-center gap-2.5 sm:gap-4" onClick={() => setMobileMenuOpen(false)}>
            <img
              src="/sparetech-mark-tight.png"
              alt="SpareTech logo"
              className="h-10 w-10 flex-shrink-0 rounded-xl object-cover shadow-sm sm:h-12 sm:w-12 sm:rounded-2xl lg:h-14 lg:w-14"
            />
            <span className="truncate text-xl font-semibold tracking-tight text-gray-900 sm:text-2xl lg:text-[1.75rem]">
              SpareTech
            </span>
          </Link>

          <div className="hidden items-center gap-6 lg:flex xl:gap-8">
            {navLinks.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="whitespace-nowrap text-sm font-medium text-gray-700 transition-colors hover:text-gray-900"
              >
                {link.label}
              </a>
            ))}
            <button
              type="button"
              aria-label="Open cart"
              className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full text-sm font-medium text-gray-700 transition-colors hover:bg-gray-100 hover:text-gray-900"
            >
              <ShoppingCart className="h-5 w-5" />
            </button>

            {user ? (
              <>
                {isAdmin && (
                  <Link
                    to="/admin/products"
                    className="inline-flex min-h-[44px] items-center gap-2 whitespace-nowrap rounded-full bg-gray-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-gray-700"
                  >
                    <LayoutDashboard className="h-4 w-4" />
                    Admin Panel
                  </Link>
                )}
                <button
                  type="button"
                  onClick={handleLogout}
                  className="inline-flex min-h-[44px] items-center gap-2 whitespace-nowrap rounded-full border border-gray-300 px-4 py-2 text-sm font-semibold text-gray-700 transition hover:border-gray-400 hover:text-gray-900"
                >
                  <LogOut className="h-4 w-4" />
                  Logout
                </button>
              </>
            ) : (
              <>
                <Link
                  to="/login?mode=signup"
                  className="inline-flex min-h-[44px] items-center gap-2 whitespace-nowrap px-2 text-sm font-semibold text-gray-700 transition hover:text-gray-900"
                >
                  <UserPlus className="h-4 w-4" />
                  Sign Up
                </Link>
                <Link
                  to="/login"
                  className="inline-flex min-h-[44px] items-center gap-2 whitespace-nowrap rounded-full bg-gray-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-gray-700"
                >
                  <LogIn className="h-4 w-4" />
                  Login
                </Link>
              </>
            )}
          </div>

          <div className="flex items-center gap-1 lg:hidden">
            <button
              type="button"
              aria-label="Open cart"
              className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg text-gray-700 transition hover:bg-gray-100"
            >
              <ShoppingCart className="h-5 w-5" />
            </button>
            <button
              type="button"
              aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={mobileMenuOpen}
              className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg text-gray-900 transition hover:bg-gray-100"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            >
              {mobileMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="max-h-[calc(100dvh-4.5rem)] space-y-2 overflow-y-auto border-t border-gray-100 pb-5 pt-3 lg:hidden">
            {navLinks.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="flex min-h-[44px] items-center rounded-xl px-3 text-base font-medium text-gray-700 transition hover:bg-gray-50 hover:text-gray-900"
                onClick={() => setMobileMenuOpen(false)}
              >
                {link.label}
              </a>
            ))}

            <div className="pt-2">
              {user ? (
                <div className="flex flex-col gap-2.5">
                  {isAdmin && (
                    <Link
                      to="/admin/products"
                      className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full bg-gray-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-gray-800"
                      onClick={() => setMobileMenuOpen(false)}
                    >
                      <LayoutDashboard className="h-4 w-4" />
                      Admin Panel
                    </Link>
                  )}
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full border border-gray-300 px-4 py-2.5 text-sm font-semibold text-gray-700 transition hover:bg-gray-50"
                  >
                    <LogOut className="h-4 w-4" />
                    Logout
                  </button>
                </div>
              ) : (
                <div className="flex flex-col gap-2.5 sm:flex-row">
                  <Link
                    to="/login?mode=signup"
                    className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full border border-gray-300 px-4 py-2.5 text-sm font-semibold text-gray-700 transition hover:bg-gray-50"
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    <UserPlus className="h-4 w-4" />
                    Sign Up
                  </Link>
                  <Link
                    to="/login"
                    className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full bg-gray-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-gray-800"
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    <LogIn className="h-4 w-4" />
                    Login
                  </Link>
                </div>
              )}
            </div>
          </div>
        )}
      </nav>
    </header>
  );
}
