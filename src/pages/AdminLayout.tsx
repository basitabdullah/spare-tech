// filepath: src/pages/AdminLayout.tsx
import { useState } from 'react';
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
  const [sidebarOpen, setSidebarOpen] = useState(true);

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

  return (
    <div className="flex min-h-screen bg-gray-100 font-sans text-gray-900">
      <aside
        className={`${sidebarOpen ? 'w-64' : 'w-20'} fixed z-30 h-screen border-r border-gray-200 bg-white transition-all duration-300 lg:relative`}
      >
        <div className="flex h-20 items-center justify-between border-b border-gray-200 px-4">
          {sidebarOpen && (
            <Link to="/admin" className="flex items-center gap-4">
              <img
                src="/sparetech-mark-tight.png"
                alt="SpareTech logo"
                className="h-11 w-11 rounded-2xl object-cover shadow-sm"
              />
              <span className="text-2xl font-semibold tracking-tight text-gray-900">SpareTech</span>
            </Link>
          )}
          <button
            type="button"
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="rounded-lg p-2 hover:bg-gray-100 lg:hidden"
          >
            {sidebarOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        <nav className="space-y-2 p-4">
          {menuItems.map((item) => {
            const isActive = location.pathname === item.path;
            return (
              <Link
                key={item.path}
                to={item.path}
                className={`flex items-center gap-3 rounded-lg px-4 py-3 transition ${
                  isActive ? 'bg-blue-50 text-blue-600' : 'text-gray-600 hover:bg-gray-50'
                }`}
              >
                <item.icon className="h-5 w-5 flex-shrink-0" />
                {sidebarOpen && <span className="font-medium">{item.label}</span>}
              </Link>
            );
          })}
        </nav>

        <div className="absolute bottom-0 left-0 right-0 border-t border-gray-200 p-4">
          {sidebarOpen && user && (
            <div className="mb-3 px-2">
              <p className="truncate text-sm font-medium text-gray-900">{user.email}</p>
              <p className="text-xs text-gray-500">Admin</p>
            </div>
          )}
          <button
            type="button"
            onClick={handleLogout}
            className={`flex w-full items-center gap-3 rounded-lg px-4 py-3 text-red-600 transition hover:bg-red-50 ${
              !sidebarOpen ? 'justify-center' : ''
            }`}
          >
            <LogOut className="h-5 w-5" />
            {sidebarOpen && <span className="font-medium">Logout</span>}
          </button>
        </div>
      </aside>

      <div className="flex min-h-screen flex-1 flex-col">
        <header className="flex h-20 items-center justify-between border-b border-gray-200 bg-white px-6">
          <button
            type="button"
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="hidden rounded-lg p-2 hover:bg-gray-100 lg:flex"
          >
            <Menu className="h-5 w-5" />
          </button>
          <div className="flex items-center gap-4">
            <Link
              to="/"
              className="flex items-center gap-1 text-sm font-medium text-blue-600 hover:text-blue-700"
            >
              View Store <ChevronRight className="h-4 w-4" />
            </Link>
          </div>
        </header>

        <main className="flex-1 overflow-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
