import { create } from 'zustand';
import { persist } from 'zustand/middleware';
export interface CartItem {
  cartItemId:string; quantity:number; subtotal:number; discount:number;
  variant:{id:string;sku:string;name:string;price:number;compareAtPrice:number|null;stock:number;images:string[];attributes:Record<string,string>};
  product:{id:string;name:string;slug:string;shortDescription:string;category:string;brand:string};
}
import { api } from '@/lib/api';

interface CartState {
  items: CartItem[];
  isLoading: boolean;
  fetchCart: () => Promise<void>;
  addToCart: (variantId: string, quantity?: number) => Promise<void>;
  updateQuantity: (cartItemId: string, quantity: number) => Promise<void>;
  removeFromCart: (cartItemId: string) => Promise<void>;
  clearCart: () => Promise<void>;
  moveToWishlist: (cartItemId: string) => Promise<void>;
  getItemCount: () => number;
  getSubtotal: () => number;
  getDiscount: () => number;
  getTotal: () => number;
}

export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      items: [],
      isLoading: false,

      fetchCart: async () => {
        set({ isLoading: true });
        try {
          const response = await api.get('/cart');
          set({ items: response.data.data.items, isLoading: false });
        } catch (error) {
          set({ isLoading: false });
        }
      },

      addToCart: async (variantId, quantity = 1) => {
        try {
          await api.post('/cart', { variantId, quantity });
          await get().fetchCart();
        } catch (error) {
          throw error;
        }
      },

      updateQuantity: async (cartItemId, quantity) => {
        try {
          await api.put(`/cart/${cartItemId}`, { quantity });
          await get().fetchCart();
        } catch (error) {
          throw error;
        }
      },

      removeFromCart: async (cartItemId) => {
        try {
          await api.delete(`/cart/${cartItemId}`);
          await get().fetchCart();
        } catch (error) {
          throw error;
        }
      },

      clearCart: async () => {
        try {
          await api.delete('/cart');
          set({ items: [] });
        } catch (error) {
          throw error;
        }
      },

      moveToWishlist: async (cartItemId) => {
        try {
          await api.post(`/cart/${cartItemId}/move-to-wishlist`);
          await get().fetchCart();
        } catch (error) {
          throw error;
        }
      },

      getItemCount: () => {
        return get().items.reduce((sum, item) => sum + item.quantity, 0);
      },

      getSubtotal: () => {
        return get().items.reduce((sum, item) => sum + item.subtotal, 0);
      },

      getDiscount: () => {
        return get().items.reduce((sum, item) => sum + item.discount, 0);
      },

      getTotal: () => {
        const subtotal = get().getSubtotal();
        const discount = get().getDiscount();
        const shipping = subtotal >= 500 ? 0 : 40;
        const tax = Math.round((subtotal - discount) * 0.18);
        return subtotal - discount + shipping + tax;
      },
    }),
    {
      name: 'aapnidukan-cart',
      partialize: (state) => ({ items: state.items }),
    }
  )
);