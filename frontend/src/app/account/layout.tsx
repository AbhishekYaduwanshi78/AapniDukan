'use client';

import { ReactNode, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  HomeIcon,
  UserCircleIcon,
  ShoppingBagIcon,
  HeartIcon,
  MapPinIcon,
  BellIcon,
  ClockIcon,
  ArrowRightOnRectangleIcon,
  Cog6ToothIcon,
} from '@heroicons/react/24/outline';
import { clsx } from 'clsx';
import { useAuthStore } from '@/store/authStore';
import { useWishlistStore } from '@/store/wishlistStore';
import { formatPrice } from '@/lib/api';

const navigation = [
  { name: 'My Profile', href: '/account', icon: UserCircleIcon, badge: null },
  { name: 'My Orders', href: '/account/orders', icon: ShoppingBagIcon, badge: null },
  { name: 'Wishlist', href: '/account/wishlist', icon: HeartIcon, badge: null },
  { name: 'Saved Addresses', href: '/account/addresses', icon: MapPinIcon, badge: null },
  { name: 'Notifications', href: '/account/notifications', icon: BellIcon, badge: 0 },
  { name: 'Recently Viewed', href: '/account/recently-viewed', icon: ClockIcon, badge: null },
  { name: 'Settings', href: '/account/settings', icon: Cog6ToothIcon, badge: null },
];

export default function AccountLayout({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { user, logout, isAuthenticated } = useAuthStore();
  const { getItemCount: getWishlistCount } = useWishlistStore();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4 py-12">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-4 border-primary-600 border-t-transparent mx-auto mb-4" />
          <p className="text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="lg:hidden fixed inset-0 z-40 bg-white px-4 py-6 transform transition-transform" style={{ transform: mobileMenuOpen ? 'translateX(0)' : 'translateX(-100%)' }}>
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-lg font-semibold text-gray-900">My Account</h2>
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
                {item.badge !== null && (
                  <span className="ml-auto px-2 py-0.5 text-xs font-medium bg-primary-100 text-primary-800 rounded-full">
                    {item.badge}
                  </span>
                )}
              </span>
            </Link>
          ))}
          <button
            onClick={logout}
            className="w-full text-left px-4 py-3 text-red-600 hover:bg-red-50 rounded-lg flex items-center gap-3"
          >
            <ArrowRightOnRectangleIcon className="h-5 w-5" />
            Logout
          </button>
        </nav>
      </div>

      <div className="container mx-auto px-4 py-8">
        <div className="flex flex-col lg:flex-row gap-8">
          <aside className="lg:w-64 flex-shrink-0 hidden lg:block">
            <div className="sticky top-24 bg-white rounded-xl border border-gray-200 p-4">
              <div className="flex items-center gap-4 mb-6 pb-6 border-b border-gray-200">
                <div className="w-16 h-16 rounded-full bg-primary-100 flex items-center justify-center text-primary-600 font-bold text-2xl">
                  {user?.name?.charAt(0) || 'U'}
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="font-semibold text-gray-900 truncate">{user?.name}</h3>
                  <p className="text-sm text-gray-500 truncate">{user?.email}</p>
                  <span className={clsx('inline-block mt-1 px-2 py-0.5 text-xs font-medium rounded-full',
                    user?.role === 'seller' ? 'bg-blue-100 text-blue-800' :
                    user?.role === 'admin' ? 'bg-purple-100 text-purple-800' :
                    'bg-gray-100 text-gray-800')}>
                    {(user?.role ?? 'customer').charAt(0).toUpperCase() + (user?.role ?? 'customer').slice(1)} Account
                  </span>
                </div>
              </div>
              <nav className="space-y-1">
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
                      {item.badge !== null && item.badge > 0 && (
                        <span className="ml-auto px-2 py-0.5 text-xs font-medium bg-primary-100 text-primary-800 rounded-full">
                          {item.badge}
                        </span>
                      )}
                    </span>
                  </Link>
                ))}
              </nav>
              <div className="mt-6 pt-6 border-t border-gray-200">
                <button
                  onClick={logout}
                  className="w-full text-left px-4 py-3 text-red-600 hover:bg-red-50 rounded-lg flex items-center gap-3"
                >
                  <ArrowRightOnRectangleIcon className="h-5 w-5" />
                  Logout
                </button>
              </div>
            </div>
          </aside>

          <main className="flex-1 lg:hidden">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="mb-4 p-3 bg-white rounded-lg border border-gray-200 flex items-center justify-between"
            >
              <span className="font-medium text-gray-900">My Account Menu</span>
              <svg className="h-5 w-5 text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>
          </main>

          <main className="flex-1">
            {children}
          </main>
        </div>
      </div>
    </div>
  );
}