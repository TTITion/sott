import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { type MixSnapshot, parseSnapshot } from '@/lib/mix';
import { type Preset, migratePresetState } from '@/lib/preset-migration';

export type { Preset };

function makePresetId(): string {
  return typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

interface PresetStore {
  addPreset: (label: string, snapshot: MixSnapshot) => void;
  changeName: (id: string, newName: string) => void;
  deletePreset: (id: string) => void;
  presets: Array<Preset>;
}

export const usePresetStore = create<PresetStore>()(
  persist(
    (set, get) => ({
      addPreset(label: string, snapshot: MixSnapshot) {
        set({
          presets: [{ id: makePresetId(), label, snapshot }, ...get().presets],
        });
      },

      changeName(id: string, newName: string) {
        const presets = get().presets.map(preset => {
          if (preset.id === id) return { ...preset, label: newName };

          return preset;
        });

        set({ presets });
      },

      deletePreset(id: string) {
        set({ presets: get().presets.filter(preset => preset.id !== id) });
      },

      presets: [],
    }),
    {
      merge: (persisted, current) => {
        const saved = (persisted as Partial<PresetStore> | undefined)?.presets;
        if (!Array.isArray(saved)) return current;

        const seen = new Set<string>();
        return {
          ...current,
          presets: saved.filter(preset => {
            if (!preset || typeof preset.id !== 'string') return false;
            if (seen.has(preset.id)) return false;
            const validation = parseSnapshot(preset.snapshot);
            if (!validation.ok) return false;
            seen.add(preset.id);
            return true;
          }),
        };
      },

      migrate: (persistedState, version) =>
        migratePresetState(persistedState, version) as unknown as PresetStore,
      name: 'moodist-presets',
      partialize: state => ({ presets: state.presets }),
      skipHydration: true,
      storage: createJSONStorage(() => localStorage),
      version: 2,
    },
  ),
);
