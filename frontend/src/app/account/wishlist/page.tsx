'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { TrashIcon, ShoppingCartIcon, HeartIcon, ArrowRightIcon } from '@heroicons/react/24/outline';
import { clsx } from 'clsx';
import { formatPrice } from '@/lib/api';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { ProductCard } from '@/components/product/ProductCard';
import { AccountLayout } from '../../layout';
import { useWishlistStore } from '@/store/wishlistStore';
import { useCartStore } from '@/store/cartStore';
import { useAuthStore } from '@/store/authStore';
import toast from 'react-hot-toast';

export default function WishlistPage() {
  const { items, fetchWishlist, removeFromWishlist, moveToCart } = useWishlistStore();
  const { addToCart } = useCartStore();
  const { isAuthenticated } = useAuthStore();
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchWishlist().finally(() => setLoading(false));
  }, [fetchWishlist]);

  const handleRemove = async (wishlistItemId: string) => {
    try {
      await removeFromWishlist(wishlistItemId);
      toast.success('Removed from wishlist');
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Failed to remove item');
    }
  };

  const handleMoveToCart = async (item: any) => {
    if (!isAuthenticated) {
      toast.error('Please login to add to cart');
      return;
    }

    if (!item.variant) {
      toast.error('This product has no available variant');
      return;
    }

    if (item.variant.stock === 0) {
      toast.error('Product is out of stock');
      return;
    }

    try {
      await addToCart(item.variant.id, 1);
      await moveToCart(item.wishlistItemId);
      toast.success('Moved to cart');
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Failed to move to cart');
    }
  };

  const handleAddToCart = async (item: any) => {
    if (!isAuthenticated) {
      toast.error('Please login to add to cart');
      return;
    }

    if (!item.variant || item.variant.stock === 0) {
      toast.error('Product is out of stock');
      return;
    }

    try {
      await addToCart(item.variant.id, 1);
      toast.success('Added to cart');
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Failed to add to cart');
    }
  };

  if (loading) {
    return (
      <AccountLayout>
        <div className="space-y-6 animate-pulse">
          <div className="h-8 w-1/4 bg-gray-200 rounded" />
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i}>
                <div className="aspect-square bg-gray-200 rounded-lg mb-3" />
                <div className="h-4 w-3/4 bg-gray-200 rounded mb-2" />
                <div className="h-4 w-1/2 bg-gray-200 rounded" />
              </div>
            ))}
          </div>
        </div>
      </AccountLayout>
    );
  }

  return (
    <AccountLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">My Wishlist</h1>
            <p className="text-gray-500 mt-1">{items.length} item{items.length !== 1 ? 's' : ''} saved for later</p>
          </div>
          {items.length > 0 && (
            <Button variant="outline" onClick={() => {
              if (confirm('Remove all items from wishlist?')) {
                // Clear wishlist functionality
              }
            }}>
              <TrashIcon className="h-4 w-4" />
              Clear All
            </Button>
          )}
        </div>

        {items.length === 0 ? (
          <div className="text-center py-16 bg-white rounded-xl border border-gray-200">
            <HeartIcon className="h-16 w-16 mx-auto text-gray-300 mb-4" />
            <h2 className="text-xl font-medium text-gray-900 mb-2">Your wishlist is empty</h2>
            <p className="text-gray-500 mb-6">Save items you love for later.</p>
            <Link href="/">
              <Button>Start Shopping</Button>
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {items.map((item) => (
              <div key={item.wishlistItemId} className="bg-white rounded-xl border border-gray-200 overflow-hidden group">
                <div className="relative aspect-square overflow-hidden bg-gray-100">
                  <Link href={`/product/${item.product.slug}`}>
                    <Image
                      src={item.variant?.images[0] || 'https://images.unsplash.com/photo-1560472354-b33ff0c44a43?w=400'}
                      alt={item.product.name}
                      fill
                      className="object-cover group-hover:scale-105 transition-transform duration-300"
                      sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                    />
                  </Link>
                  {item.variant?.stock > 0 && item.variant?.stock < 10 && (
                    <Badge variant="warning" className="absolute top-2 left-2 text-xs">
                      Only {item.variant.stock} left
                    </Badge>
                  )}
                  {item.variant?.stock === 0 && (
                    <div className="absolute inset-0 bg-black/50 flex items-center justify-center text-white font-medium">
                      Out of Stock
                    </div>
                  )}
                  <button
                    onClick={(e) => { e.preventDefault(); handleRemove(item.wishlistItemId); }}
                    className="absolute top-2 right-2 p-2 rounded-full bg-white/90 text-gray-400 hover:text-red-500 hover:bg-red-500 hover:text-white transition-colors"
                    aria-label="Remove from wishlist"
                  >
                    <HeartIcon className="h-5 w-5 fill-current text-red-500" />
                  </button>
                </div>
                <div className="p-4">
                  <Link href={`/product/${item.product.slug}`} className="font-medium text-gray-900 hover:text-primary-600 line-clamp-2 block mb-2">
                    {item.product.name}
                  </Link>
                  <p className="text-sm text-gray-500 mb-2">{item.product.brand}</p>
                  {item.variant && (
                    <div className="flex items-baseline gap-2 mb-3">
                      <span className="text-lg font-bold text-gray-900">{formatPrice(item.variant.price)}</span>
                      {item.variant.compareAtPrice && (
                        <span className="text-sm text-gray-400 line-through">{formatPrice(item.variant.compareAtPrice)}</span>
                      )}
                      {item.variant.discountPercent > 0 && (
                        <Badge variant="danger" className="text-xs">{item.variant.discountPercent}% OFF</Badge>
                      )}
                    </div>
                  )}
                  <div className="flex gap-2">
                    <Button
                      variant={item.variant?.stock === 0 ? 'secondary' : 'primary'}
                      className="flex-1"
                      onClick={() => handleAddToCart(item)}
                      disabled={item.variant?.stock === 0}
                    >
                      <ShoppingCartIcon className="h-4 w-4" />
                      Add to Cart
                    </Button>
                    {item.variant && (
                      <Button variant="outline" onClick={() => handleMoveToCart(item)} disabled={item.variant.stock === 0} className="whitespace-nowrap">
                        Move to Cart
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </AccountLayout>
    </div>
  );
}