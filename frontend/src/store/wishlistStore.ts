import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { api } from '@/lib/api';

interface WishlistItem {
  wishlistItemId: string;
  product: {
    id: string;
    name: string;
    slug: string;
    shortDescription: string;
    sku: string;
    isFeatured: boolean;
    isDealOfDay: boolean;
    category: string;
    brand: string;
  };
  variant: {
    id: string;
    name: string;
    price: number;
    compareAtPrice: number | null;
    stock: number;
    images: string[];
    attributes: Record<string, string>;
    discountPercent: number;
  } | null;
}

interface WishlistState {
  items: WishlistItem[];
  isLoading: boolean;
  fetchWishlist: () => Promise<void>;
  addToWishlist: (productId: string, variantId?: string) => Promise<void>;
  removeFromWishlist: (wishlistItemId: string) => Promise<void>;
  moveToCart: (wishlistItemId: string) => Promise<void>;
  clearWishlist: () => Promise<void>;
  isInWishlist: (productId: string, variantId?: string) => boolean;
  getItemCount: () => number;
}

export const useWishlistStore = create<WishlistState>()(
  persist(
    (set, get) => ({
      items: [],
      isLoading: false,

      fetchWishlist: async () => {
        set({ isLoading: true });
        try {
          const response = await api.get('/wishlist');
          set({ items: response.data.data.items, isLoading: false });
        } catch (error) {
          set({ isLoading: false });
        }
      },

      addToWishlist: async (productId, variantId) => {
        try {
          await api.post('/wishlist', { productId, variantId });
          await get().fetchWishlist();
        } catch (error) {
          throw error;
        }
      },

      removeFromWishlist: async (wishlistItemId) => {
        try {
          await api.delete(`/wishlist/${wishlistItemId}`);
          await get().fetchWishlist();
        } catch (error) {
          throw error;
        }
      },

      moveToCart: async (wishlistItemId) => {
        try {
          await api.post(`/wishlist/${wishlistItemId}/move-to-cart`);
          await get().fetchWishlist();
        } catch (error) {
          throw error;
        }
      },

      clearWishlist: async () => {
        try {
          await api.delete('/wishlist');
          set({ items: [] });
        } catch (error) {
          throw error;
        }
      },

      isInWishlist: (productId, variantId) => {
        return get().items.some(
          (item) => item.product.id === productId && (!variantId || item.variant?.id === variantId)
        );
      },

      getItemCount: () => {
        return get().items.length;
      },
    }),
    {
      name: 'aapnidukan-wishlist',
      partialize: (state) => ({ items: state.items }),
    }
  )
);