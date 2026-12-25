'use client';

import { Fragment, useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter, usePathname } from 'next/navigation';
import { Dialog, Menu, Transition } from '@headlessui/react';
import {
  MagnifyingGlassIcon,
  UserCircleIcon,
  ShoppingCartIcon,
  HeartIcon,
  TruckIcon,
  Bars3Icon,
  XMarkIcon,
} from '@heroicons/react/24/outline';
import { clsx } from 'clsx';
import { useAuthStore } from '@/store/authStore';
import { useCartStore } from '@/store/cartStore';
import { useWishlistStore } from '@/store/wishlistStore';
import { formatPrice } from '@/lib/api';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { Dropdown } from '@/components/ui/Dropdown';

const categories = [
  { name: 'Mobiles & Tablets', slug: 'mobiles-tablets', icon: '📱' },
  { name: 'Electronics', slug: 'electronics', icon: '💻' },
  { name: 'Laptops & Computers', slug: 'laptops-computers', icon: '🖥️' },
  { name: 'Fashion', slug: 'fashion', icon: '👗' },
  { name: "Men's Clothing", slug: 'mens-clothing', icon: '👔' },
  { name: "Women's Clothing", slug: 'womens-clothing', icon: '👚' },
  { name: 'Shoes & Footwear', slug: 'shoes-footwear', icon: '👟' },
  { name: 'Beauty & Personal Care', slug: 'beauty-personal-care', icon: '💄' },
  { name: 'Home & Kitchen', slug: 'home-kitchen', icon: '🏠' },
  { name: 'Grocery', slug: 'grocery', icon: '🛒' },
  { name: 'Furniture', slug: 'furniture', icon: '🛋️' },
  { name: 'Books', slug: 'books', icon: '📚' },
  { name: 'Toys & Games', slug: 'toys-games', icon: '🧸' },
  { name: 'Sports & Fitness', slug: 'sports-fitness', icon: '⚽' },
  { name: 'Accessories', slug: 'accessories', icon: '⌚' },
  { name: 'Offers & Deals', slug: 'offers-deals', icon: '🔥' },
];

