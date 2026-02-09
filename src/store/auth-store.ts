import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { immer } from 'zustand/middleware/immer';
import { usePreferencesStore } from './preferences-store';

export interface AuthUser {
  id: string;
  email: string;
  name: string;
}

interface AuthState {
  user: AuthUser | null;
  isLoading: boolean;
  isAuthenticated: boolean;
}

interface AuthActions {
  setUser: (user: AuthUser | null) => void;
  setLoading: (loading: boolean) => void;
  logout: () => void;
  fetchUser: () => Promise<void>;
}

export const useAuthStore = create<AuthState & AuthActions>()(
  persist(
    immer((set) => ({
      user: null,
      isLoading: true,
      isAuthenticated: false,

      setUser: (user) =>
        set((state) => {
          state.user = user;
          state.isAuthenticated = !!user;
          state.isLoading = false;
        }),

      setLoading: (loading) =>
        set((state) => {
          state.isLoading = loading;
        }),

      logout: () => {
        set((state) => {
          state.user = null;
          state.isAuthenticated = false;
        });
        usePreferencesStore.getState().reset();
      },

      fetchUser: async () => {
        set((state) => {
          state.isLoading = true;
        });
        try {
          const response = await fetch('/api/auth/me');
          if (response.ok) {
            const data = await response.json();
            set((state) => {
              state.user = data.user;
              state.isAuthenticated = true;
              state.isLoading = false;
            });
            usePreferencesStore.getState().fetchPreferences();
          } else {
            set((state) => {
              state.user = null;
              state.isAuthenticated = false;
              state.isLoading = false;
            });
          }
        } catch {
          set((state) => {
            state.user = null;
            state.isAuthenticated = false;
            state.isLoading = false;
          });
        }
      }
    })),
    { name: 'auth-store', skipHydration: true }
  )
);
