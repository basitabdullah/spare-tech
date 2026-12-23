// filepath: src/pages/AdminDashboard.tsx
import { useEffect, useState } from 'react';
import { collection, getDocs, query, where } from 'firebase/firestore';
import { db } from '../firebase/config';
import { formatCurrency } from '../lib/currency';
import { getSaleTotalQuantity } from '../lib/sales';
import { Sale } from '../lib/types';
import { Link } from 'react-router-dom';
import { Package, ShoppingCart, DollarSign, TrendingUp, ArrowRight } from 'lucide-react';

export default function AdminDashboard() {
  const [stats, setStats] = useState({
    totalProducts: 0,
    todaySales: 0,
    todayRevenue: 0,
    totalTransactions: 0
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    try {
      // Get total products
      const productsSnapshot = await getDocs(collection(db, 'products'));
      
      // Get today's sales
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const salesQuery = query(
        collection(db, 'sales'),
        where('saleDate', '>=', today)
      );
      const salesSnapshot = await getDocs(salesQuery);
      
      const sales = salesSnapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      })) as Sale[];
      const totalRevenue = sales.reduce((sum, sale) => sum + (sale.totalAmount || 0), 0);
      const totalItems = sales.reduce((sum, sale) => sum + getSaleTotalQuantity(sale), 0);

      setStats({
        totalProducts: productsSnapshot.size,
        todaySales: totalItems,
        todayRevenue: totalRevenue,
        totalTransactions: salesSnapshot.size
      });
    } catch (error) {
      console.error('Error fetching stats:', error);
    } finally {
      setLoading(false);
    }
  };

  const cards = [
    {
      title: 'Total Products',
      value: stats.totalProducts,
      icon: Package,
      color: 'from-blue-500 to-blue-600',
      link: '/admin/products'
    },
    {
      title: "Today's Sales",
      value: stats.todaySales,
      icon: ShoppingCart,
      color: 'from-green-500 to-green-600',
      link: '/admin/sales'
    },
    {
      title: "Today's Revenue",
      value: formatCurrency(stats.todayRevenue),
      icon: DollarSign,
      color: 'from-purple-500 to-purple-600',
      link: '/admin/sales'
    },
    {
      title: 'Transactions',
      value: stats.totalTransactions,
      icon: TrendingUp,
      color: 'from-orange-500 to-orange-600',
      link: '/admin/sales'
    }
  ];

  return (
    <div className="p-4 sm:p-6">
      {/* Welcome */}
      <div className="mb-6 sm:mb-8">
        <h1 className="text-xl font-bold text-gray-900 sm:text-2xl">Welcome back!</h1>
        <p className="mt-1 text-sm text-gray-600 sm:text-base">
          Here's what's happening with your store today.
        </p>
      </div>

      {/* Stats Grid */}
      {loading ? (
        <div className="grid grid-cols-1 gap-4 min-[420px]:grid-cols-2 sm:gap-6 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-32 animate-pulse rounded-xl bg-gray-200" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 min-[420px]:grid-cols-2 sm:gap-6 lg:grid-cols-4">
          {cards.map((card, index) => (
            <Link
              key={index}
              to={card.link}
              className={`group min-w-0 rounded-xl bg-gradient-to-br p-4 text-white transition hover:shadow-lg sm:p-6 ${card.color}`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs text-white/80 sm:text-sm">{card.title}</p>
                  <p className="mt-1 break-words text-2xl font-bold sm:text-3xl">{card.value}</p>
                </div>
                <card.icon className="h-8 w-8 flex-shrink-0 text-white/50 sm:h-10 sm:w-10" />
              </div>
              <div className="mt-3 flex items-center text-xs text-white/75 group-hover:text-white sm:mt-4 sm:text-sm">
                View details <ArrowRight className="ml-1 h-4 w-4" />
              </div>
            </Link>
          ))}
        </div>
      )}

      {/* Quick Actions */}
      <div className="mt-6 grid grid-cols-1 gap-4 sm:mt-8 sm:gap-6 md:grid-cols-2">
        <Link
          to="/admin/products"
          className="min-h-[44px] rounded-xl border border-gray-200 bg-white p-4 shadow-sm transition hover:shadow-md sm:p-6"
        >
          <div className="flex items-center gap-4">
            <div className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-xl bg-blue-100">
              <Package className="h-6 w-6 text-blue-600" />
            </div>
            <div className="min-w-0">
              <h3 className="font-semibold text-gray-900">Manage Products</h3>
              <p className="text-sm text-gray-500">Add, edit, or remove products</p>
            </div>
          </div>
        </Link>
        <Link
          to="/admin/sales"
          className="min-h-[44px] rounded-xl border border-gray-200 bg-white p-4 shadow-sm transition hover:shadow-md sm:p-6"
        >
          <div className="flex items-center gap-4">
            <div className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-xl bg-green-100">
              <ShoppingCart className="h-6 w-6 text-green-600" />
            </div>
            <div className="min-w-0">
              <h3 className="font-semibold text-gray-900">Record Sales</h3>
              <p className="text-sm text-gray-500">Make new sales transactions</p>
            </div>
          </div>
        </Link>
      </div>
    </div>
  );
}
