import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { User } from '@aapnidukan/shared';
import { api } from '@/lib/api';

interface AuthState {
  user: User | null;
  accessToken: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  setAuth: (user: User, accessToken: string) => void;
  setUser: (user: User) => void;
  logout: () => void;
  checkAuth: () => Promise<void>;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      accessToken: null,
      isAuthenticated: false,
      isLoading: true,

      setAuth: (user, accessToken) => {
        api.setAccessToken(accessToken);
        set({ user, accessToken, isAuthenticated: true, isLoading: false });
      },

      setUser: (user) => {
        set({ user, isAuthenticated: !!user });
      },

      logout: () => {
        api.clearTokens();
        set({ user: null, accessToken: null, isAuthenticated: false });
      },

      checkAuth: async () => {
        const accessToken = get().accessToken;
        if (!accessToken) {
          set({ isLoading: false });
          return;
        }

        try {
          const response = await api.get('/auth/profile');
          set({ user: response.data.data.user, isAuthenticated: true, isLoading: false });
        } catch (error) {
          get().logout();
        }
      },
    }),
    {
      name: 'aapnidukan-auth',
      partialize: (state) => ({
        user: state.user,
        accessToken: state.accessToken,
        isAuthenticated: state.isAuthenticated,
      }),
    }
  )
);