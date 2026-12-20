import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import merge from 'deepmerge';

import { applyArtStyle, persistArtStyle } from '@/lib/art-style';
import { type ArtStyle, DEFAULT_ART_STYLE } from '@/lib/scene-images';

interface SettingsStore {
  alarmVolume: number;
  /** Hero artwork skin: manga (default) or 3D clay diorama. */
  artStyle: ArtStyle;
  globalVolume: number;
  /** Last non-zero master volume, restored when un-muting. */
  lastVolume: number;
  setAlarmVolume: (volume: number) => void;
  setArtStyle: (style: ArtStyle) => void;
  setGlobalVolume: (volume: number) => void;
  toggleMute: () => void;
}

export const useSettingsStore = create<SettingsStore>()(
  persist(
    (set, get) => ({
      alarmVolume: 1,
      artStyle: DEFAULT_ART_STYLE,
      globalVolume: 1,
      lastVolume: 1,

      setAlarmVolume(volume: number) {
        set({ alarmVolume: volume });
      },

      setArtStyle(style: ArtStyle) {
        persistArtStyle(style);
        applyArtStyle(style);
        set({ artStyle: style });
      },

      setGlobalVolume(volume: number) {
        const clamped = Math.min(1, Math.max(0, volume));
        set(state => ({
          globalVolume: clamped,
          lastVolume:
            clamped > 0.001
              ? clamped
              : state.lastVolume > 0.001
                ? state.lastVolume
                : 1,
        }));
      },

      toggleMute() {
        const { globalVolume, lastVolume } = get();

        if (globalVolume > 0.001) {
          set({ globalVolume: 0, lastVolume: globalVolume });
          return;
        }

        set({ globalVolume: lastVolume > 0.001 ? lastVolume : 1 });
      },
    }),
    {
      merge: (persisted, current) =>
        merge(current, persisted as Partial<SettingsStore>),
      name: 'moodist-settings',
      partialize: state => ({
        alarmVolume: state.alarmVolume,
        artStyle: state.artStyle,
        globalVolume: state.globalVolume,
        lastVolume: state.lastVolume,
      }),
      skipHydration: true,
      storage: createJSONStorage(() => localStorage),
      version: 0,
    },
  ),
);