export function Header() {
  const router = useRouter();
  const pathname = usePathname();
  const { user, isAuthenticated, logout, checkAuth } = useAuthStore();
  const { items: cartItems, getItemCount } = useCartStore();
  const { items: wishlistItems, getItemCount: getWishlistCount } = useWishlistStore();
  const [isScrolled, setIsScrolled] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [showMobileMenu, setShowMobileMenu] = useState(false);
  const [showSearchResults, setShowSearchResults] = useState(false);
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [isSearching, setIsSearching] = useState(false);

  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 10);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    checkAuth();
  }, [checkAuth]);

  const handleSearch = async (query: string) => {
    setSearchQuery(query);
    if (query.length < 2) {
      setShowSearchResults(false);
      return;
    }

    setIsSearching(true);
    try {
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/products/search/suggestions?q=${encodeURIComponent(query)}`);
      const data = await response.json();
      if (data.success) {
        setSearchResults(data.data.suggestions);
        setShowSearchResults(true);
      }
    } catch (error) {
      console.error('Search error:', error);
    } finally {
      setIsSearching(false);
    }
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      router.push(`/search?q=${encodeURIComponent(searchQuery.trim())}`);
      setShowSearchResults(false);
    }
  };

  const cartCount = getItemCount();
  const wishlistCount = getWishlistCount();

  return (
    <header className={clsx('fixed top-0 left-0 right-0 z-40 transition-all duration-300', isScrolled ? 'bg-white/95 backdrop-blur-sm shadow-sm' : 'bg-white')}>
      <div className="border-b border-gray-100 bg-primary-600 px-4 py-2 hidden sm:block">
        <div className="container mx-auto flex items-center justify-between text-white text-sm">
          <div className="flex items-center gap-4">
            <span className="flex items-center gap-1">
              <TruckIcon className="h-4 w-4" />
              <span>Free delivery on orders above ₹500</span>
            </span>
            <span className="flex items-center gap-1">
              <span>🔄</span>
              <span>Easy 30-day returns</span>
            </span>
          </div>
          <div className="flex items-center gap-4">
            <span>📞 +91 1800-XXX-XXXX</span>
            <span>✉️ support@aapnidukan.com</span>
          </div>
        </div>
      </div>

      <nav className="relative px-4 py-3" aria-label="Main navigation">
        <div className="container mx-auto flex items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-2 shrink-0" aria-label="AapniDukan Home">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary-600 to-primary-800 flex items-center justify-center">
              <span className="text-white font-bold text-lg">AD</span>
            </div>
            <div className="hidden sm:block">
              <h1 className="font-bold text-xl text-gray-900">AapniDukan</h1>
              <p className="text-xs text-gray-500">Har Zaroorat, Ek Dukan</p>
            </div>
          </Link>

          <div className="flex-1 max-w-2xl hidden md:block">
            <form onSubmit={handleSearchSubmit} className="relative">
              <MagnifyingGlassIcon className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" aria-hidden="true" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => handleSearch(e.target.value)}
                placeholder="Search for products, brands and more"
                className="w-full pl-12 pr-4 py-2.5 rounded-lg bg-gray-100 border border-transparent text-gray-900 placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:bg-white transition-all"
                aria-label="Search products"
                autoComplete="off"
              />
            </form>
            {showSearchResults && searchResults.length > 0 && (
              <div className="absolute top-full left-0 right-0 mt-2 bg-white rounded-lg shadow-lg border border-gray-200 py-2 max-h-60 overflow-y-auto z-50">
                {searchResults.map((suggestion, index) => (
                  <button
                    key={index}
                    onClick={() => {
                      router.push(`/search?q=${encodeURIComponent(suggestion.value)}`);
                      setShowSearchResults(false);
                    }}
                    className="w-full px-4 py-2 text-left text-sm text-gray-700 hover:bg-gray-50 flex items-center gap-2"
                  >
                    {suggestion.type === 'product' && <span className="text-primary-600">📦</span>}
                    {suggestion.type === 'brand' && <span className="text-primary-600">🏷️</span>}
                    {suggestion.type === 'category' && <span className="text-primary-600">📂</span>}
                    <span>{suggestion.value}</span>
                    <span className="ml-auto text-xs text-gray-500 capitalize">{suggestion.type}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <Link href="/seller/register" className="hidden lg:inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-gray-700 hover:text-primary-600 transition-colors">
              <span>🏪</span> Become a Seller
            </Link>

            <Link href="/wishlist" className="relative p-2 text-gray-600 hover:text-primary-600 transition-colors rounded-lg hover:bg-gray-100" aria-label={`Wishlist, ${wishlistCount} items`}>
              <HeartIcon className="h-6 w-6" />
              {wishlistCount > 0 && (
                <span className="absolute -top-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-primary-600 text-xs font-bold text-white">
                  {wishlistCount > 99 ? '99+' : wishlistCount}
                </span>
              )}
            </Link>

            <Link href="/cart" className="relative p-2 text-gray-600 hover:text-primary-600 transition-colors rounded-lg hover:bg-gray-100" aria-label={`Shopping cart, ${cartCount} items`}>
              <ShoppingCartIcon className="h-6 w-6" />
              {cartCount > 0 && (
                <span className="absolute -top-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-primary-600 text-xs font-bold text-white">
                  {cartCount > 99 ? '99+' : cartCount}
                </span>
              )}
            </Link>

            {isAuthenticated ? (
              <Menu as="div" className="relative">
                <Menu.Button className="flex items-center gap-2 p-2 text-gray-600 hover:text-primary-600 transition-colors rounded-lg hover:bg-gray-100">
                  <UserCircleIcon className="h-6 w-6" />
                  <span className="hidden sm:inline-block text-sm font-medium">{user?.name || 'Account'}</span>
                </Menu.Button>
                <Transition
                  as={Fragment}
                  enter="transition ease-out duration-100"
                  enterFrom="transform opacity-0 scale-95"
                  enterTo="transform opacity-100 scale-100"
                  leave="transition ease-in duration-75"
                  leaveFrom="transform opacity-100 scale-100"
                  leaveTo="transform opacity-0 scale-95"
                >
                  <Menu.Items className="absolute right-0 mt-2 w-48 origin-top-right rounded-lg bg-white shadow-lg ring-1 ring-black/5 focus:outline-none">
                    <div className="px-4 py-3 border-b border-gray-100">
                      <p className="text-sm font-medium text-gray-900">{user?.name}</p>
                      <p className="text-xs text-gray-500 truncate">{user?.email}</p>
                    </div>
                    <Menu.Item>
                      {({ active }) => (
                        <Link
                          href="/account"
                          className={clsx('block px-4 py-2 text-sm', active ? 'bg-gray-50' : '', 'text-gray-700 hover:bg-gray-50')}
                        >
                          My Account
                        </Link>
                      )}
                    </Menu.Item>
                    <Menu.Item>
                      {({ active }) => (
                        <Link
                          href="/account/orders"
                          className={clsx('block px-4 py-2 text-sm', active ? 'bg-gray-50' : '', 'text-gray-700 hover:bg-gray-50')}
                        >
                          My Orders
                        </Link>
                      )}
                    </Menu.Item>
                    <Menu.Item>
                      {({ active }) => (
                        <Link
                          href="/account/wishlist"
                          className={clsx('block px-4 py-2 text-sm', active ? 'bg-gray-50' : '', 'text-gray-700 hover:bg-gray-50')}
                        >
                          Wishlist
                        </Link>
                      )}
                    </Menu.Item>
                    {user?.role === 'seller' && (
                      <Menu.Item>
                        {({ active }) => (
                          <Link
                            href="/seller"
                            className={clsx('block px-4 py-2 text-sm', active ? 'bg-gray-50' : '', 'text-gray-700 hover:bg-gray-50')}
                          >
                            Seller Dashboard
                          </Link>
                        )}
                      </Menu.Item>
                    )}
                    {user?.role === 'admin' && (
                      <Menu.Item>
                        {({ active }) => (
                          <Link
                            href="/admin"
                            className={clsx('block px-4 py-2 text-sm', active ? 'bg-gray-50' : '', 'text-gray-700 hover:bg-gray-50')}
                          >
                            Admin Dashboard
                          </Link>
                        )}
                      </Menu.Item>
                    )}
                    <Menu.Item>
                      <hr className="my-1 border-gray-100" />
                      {({ active }) => (
                        <button
                          onClick={logout}
                          className={clsx('w-full text-left px-4 py-2 text-sm', active ? 'bg-gray-50' : '', 'text-red-600 hover:bg-red-50')}
                        >
                          Logout
                        </button>
                      )}
                    </Menu.Item>
                  </Menu.Items>
                </Transition>
              </Menu>
            ) : (
              <div className="flex items-center gap-2">
                <Link href="/login" className="px-3 py-2 text-sm font-medium text-gray-700 hover:text-primary-600 transition-colors">
                  Login
                </Link>
                <Link href="/register">
                  <Button size="sm">Sign Up</Button>
                </Link>
              </div>
            )}

            <button
              className="md:hidden p-2 text-gray-600 hover:text-primary-600 transition-colors rounded-lg hover:bg-gray-100"
              onClick={() => setShowMobileMenu(!showMobileMenu)}
              aria-label="Toggle menu"
              aria-expanded={showMobileMenu}
            >
              {showMobileMenu ? <XMarkIcon className="h-6 w-6" /> : <Bars3Icon className="h-6 w-6" />}
            </button>
          </div>
        </div>
      </nav>

      <Transition show={showMobileMenu} as={Fragment}>
        <Dialog className="md:hidden" onClose={() => setShowMobileMenu(false)}>
          <div className="fixed inset-0 z-50 bg-white px-4 py-6 sm:max-w-sm sm:ring-1 sm:ring-gray-900/10">
            <div className="flex items-center justify-between">
              <Link href="/" className="flex items-center gap-2" onClick={() => setShowMobileMenu(false)}>
                <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-primary-600 to-primary-800 flex items-center justify-center">
                  <span className="text-white font-bold">AD</span>
                </div>
              </Link>
              <button onClick={() => setShowMobileMenu(false)} className="text-gray-400 hover:text-gray-600">
                <XMarkIcon className="h-6 w-6" />
              </button>
            </div>

            <div className="mt-6 space-y-4">
              <form onSubmit={handleSearchSubmit} className="relative">
                <MagnifyingGlassIcon className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => handleSearch(e.target.value)}
                  placeholder="Search products, brands..."
                  className="w-full pl-12 pr-4 py-3 rounded-lg bg-gray-100 border border-transparent text-gray-900 placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:bg-white"
                />
              </form>

              <div className="space-y-2">
                {categories.map((cat) => (
                  <Link
                    key={cat.slug}
                    href={`/category/${cat.slug}`}
                    className="block px-4 py-3 rounded-lg text-gray-700 hover:bg-gray-100 hover:text-primary-600 transition-colors flex items-center gap-3"
                    onClick={() => setShowMobileMenu(false)}
                  >
                    <span className="text-2xl">{cat.icon}</span>
                    <span className="font-medium">{cat.name}</span>
                  </Link>
                ))}
              </div>

              <div className="pt-4 border-t border-gray-200 space-y-2">
                <Link href="/cart" className="block px-4 py-3 rounded-lg text-gray-700 hover:bg-gray-100 flex items-center gap-3" onClick={() => setShowMobileMenu(false)}>
                  <ShoppingCartIcon className="h-6 w-6" />
                  <span>Cart {cartCount > 0 && `(${cartCount})`}</span>
                </Link>
                <Link href="/wishlist" className="block px-4 py-3 rounded-lg text-gray-700 hover:bg-gray-100 flex items-center gap-3" onClick={() => setShowMobileMenu(false)}>
                  <HeartIcon className="h-6 w-6" />
                  <span>Wishlist {wishlistCount > 0 && `(${wishlistCount})`}</span>
                </Link>
                {isAuthenticated ? (
                  <>
                    <Link href="/account" className="block px-4 py-3 rounded-lg text-gray-700 hover:bg-gray-100 flex items-center gap-3" onClick={() => setShowMobileMenu(false)}>
                      <UserCircleIcon className="h-6 w-6" />
                      <span>My Account</span>
                    </Link>
                    <button onClick={logout} className="w-full text-left px-4 py-3 rounded-lg text-red-600 hover:bg-red-50 flex items-center gap-3">
                      <UserCircleIcon className="h-6 w-6" />
                      <span>Logout</span>
                    </button>
                  </>
                ) : (
                  <div className="flex gap-3">
                    <Link href="/login" className="flex-1 px-4 py-3 rounded-lg text-center text-gray-700 hover:bg-gray-100 border border-gray-300" onClick={() => setShowMobileMenu(false)}>
                      Login
                    </Link>
                    <Link href="/register" className="flex-1 px-4 py-3 rounded-lg text-center bg-primary-600 text-white hover:bg-primary-700" onClick={() => setShowMobileMenu(false)}>
                      Sign Up
                    </Link>
                  </div>
                )}
              </div>
            </div>
          </div>
        </Dialog>
      </Transition>
    </header>
  );
}