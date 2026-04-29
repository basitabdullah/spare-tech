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
    <div className="p-6">
      {/* Welcome */}
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">Welcome back!</h1>
        <p className="text-gray-600">Here's what's happening with your store today.</p>
      </div>

      {/* Stats Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {[1, 2, 3, 4].map(i => (
            <div key={i} className="bg-gray-200 animate-pulse h-32 rounded-xl"></div>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {cards.map((card, index) => (
            <Link
              key={index}
              to={card.link}
              className={`bg-gradient-to-br ${card.color} rounded-xl p-6 text-white hover:shadow-lg transition group`}
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-white/80 text-sm">{card.title}</p>
                  <p className="text-3xl font-bold mt-1">{card.value}</p>
                </div>
                <card.icon className="w-10 h-10 text-white/50" />
              </div>
              <div className="mt-4 flex items-center text-sm text-white/70 group-hover:text-white">
                View details <ArrowRight className="w-4 h-4 ml-1" />
              </div>
            </Link>
          ))}
        </div>
      )}

      {/* Quick Actions */}
      <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-6">
        <Link
          to="/admin/products"
          className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 hover:shadow-md transition"
        >
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-blue-100 rounded-xl flex items-center justify-center">
              <Package className="w-6 h-6 text-blue-600" />
            </div>
            <div>
              <h3 className="font-semibold text-gray-900">Manage Products</h3>
              <p className="text-sm text-gray-500">Add, edit, or remove products</p>
            </div>
          </div>
        </Link>
        <Link
          to="/admin/sales"
          className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 hover:shadow-md transition"
        >
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-green-100 rounded-xl flex items-center justify-center">
              <ShoppingCart className="w-6 h-6 text-green-600" />
            </div>
            <div>
              <h3 className="font-semibold text-gray-900">Record Sales</h3>
              <p className="text-sm text-gray-500">Make new sales transactions</p>
            </div>
          </div>
        </Link>
      </div>
    </div>
  );
}
