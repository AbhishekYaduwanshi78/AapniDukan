'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { formatPrice, formatDate } from '@/lib/api';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { ProductCard } from '@/components/product/ProductCard';
import { AccountLayout } from './layout';

const quickActions = [
  { name: 'Track Order', href: '/account/orders', icon: '📦', description: 'Check your order status' },
  { name: 'Buy Again', href: '/account/orders?filter=reorder', icon: '🔄', description: 'Reorder previous items' },
  { name: 'Wishlist', href: '/account/wishlist', icon: '❤️', description: 'View saved items' },
  { name: 'Manage Addresses', href: '/account/addresses', icon: '📍', description: 'Add or edit addresses' },
];

export default function AccountPage() {
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    totalOrders: 0,
    pendingOrders: 0,
    wishlistCount: 0,
    totalSpent: 0,
  });

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      const [ordersRes, wishlistRes] = await Promise.all([
        api.get('/orders', { params: { limit: 5 } }),
        api.get('/wishlist'),
      ]);

      setOrders(ordersRes.data.data.orders);
      setStats({
        totalOrders: ordersRes.data.meta.total,
        pendingOrders: ordersRes.data.data.orders.filter((o: any) => ['placed', 'confirmed', 'packed', 'shipped', 'out_for_delivery'].includes(o.status)).length,
        wishlistCount: wishlistRes.data.data.items.length,
        totalSpent: ordersRes.data.data.orders
          .filter((o: any) => o.payment_status === 'paid')
          .reduce((sum: number, o: any) => sum + parseFloat(o.total), 0),
      });
    } catch (error) {
      console.error('Failed to fetch dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  const getStatusBadge = (status: string) => {
    const variants: Record<string, 'primary' | 'success' | 'warning' | 'danger' | 'gray'> = {
      placed: 'primary',
      confirmed: 'primary',
      packed: 'warning',
      shipped: 'warning',
      out_for_delivery: 'warning',
      delivered: 'success',
      cancelled: 'danger',
      returned: 'danger',
      refunded: 'gray',
    };
    return variants[status] || 'gray';
  };

  const formatStatus = (status: string) => {
    return status.split('_').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
  };

  return (
    <AccountLayout>
      <div className="space-y-8">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">My Dashboard</h1>
          <p className="text-gray-500 mt-1">Welcome back! Here's what's happening with your account.</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white rounded-xl border border-gray-200 p-6">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-lg bg-blue-100 flex items-center justify-center">
                <span className="text-xl">📦</span>
              </div>
              <div>
                <p className="text-sm text-gray-500">Total Orders</p>
                <p className="text-2xl font-bold text-gray-900">{stats.totalOrders}</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-xl border border-gray-200 p-6">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-lg bg-yellow-100 flex items-center justify-center">
                <span className="text-xl">⏳</span>
              </div>
              <div>
                <p className="text-sm text-gray-500">Pending Orders</p>
                <p className="text-2xl font-bold text-gray-900">{stats.pendingOrders}</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-xl border border-gray-200 p-6">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-lg bg-red-100 flex items-center justify-center">
                <span className="text-xl">❤️</span>
              </div>
              <div>
                <p className="text-sm text-gray-500">Wishlist Items</p>
                <p className="text-2xl font-bold text-gray-900">{stats.wishlistCount}</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-xl border border-gray-200 p-6">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-lg bg-green-100 flex items-center justify-center">
                <span className="text-xl">💰</span>
              </div>
              <div>
                <p className="text-sm text-gray-500">Total Spent</p>
                <p className="text-2xl font-bold text-gray-900">{formatPrice(stats.totalSpent)}</p>
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {quickActions.map((action) => (
            <Link
              key={action.name}
              href={action.href}
              className="bg-white rounded-xl border border-gray-200 p-6 hover:border-primary-300 hover:shadow-md transition-all flex items-center gap-4"
            >
              <div className="w-14 h-14 rounded-lg bg-primary-50 flex items-center justify-center text-2xl">
                {action.icon}
              </div>
              <div>
                <h3 className="font-medium text-gray-900">{action.name}</h3>
                <p className="text-sm text-gray-500">{action.description}</p>
              </div>
              <span className="ml-auto text-primary-600">→</span>
            </Link>
          ))}
        </div>

        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <div className="p-6 border-b border-gray-200 flex items-center justify-between">
            <h2 className="text-lg font-bold text-gray-900">Recent Orders</h2>
            <Link href="/account/orders" className="text-primary-600 hover:underline text-sm font-medium">View All</Link>
          </div>
          <div className="divide-y divide-gray-200">
            {loading ? (
              Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="p-6 animate-pulse">
                  <div className="flex gap-4">
                    <div className="w-16 h-16 bg-gray-200 rounded-lg" />
                    <div className="flex-1 space-y-2">
                      <div className="h-4 w-1/4 bg-gray-200 rounded" />
                      <div className="h-3 w-1/3 bg-gray-200 rounded" />
                    </div>
                  </div>
                </div>
              ))
            ) : orders.length > 0 ? (
              orders.map((order) => (
                <Link
                  key={order.id}
                  href={`/account/orders/${order.id}`}
                  className="p-4 flex items-center gap-4 hover:bg-gray-50 transition-colors"
                >
                  <div className="relative w-16 h-16 flex-shrink-0 rounded-lg overflow-hidden bg-gray-100">
                    {order.items?.[0]?.variant?.images?.[0] && (
                      <Image
                        src={order.items[0].variant.images[0]}
                        alt={order.items[0].product_name}
                        fill
                        className="object-cover"
                        sizes="64px"
                      />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <p className="font-medium text-gray-900 truncate">{order.items?.[0]?.product_name || 'Order'}</p>
                      <Badge variant={getStatusBadge(order.status)}>{formatStatus(order.status)}</Badge>
                    </div>
                    <p className="text-sm text-gray-500">Order #{order.order_number} • {formatDate(order.created_at)}</p>
                    <p className="text-sm font-medium text-primary-600">{formatPrice(order.total)}</p>
                  </div>
                  <svg className="h-5 w-5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                  </svg>
                </Link>
              ))
            ) : (
              <div className="p-8 text-center">
                <p className="text-gray-500 mb-4">No orders yet</p>
                <Link href="/">
                  <Button variant="outline">Start Shopping</Button>
                </Link>
              </div>
            )}
          </div>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <div className="p-6 border-b border-gray-200 flex items-center justify-between">
            <h2 className="text-lg font-bold text-gray-900">Recommended for You</h2>
          </div>
          <div className="p-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {loading ? (
                Array.from({ length: 4 }).map((_, i) => (
                  <div key={i} className="animate-pulse">
                    <div className="aspect-square bg-gray-200 rounded-lg mb-3" />
                    <div className="h-4 w-3/4 bg-gray-200 rounded mb-2" />
                    <div className="h-4 w-1/2 bg-gray-200 rounded" />
                  </div>
                ))
              ) : (
                <ProductCard
                  id="1"
                  name="Sample Product"
                  slug="sample-product"
                  brand="Brand"
                  price={999}
                  compareAtPrice={1299}
                  discountPercent={23}
                  rating={4.5}
                  reviewCount={120}
                  image="https://images.unsplash.com/photo-1560472354-b33ff0c44a43?w=400"
                  variantId="1"
                />
              )}
            </div>
          </div>
        </div>
      </div>
    </AccountLayout>
  );
}