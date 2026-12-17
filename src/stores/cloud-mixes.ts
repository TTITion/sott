import { create } from 'zustand';

import { apiRequest, getErrorCode } from './api';

import type { MixSnapshot } from '@/lib/mix';

export interface CloudMix {
  createdAt: string;
  id: string;
  name: string;
  snapshot: MixSnapshot;
  updatedAt: string;
}

type CloudStatus = 'error' | 'idle' | 'loading' | 'ready';

interface CloudMixesStore {
  add: (name: string, snapshot: MixSnapshot) => Promise<CloudMix>;
  clear: () => void;
  error: string | null;
  items: Array<CloudMix>;
  load: (userId: number | null, force?: boolean) => Promise<void>;
  loadedFor: number | null;
  remove: (id: string) => Promise<void>;
  rename: (id: string, name: string) => Promise<CloudMix>;
  replaceLocal: (name: string, id: string, snapshot: MixSnapshot) => void;
  status: CloudStatus;
}

export const useCloudMixesStore = create<CloudMixesStore>((set, get) => ({
  async add(name, snapshot) {
    const { mix } = await apiRequest<{ mix: CloudMix }>('/api/mixes', {
      body: { name, snapshot },
      method: 'POST',
    });
    set(state => ({
      error: null,
      items: [mix, ...state.items],
      status: 'ready',
    }));
    return mix;
  },

  clear() {
    set({
      error: null,
      items: [],
      loadedFor: null,
      status: 'idle',
    });
  },

  error: null,
  items: [],
  loadedFor: null,

  async load(userId, force = false) {
    if (!userId) {
      get().clear();
      return;
    }

    const state = get();
    if (!force && state.loadedFor === userId && state.status !== 'error') {
      return;
    }

    set({ error: null, loadedFor: userId, status: 'loading' });

    try {
      const { mixes } = await apiRequest<{ mixes: Array<CloudMix> }>(
        '/api/mixes',
      );

      // Ignore stale responses after logout / account switch.
      if (get().loadedFor !== userId) return;

      set({ error: null, items: mixes, status: 'ready' });
    } catch (error) {
      if (get().loadedFor !== userId) return;
      set({ error: getErrorCode(error), status: 'error' });
    }
  },

  async remove(id) {
    await apiRequest<void>(`/api/mixes/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
    set(state => ({ items: state.items.filter(mix => mix.id !== id) }));
  },

  async rename(id, name) {
    const { mix } = await apiRequest<{ mix: CloudMix }>(
      `/api/mixes/${encodeURIComponent(id)}`,
      { body: { name }, method: 'PATCH' },
    );
    set(state => ({
      items: state.items.map(item => (item.id === id ? mix : item)),
    }));
    return mix;
  },

  replaceLocal(name, id, snapshot) {
    set(state => ({
      items: [
        {
          createdAt: new Date().toISOString(),
          id,
          name,
          snapshot,
          updatedAt: new Date().toISOString(),
        },
        ...state.items,
      ],
    }));
  },

  status: 'idle',
}));
