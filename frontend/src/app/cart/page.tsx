'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { TrashIcon, HeartIcon, MinusIcon, PlusIcon } from '@heroicons/react/24/outline';
import { clsx } from 'clsx';
import { formatPrice } from '@/lib/api';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Badge } from '@/components/ui/Badge';
import { useCartStore } from '@/store/cartStore';
import { useWishlistStore } from '@/store/wishlistStore';
import { useAuthStore } from '@/store/authStore';
import toast from 'react-hot-toast';

export default function CartPage() {
  const { items, fetchCart, updateQuantity, removeFromCart, clearCart, moveToWishlist, getSubtotal, getDiscount, getTotal } = useCartStore();
  const { addToWishlist } = useWishlistStore();
  const { isAuthenticated } = useAuthStore();

  useEffect(() => {
    fetchCart();
  }, [fetchCart]);

  const subtotal = getSubtotal();
  const discount = getDiscount();
  const total = getTotal();
  const shipping = subtotal >= 500 ? 0 : 40;
  const tax = Math.round((subtotal - discount) * 0.18);
  const savings = discount + (subtotal >= 500 ? 40 : 0);

  const handleUpdateQuantity = async (cartItemId: string, newQuantity: number) => {
    if (newQuantity < 1) return;
    try {
      await updateQuantity(cartItemId, newQuantity);
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Failed to update quantity');
    }
  };

  const handleRemove = async (cartItemId: string) => {
    try {
      await removeFromCart(cartItemId);
      toast.success('Removed from cart');
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Failed to remove item');
    }
  };

  const handleMoveToWishlist = async (cartItemId: string) => {
    if (!isAuthenticated) {
      toast.error('Please login to save for later');
      return;
    }
    try {
      await moveToWishlist(cartItemId);
      toast.success('Saved for later');
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Failed to save for later');
    }
  };

  const handleClearCart = async () => {
    if (confirm('Are you sure you want to clear your cart?')) {
      try {
        await clearCart();
        toast.success('Cart cleared');
      } catch (error: any) {
        toast.error(error.response?.data?.error || 'Failed to clear cart');
      }
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="container mx-auto px-4 py-8">
        <h1 className="text-2xl font-bold text-gray-900 mb-6">Shopping Cart</h1>

        {items.length === 0 ? (
          <div className="text-center py-16">
            <div className="text-6xl mb-4">🛒</div>
            <h2 className="text-xl font-medium text-gray-900 mb-2">Your cart is empty</h2>
            <p className="text-gray-500 mb-6">Looks like you haven't added anything yet.</p>
            <Link href="/">
              <Button>Continue Shopping</Button>
            </Link>
          </div>
        ) : (
          <div className="grid lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2 space-y-4">
              {items.map((item) => (
                <div key={item.cartItemId} className="bg-white rounded-xl border border-gray-200 p-4 flex gap-4">
                  <div className="relative w-24 h-24 flex-shrink-0 rounded-lg overflow-hidden bg-gray-100">
                    <Image
                      src={item.variant.images[0] || 'https://images.unsplash.com/photo-1560472354-b33ff0c44a43?w=400'}
                      alt={item.product.name}
                      fill
                      className="object-cover"
                      sizes="96px"
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <Link href={`/product/${item.product.slug}`} className="font-medium text-gray-900 hover:text-primary-600 line-clamp-2">
                          {item.product.name}
                        </Link>
                        <p className="text-sm text-gray-500 mt-1">{item.variant.name}</p>
                        <p className="text-xs text-gray-400 mt-1">{item.product.brand}</p>
                        {Object.keys(item.variant.attributes).length > 0 && (
                          <p className="text-xs text-gray-500 mt-1">
                            {Object.entries(item.variant.attributes).map(([k, v]) => `${k}: ${v}`).join(', ')}
                          </p>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => handleMoveToWishlist(item.cartItemId)}
                          className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                          aria-label="Save for later"
                        >
                          <HeartIcon className="h-5 w-5" />
                        </button>
                        <button
                          onClick={() => handleRemove(item.cartItemId)}
                          className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                          aria-label="Remove item"
                        >
                          <TrashIcon className="h-5 w-5" />
                        </button>
                      </div>
                    </div>
                    <div className="flex items-center justify-between mt-4">
                      <div className="flex items-center border border-gray-300 rounded-lg">
                        <button
                          onClick={() => handleUpdateQuantity(item.cartItemId, item.quantity - 1)}
                          disabled={item.quantity <= 1}
                          className="px-3 py-1.5 text-gray-600 hover:bg-gray-100 rounded-l-lg transition-colors disabled:opacity-50"
                          aria-label="Decrease quantity"
                        >
                          <MinusIcon className="h-5 w-5" />
                        </button>
                        <input
                          type="number"
                          value={item.quantity}
                          onChange={(e) => handleUpdateQuantity(item.cartItemId, parseInt(e.target.value) || 1)}
                          className="w-16 text-center border-x border-gray-300 focus:outline-none"
                          min="1"
                          max={item.variant.stock}
                        />
                        <button
                          onClick={() => handleUpdateQuantity(item.cartItemId, item.quantity + 1)}
                          disabled={item.quantity >= item.variant.stock}
                          className="px-3 py-1.5 text-gray-600 hover:bg-gray-100 rounded-r-lg transition-colors disabled:opacity-50"
                          aria-label="Increase quantity"
                        >
                          <PlusIcon className="h-5 w-5" />
                        </button>
                      </div>
                      <div className="text-right">
                        <p className="text-lg font-bold text-gray-900">{formatPrice(item.variant.price * item.quantity)}</p>
                        {item.discount > 0 && (
                          <p className="text-sm text-green-600">You save {formatPrice(item.discount)}</p>
                        )}
                      </div>
                    </div>
                    {item.variant.stock < 10 && item.variant.stock > 0 && (
                      <p className="text-xs text-yellow-600 mt-2">Only {item.variant.stock} left in stock!</p>
                    )}
                    {item.variant.stock === 0 && (
                      <p className="text-xs text-red-600 mt-2">Out of stock - will be removed at checkout</p>
                    )}
                  </div>
                </div>
              ))}

              {items.length > 0 && (
                <Button variant="outline" onClick={handleClearCart} className="w-full sm:w-auto">
                  Clear Cart
                </Button>
              )}
            </div>

            <div className="lg:col-span-1">
              <div className="sticky top-24 bg-white rounded-xl border border-gray-200 p-6">
                <h2 className="text-lg font-bold text-gray-900 mb-4">Price Details</h2>
                <div className="space-y-3 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray-600">Price ({items.reduce((sum, i) => sum + i.quantity, 0)} items)</span>
                    <span className="font-medium text-gray-900">{formatPrice(subtotal)}</span>
                  </div>
                  {discount > 0 && (
                    <div className="flex justify-between text-green-600">
                      <span>Discount</span>
                      <span className="font-medium">-{formatPrice(discount)}</span>
                    </div>
                  )}
                  <div className="flex justify-between">
                    <span className="text-gray-600">Delivery Charges</span>
                    <span className="font-medium text-gray-900">
                      {shipping === 0 ? (
                        <span className="text-green-600">FREE</span>
                      ) : (
                        formatPrice(shipping)
                      )}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">GST (18%)</span>
                    <span className="font-medium text-gray-900">{formatPrice(tax)}</span>
                  </div>
                  <div className="border-t border-gray-200 pt-3">
                    <div className="flex justify-between text-base">
                      <span className="font-semibold text-gray-900">Total Amount</span>
                      <span className="font-bold text-primary-600 text-lg">{formatPrice(total)}</span>
                    </div>
                  </div>
                </div>

                {savings > 0 && (
                  <div className="mt-4 p-3 bg-green-50 rounded-lg border border-green-200">
                    <p className="text-sm text-green-800">
                      You're saving <span className="font-bold">{formatPrice(savings)}</span> on this order!
                    </p>
                  </div>
                )}

                <div className="mt-4 p-3 bg-blue-50 rounded-lg border border-blue-200">
                  <p className="text-sm text-blue-800">
                    <span className="font-medium">Local demo:</span> No real payment processing. Use only fictional test information.
                  </p>
                </div>

                <Link href="/checkout" className="block mt-6">
                  <Button variant="primary" className="w-full py-3 text-lg" disabled={items.length === 0}>
                    Proceed to Checkout
                  </Button>
                </Link>

                <p className="text-xs text-gray-500 text-center mt-4">
                  By proceeding, you agree to our <Link href="/terms" className="underline hover:text-primary-600">Terms & Conditions</Link>
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}