'use client';

import { ReactNode, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  HomeIcon,
  UsersIcon,
  ShoppingBagIcon,
  CubeIcon,
  TagIcon,
  TicketIcon,
  PhotoIcon,
  ChartBarIcon,
  Cog6ToothIcon,
  ArrowRightOnRectangleIcon,
} from '@heroicons/react/24/outline';
import { clsx } from 'clsx';
import { useAuthStore } from '@/store/authStore';

const navigation = [
  { name: 'Dashboard', href: '/admin', icon: HomeIcon },
  { name: 'Analytics', href: '/admin/analytics', icon: ChartBarIcon },
  { name: 'Users', href: '/admin/users', icon: UsersIcon },
  { name: 'Sellers', href: '/admin/sellers', icon: UsersIcon },
  { name: 'Products', href: '/admin/products', icon: CubeIcon },
  { name: 'Categories', href: '/admin/categories', icon: TagIcon },
  { name: 'Brands', href: '/admin/brands', icon: TagIcon },
  { name: 'Orders', href: '/admin/orders', icon: ShoppingBagIcon },
  { name: 'Coupons', href: '/admin/coupons', icon: TicketIcon },
  { name: 'Banners', href: '/admin/banners', icon: PhotoIcon },
  { name: 'Reviews', href: '/admin/reviews', icon: ChartBarIcon },
  { name: 'Settings', href: '/admin/settings', icon: Cog6ToothIcon },
];

export default function AdminLayout({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { user, logout, isAuthenticated } = useAuthStore();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  if (!isAuthenticated || user?.role !== 'admin') {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4 py-12">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900 mb-4">Access Denied</h1>
          <p className="text-gray-500 mb-6">You don't have permission to access the admin panel.</p>
          <Link href="/">
            <button className="btn-primary">Go Home</button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="lg:hidden fixed inset-0 z-40 bg-white px-4 py-6 transform transition-transform" style={{ transform: mobileMenuOpen ? 'translateX(0)' : 'translateX(-100%)' }}>
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-lg font-semibold text-gray-900">Admin Panel</h2>
          <button onClick={() => setMobileMenuOpen(false)} className="text-gray-400 hover:text-gray-600">
            <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
          </button>
        </div>
        <nav className="space-y-1">
          {navigation.map((item) => (
            <Link
              key={item.name}
              href={item.href}
              className={clsx(
                'block px-4 py-3 rounded-lg text-gray-700 transition-colors',
                pathname === item.href ? 'bg-primary-50 text-primary-600' : 'hover:bg-gray-100'
              )}
              onClick={() => setMobileMenuOpen(false)}
            >
              <span className="flex items-center gap-3">
                <item.icon className="h-5 w-5" />
                {item.name}
              </span>
            </Link>
          ))}
          <Link href="/" className="block px-4 py-3 text-gray-700 hover:bg-gray-100 rounded-lg flex items-center gap-3">
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" /></svg>
            View Storefront
          </Link>
          <button onClick={logout} className="w-full text-left px-4 py-3 text-red-600 hover:bg-red-50 rounded-lg flex items-center gap-3">
            <ArrowRightOnRectangleIcon className="h-5 w-5" />
            Logout
          </button>
        </nav>
      </div>

      <div className="flex">
        <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 bg-white border-r border-gray-200 z-30">
          <div className="flex flex-col h-full">
            <div className="p-6 border-b border-gray-200">
              <Link href="/admin" className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary-600 to-primary-800 flex items-center justify-center">
                  <span className="text-white font-bold">AD</span>
                </div>
                <span className="font-bold text-xl text-gray-900">AapniDukan Admin</span>
              </Link>
            </div>
            <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
              {navigation.map((item) => (
                <Link
                  key={item.name}
                  href={item.href}
                  className={clsx(
                    'block px-4 py-3 rounded-lg text-gray-700 transition-colors',
                    pathname === item.href ? 'bg-primary-50 text-primary-600 font-medium' : 'hover:bg-gray-100'
                  )}
                >
                  <span className="flex items-center gap-3">
                    <item.icon className="h-5 w-5" />
                    {item.name}
                  </span>
                </Link>
              ))}
            </nav>
            <div className="p-4 border-t border-gray-200">
              <Link href="/" className="block px-4 py-3 text-gray-700 hover:bg-gray-100 rounded-lg flex items-center gap-3">
                <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" /></svg>
                View Storefront
              </Link>
              <button onClick={logout} className="w-full mt-2 text-left px-4 py-3 text-red-600 hover:bg-red-50 rounded-lg flex items-center gap-3">
                <ArrowRightOnRectangleIcon className="h-5 w-5" />
                Logout
              </button>
            </div>
          </div>
        </aside>

        <main className="flex-1 lg:ml-64">
          <header className="lg:hidden fixed top-0 left-0 right-0 z-40 bg-white border-b border-gray-200">
            <div className="flex items-center justify-between p-4">
              <button onClick={() => setMobileMenuOpen(true)} className="p-2 text-gray-600 hover:text-gray-900">
                <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" /></svg>
              </button>
              <h1 className="text-lg font-bold text-gray-900">Admin Panel</h1>
              <div className="w-10" />
            </div>
          </header>
          <div className="lg:pt-0 pt-16">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}