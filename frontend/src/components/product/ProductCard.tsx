'use client';

import Link from 'next/link';
import Image from 'next/image';
import { HeartIcon, ShoppingCartIcon, BoltIcon } from '@heroicons/react/24/outline';
import { clsx } from 'clsx';
import { formatPrice } from '@/lib/api';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { useCartStore } from '@/store/cartStore';
import { useWishlistStore } from '@/store/wishlistStore';
import { useAuthStore } from '@/store/authStore';
import toast from 'react-hot-toast';

interface ProductCardProps {
  id: string;
  name: string;
  slug: string;
  brand: string;
  price: number;
  compareAtPrice?: number | null;
  discountPercent?: number;
  rating: number;
  reviewCount: number;
  image: string;
  isFeatured?: boolean;
  isDealOfDay?: boolean;
  variantId?: string;
  stock?: number;
  shortDescription?: string;
}

export function ProductCard({
  id,
  name,
  slug,
  brand,
  price,
  compareAtPrice,
  discountPercent,
  rating,
  reviewCount,
  image,
  isFeatured,
  isDealOfDay,
  variantId,
  stock = 0,
  shortDescription,
}: ProductCardProps) {
  const { addToCart, items: cartItems } = useCartStore();
  const { addToWishlist, isInWishlist, items: wishlistItems } = useWishlistStore();
  const { isAuthenticated } = useAuthStore();

  const inCart = cartItems.some(item => item.variant.id === variantId);
  const inWishlist = isInWishlist(id, variantId);

  const handleAddToCart = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!variantId) return;

    if (!isAuthenticated) {
      toast.error('Please login to add items to cart');
      return;
    }

    try {
      await addToCart(variantId, 1);
      toast.success('Added to cart!');
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Failed to add to cart');
    }
  };

  const handleBuyNow = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!variantId) return;

    if (!isAuthenticated) {
      toast.error('Please login to buy now');
      return;
    }

    try {
      await addToCart(variantId, 1);
      window.location.href = '/checkout';
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Failed to add to cart');
    }
  };

  const handleToggleWishlist = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    if (!isAuthenticated) {
      toast.error('Please login to add to wishlist');
      return;
    }

    try {
      await addToWishlist(id, variantId);
      toast.success(inWishlist ? 'Removed from wishlist' : 'Added to wishlist');
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Failed to update wishlist');
    }
  };

  const hasDiscount = compareAtPrice && compareAtPrice > price;
  const discount = hasDiscount ? Math.round(((compareAtPrice - price) / compareAtPrice) * 100) : discountPercent || 0;

  return (
    <Link href={`/product/${slug}`} className="card group flex flex-col h-full">
      <div className="relative aspect-square w-full overflow-hidden bg-gray-50">
        <Image
          src={image}
          alt={name}
          fill
          className="object-cover transition-transform duration-300 group-hover:scale-105"
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
        />
        {(isFeatured || isDealOfDay) && (
          <div className="absolute top-2 left-2 flex flex-col gap-1">
            {isDealOfDay && (
              <Badge variant="danger" className="flex items-center gap-1">
                <BoltIcon className="h-3 w-3" />
                Deal of the Day
              </Badge>
            )}
            {isFeatured && !isDealOfDay && (
              <Badge variant="primary">Featured</Badge>
            )}
          </div>
        )}
        {hasDiscount && (
          <Badge variant="danger" className="absolute top-2 right-2">
            {discount}% OFF
          </Badge>
        )}
        <button
          onClick={handleToggleWishlist}
          className={clsx(
            'absolute top-2 right-2 p-2 rounded-full transition-all duration-200',
            inWishlist
              ? 'bg-red-500 text-white'
              : 'bg-white/90 text-gray-600 hover:bg-red-500 hover:text-white'
          )}
          aria-label={inWishlist ? 'Remove from wishlist' : 'Add to wishlist'}
        >
          <HeartIcon className={clsx('h-5 w-5', inWishlist ? 'fill-current' : '')} />
        </button>
        {stock > 0 && stock < 10 && (
          <div className="absolute bottom-2 left-2 right-2 bg-yellow-500/90 text-white text-xs px-2 py-1 rounded text-center">
            Only {stock} left in stock!
          </div>
        )}
      </div>

      <div className="p-4 flex flex-col flex-1">
        <p className="text-xs text-gray-500 mb-1">{brand}</p>
        <h3 className="font-medium text-gray-900 line-clamp-2 mb-2 group-hover:text-primary-600 transition-colors">
          {name}
        </h3>
        {shortDescription && (
          <p className="text-xs text-gray-500 line-clamp-2 mb-2">{shortDescription}</p>
        )}

        <div className="flex items-center gap-2 mb-3">
          <div className="flex items-center gap-1">
            <span className="text-yellow-500">★</span>
            <span className="text-sm font-medium">{Number(rating ?? 0).toFixed(1)}</span>
            <span className="text-xs text-gray-500">({reviewCount})</span>
          </div>
        </div>

        <div className="flex items-baseline gap-2 mb-4">
          <span className="text-xl font-bold text-gray-900">{formatPrice(price)}</span>
          {hasDiscount && (
            <span className="text-sm text-gray-400 line-through">{formatPrice(compareAtPrice!)}</span>
          )}
          {hasDiscount && (
            <Badge variant="danger" className="text-xs">{discount}% OFF</Badge>
          )}
        </div>

        <div className="flex gap-2 mt-auto">
          <Button
            variant={inCart ? 'secondary' : 'primary'}
            className="flex-1"
            onClick={handleAddToCart}
            disabled={stock === 0 || inCart}
          >
            {inCart ? (
              <>
                <ShoppingCartIcon className="h-4 w-4" />
                Added
              </>
            ) : stock === 0 ? (
              'Out of Stock'
            ) : (
              <>
                <ShoppingCartIcon className="h-4 w-4" />
                Add to Cart
              </>
            )}
          </Button>
          <Button variant="outline" onClick={handleBuyNow} disabled={stock === 0} className="whitespace-nowrap">
            Buy Now
          </Button>
        </div>
      </div>
    </Link>
  );
}

export function ProductCardSkeleton() {
  return (
    <div className="card group flex flex-col h-full">
      <div className="aspect-square w-full">
        <div className="w-full h-full bg-gray-200 animate-pulse" />
      </div>
      <div className="p-4 flex flex-col flex-1">
        <div className="h-3 w-3/4 bg-gray-200 rounded animate-pulse mb-2" />
        <div className="h-4 w-full bg-gray-200 rounded animate-pulse mb-2" />
        <div className="h-4 w-1/2 bg-gray-200 rounded animate-pulse mb-3" />
        <div className="flex items-center gap-2 mb-3">
          <div className="h-4 w-20 bg-gray-200 rounded animate-pulse" />
          <div className="h-4 w-16 bg-gray-200 rounded animate-pulse" />
        </div>
        <div className="flex items-baseline gap-2 mb-4">
          <div className="h-6 w-24 bg-gray-200 rounded animate-pulse" />
          <div className="h-4 w-16 bg-gray-200 rounded animate-pulse" />
        </div>
        <div className="flex gap-2 mt-auto">
          <div className="flex-1 h-10 bg-gray-200 rounded animate-pulse" />
          <div className="h-10 w-24 bg-gray-200 rounded animate-pulse" />
        </div>
      </div>
    </div>
  );
}