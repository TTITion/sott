import { create } from 'zustand';

import { ApiError, apiRequest, getErrorCode } from './api';

export interface AuthUser {
  id: number;
  username: string;
}

type AuthStatus = 'idle' | 'loading' | 'ready';

interface AuthStore {
  clearError: () => void;
  error: string | null;
  login: (username: string, password: string) => Promise<AuthUser>;
  logout: () => Promise<void>;
  refresh: () => Promise<void>;
  register: (username: string, password: string) => Promise<AuthUser>;
  status: AuthStatus;
  user: AuthUser | null;
}

export const useAuthStore = create<AuthStore>((set, get) => ({
  clearError() {
    set({ error: null });
  },

  error: null,

  async login(username, password) {
    set({ error: null, status: 'loading' });
    try {
      const { user } = await apiRequest<{ user: AuthUser }>('/api/auth/login', {
        body: { password, username },
        method: 'POST',
      });
      set({ error: null, status: 'ready', user });
      return user;
    } catch (error) {
      set({ error: getErrorCode(error), status: 'ready', user: null });
      throw error;
    }
  },

  async logout() {
    try {
      await apiRequest<void>('/api/auth/logout', { method: 'POST' });
    } catch {
      // Clearing local auth state is still the right move when offline.
    }
    set({ error: null, status: 'ready', user: null });
  },

  async refresh() {
    if (get().status === 'loading') return;
    set({ error: null, status: 'loading' });

    try {
      const { user } = await apiRequest<{ user: AuthUser }>('/api/auth/me');
      set({ status: 'ready', user });
    } catch (error) {
      if (error instanceof ApiError && error.code === 'UNAUTHENTICATED') {
        set({ status: 'ready', user: null });
      } else {
        set({ error: getErrorCode(error), status: 'ready', user: null });
      }
    }
  },

  async register(username, password) {
    set({ error: null, status: 'loading' });
    try {
      const { user } = await apiRequest<{ user: AuthUser }>(
        '/api/auth/register',
        { body: { password, username }, method: 'POST' },
      );
      set({ error: null, status: 'ready', user });
      return user;
    } catch (error) {
      set({ error: getErrorCode(error), status: 'ready', user: null });
      throw error;
    }
  },

  status: 'idle',
  user: null,
}));
