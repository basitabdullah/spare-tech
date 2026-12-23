// filepath: src/pages/AdminLayout.tsx
import { useEffect, useState } from 'react';
import { Link, Outlet, useNavigate, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  Package,
  ShoppingCart,
  History,
  Images,
  LogOut,
  Menu,
  X,
  ChevronRight,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function AdminLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [desktopSidebarOpen, setDesktopSidebarOpen] = useState(true);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  useEffect(() => {
    setMobileSidebarOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!mobileSidebarOpen) {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMobileSidebarOpen(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [mobileSidebarOpen]);

  const handleLogout = async () => {
    try {
      await logout();
      navigate('/login');
    } catch (error) {
      console.error('Error logging out:', error);
    }
  };

  const menuItems = [
    { path: '/admin', icon: LayoutDashboard, label: 'Dashboard' },
    { path: '/admin/home-carousel', icon: Images, label: 'Home Carousel' },
    { path: '/admin/products', icon: Package, label: 'Products' },
    { path: '/admin/sales', icon: ShoppingCart, label: 'Sales' },
    { path: '/admin/sales/history', icon: History, label: 'All Sales' },
  ];

  const currentPageLabel =
    menuItems.find((item) => item.path === location.pathname)?.label ?? 'Admin';

  return (
    <div className="flex min-h-screen bg-gray-100 font-sans text-gray-900">
      {mobileSidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/45 backdrop-blur-[1px] lg:hidden"
          onClick={() => setMobileSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-40 flex h-[100dvh] w-64 max-w-[85vw] flex-col border-r border-gray-200 bg-white shadow-xl transition-all duration-300 lg:sticky lg:top-0 lg:z-20 lg:h-screen lg:shadow-none ${
          mobileSidebarOpen ? 'translate-x-0' : '-translate-x-full'
        } lg:translate-x-0 ${desktopSidebarOpen ? 'lg:w-64' : 'lg:w-20'}`}
        aria-label="Admin navigation"
      >
        <div className="flex h-16 flex-shrink-0 items-center justify-between border-b border-gray-200 px-4 lg:h-20">
          <Link
            to="/admin"
            onClick={() => setMobileSidebarOpen(false)}
            className={`flex min-w-0 items-center gap-3 ${
              !desktopSidebarOpen ? 'lg:justify-center lg:w-full' : ''
            }`}
          >
            <img
              src="/sparetech-mark-tight.png"
              alt="SpareTech logo"
              className="h-10 w-10 flex-shrink-0 rounded-xl object-cover shadow-sm lg:h-11 lg:w-11 lg:rounded-2xl"
            />
            <span
              className={`truncate text-xl font-semibold tracking-tight text-gray-900 lg:text-2xl ${
                !desktopSidebarOpen ? 'lg:hidden' : ''
              }`}
            >
              SpareTech
            </span>
          </Link>
          <button
            type="button"
            onClick={() => setMobileSidebarOpen(false)}
            aria-label="Close navigation menu"
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg text-gray-600 hover:bg-gray-100 lg:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 space-y-1.5 overflow-y-auto p-3 sm:p-4">
          {menuItems.map((item) => {
            const isActive = location.pathname === item.path;
            return (
              <Link
                key={item.path}
                to={item.path}
                title={item.label}
                onClick={() => setMobileSidebarOpen(false)}
                className={`flex min-h-[44px] items-center gap-3 rounded-lg px-3.5 py-2.5 transition ${
                  isActive ? 'bg-blue-50 text-blue-600' : 'text-gray-600 hover:bg-gray-50'
                } ${!desktopSidebarOpen ? 'lg:justify-center lg:px-2' : ''}`}
              >
                <item.icon className="h-5 w-5 flex-shrink-0" />
                <span className={`truncate font-medium ${!desktopSidebarOpen ? 'lg:hidden' : ''}`}>
                  {item.label}
                </span>
              </Link>
            );
          })}
        </nav>

        <div className="flex-shrink-0 border-t border-gray-200 p-3 sm:p-4">
          {user && (
            <div className={`mb-3 px-2 ${!desktopSidebarOpen ? 'lg:hidden' : ''}`}>
              <p className="truncate text-sm font-medium text-gray-900">{user.email}</p>
              <p className="text-xs text-gray-500">Admin</p>
            </div>
          )}
          <button
            type="button"
            onClick={handleLogout}
            title="Logout"
            className={`flex min-h-[44px] w-full items-center gap-3 rounded-lg px-3.5 py-2.5 text-red-600 transition hover:bg-red-50 ${
              !desktopSidebarOpen ? 'lg:justify-center lg:px-2' : ''
            }`}
          >
            <LogOut className="h-5 w-5 flex-shrink-0" />
            <span className={`font-medium ${!desktopSidebarOpen ? 'lg:hidden' : ''}`}>Logout</span>
          </button>
        </div>
      </aside>

      <div className="flex min-h-screen min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-3 border-b border-gray-200 bg-white px-4 sm:px-6 lg:h-20">
          <div className="flex min-w-0 items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={() => setMobileSidebarOpen(true)}
              aria-label="Open navigation menu"
              className="flex min-h-[44px] min-w-[44px] flex-shrink-0 items-center justify-center rounded-lg text-gray-700 hover:bg-gray-100 lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={() => setDesktopSidebarOpen(!desktopSidebarOpen)}
              aria-label={desktopSidebarOpen ? 'Collapse sidebar' : 'Expand sidebar'}
              className="hidden min-h-[44px] min-w-[44px] flex-shrink-0 items-center justify-center rounded-lg text-gray-700 hover:bg-gray-100 lg:flex"
            >
              <Menu className="h-5 w-5" />
            </button>
            <span className="truncate text-base font-semibold text-gray-900 lg:hidden">
              {currentPageLabel}
            </span>
          </div>

          <div className="flex flex-shrink-0 items-center gap-3">
            <Link
              to="/"
              className="inline-flex min-h-[44px] items-center gap-1 whitespace-nowrap px-2 text-sm font-medium text-blue-600 hover:text-blue-700"
            >
              View Store <ChevronRight className="h-4 w-4" />
            </Link>
          </div>
        </header>

        <main className="min-w-0 flex-1 overflow-x-hidden">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
