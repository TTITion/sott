import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { sounds as soundCategories } from '@/data/sounds';
import { pickMany, random } from '@/helpers/random';
import { type MixSnapshot, legacyVolumesToSnapshot } from '@/lib/mix';
import { DEFAULT_PRESET, type PresetId } from '@/lib/scenes';

export type SoundValue = {
  isFavorite: boolean;
  isOscillating: boolean;
  isSelected: boolean;
  volume: number;
};

type SoundHistory = {
  isPlaying: boolean;
  sounds: Record<string, SoundValue>;
};

/** A sound counts as audible only when selected with a positive volume. */
export function hasAudibleSounds(sounds: Record<string, SoundValue>): boolean {
  return Object.values(sounds).some(
    sound => sound.isSelected && sound.volume > 0,
  );
}

/** Number of selected sounds that actually produce audio. */
export function countAudibleSounds(sounds: Record<string, SoundValue>): number {
  return Object.values(sounds).filter(
    sound => sound.isSelected && sound.volume > 0,
  ).length;
}

interface SoundStore {
  /**
   * Preset explicitly picked from the quick-scene cards this session. The
   * untouched default preset (SC-01) keeps the default hero artwork until it
   * is chosen here; not persisted across reloads.
   */
  chosenPreset: PresetId | null;
  choosePreset: (preset: PresetId | null) => void;
  getFavorites: () => Array<string>;
  history: SoundHistory | null;
  isPlaying: boolean;
  lock: () => void;
  locked: boolean;
  applyMix: (snapshot: MixSnapshot, pushToHistory?: boolean) => void;
  noSelected: () => boolean;
  override: (sounds: Record<string, number>, pushToHistory?: boolean) => void;
  pause: () => void;
  play: () => void;
  restoreHistory: () => void;
  select: (id: string) => void;
  setVolume: (id: string, volume: number) => void;
  shuffle: () => void;
  sounds: Record<string, SoundValue>;
  toggleFavorite: (id: string) => void;
  toggleOscillation: (id: string) => void;
  togglePlay: () => void;
  unlock: () => void;
  unselect: (id: string) => void;
  unselectAll: (pushToHistory?: boolean) => void;
}

/**
 * First-visit selection mirrors the default preset (SC-01) so the overview,
 * mixer and player bar open in sync: loaded but not yet playing.
 */
function createInitialSounds() {
  const initialLevels = DEFAULT_PRESET.levels;
  const initialSounds: Record<string, SoundValue> = {};

  soundCategories.categories.forEach(category => {
    category.sounds.forEach(sound => {
      const initialPercent = initialLevels[sound.id];
      const initialVolume =
        initialPercent === undefined ? undefined : initialPercent / 100;

      initialSounds[sound.id] = {
        isFavorite: false,
        isOscillating: false,
        isSelected: initialVolume !== undefined,
        volume: initialVolume ?? 0.5,
      };
    });
  });

  return initialSounds;
}

export const useSoundStore = create<SoundStore>()(
  persist(
    (set, get) => ({
      chosenPreset: null,

      choosePreset(preset) {
        set({ chosenPreset: preset });
      },

      getFavorites() {
        const { sounds } = get();
        const ids = Object.keys(sounds);
        const favorites = ids.filter(id => sounds[id].isFavorite);

        return favorites;
      },

      history: null,
      isPlaying: false,

      lock() {
        set({ locked: true });
      },

      locked: false,

      noSelected() {
        return !hasAudibleSounds(get().sounds);
      },

      applyMix(snapshot, pushToHistory = false) {
        const previous = get();
        const sounds = Object.fromEntries(
          Object.entries(previous.sounds).map(([id, sound]) => {
            const next = snapshot.sounds[id];

            if (!next) {
              return [
                id,
                {
                  ...sound,
                  isOscillating: false,
                  isSelected: false,
                  volume: 0.5,
                },
              ];
            }

            return [
              id,
              {
                ...sound,
                isOscillating: next.oscillate === true,
                isSelected: true,
                volume: next.volume,
              },
            ];
          }),
        ) as Record<string, SoundValue>;

        // A mix with no audible layer can never keep the engine playing.
        const audible = hasAudibleSounds(sounds);

        set({
          history:
            pushToHistory && hasAudibleSounds(previous.sounds)
              ? {
                  isPlaying: previous.isPlaying,
                  sounds: structuredClone(previous.sounds),
                }
              : null,
          isPlaying: audible ? previous.isPlaying : false,
          sounds,
        });
      },

      override(newSounds, pushToHistory = false) {
        const snapshot = legacyVolumesToSnapshot(newSounds) ?? {
          sounds: {},
          version: 1 as const,
        };
        get().applyMix(snapshot, pushToHistory);
      },

      pause() {
        set({ isPlaying: false });
      },

      play() {
        if (!hasAudibleSounds(get().sounds)) {
          set({ isPlaying: false });
          return;
        }

        set({ isPlaying: true });
      },

      restoreHistory() {
        const history = get().history;

        if (!history) return;

        set({
          history: null,
          isPlaying: history.isPlaying && hasAudibleSounds(history.sounds),
          sounds: history.sounds,
        });
      },

      select(id) {
        const sounds = get().sounds;
        const sound = sounds[id];

        if (!sound) return;

        set({
          history: null,
          sounds: {
            ...sounds,
            [id]: { ...sound, isSelected: true },
          },
        });
      },

      setVolume(id, volume) {
        const sounds = get().sounds;
        const sound = sounds[id];

        if (!sound) return;

        const nextSounds = {
          ...sounds,
          [id]: { ...sound, volume },
        };

        set({
          isPlaying: hasAudibleSounds(nextSounds) ? get().isPlaying : false,
          sounds: nextSounds,
        });
      },

      shuffle() {
        const previousSounds = get().sounds;
        const ids = Object.keys(previousSounds);
        const randomIds = pickMany(ids, 4);
        const nextVolumes = new Map(
          randomIds.map(id => [id, random(0.2, 1)] as const),
        );

        const sounds = Object.fromEntries(
          Object.entries(previousSounds).map(([id, sound]) => {
            const volume = nextVolumes.get(id);

            return [
              id,
              {
                ...sound,
                isOscillating: false,
                isSelected: volume !== undefined,
                volume: volume ?? 0.5,
              },
            ];
          }),
        ) as Record<string, SoundValue>;

        set({
          history: null,
          isPlaying: hasAudibleSounds(sounds),
          sounds,
        });
      },

      sounds: createInitialSounds(),

      toggleFavorite(id) {
        const sounds = get().sounds;
        const sound = sounds[id];

        if (!sound) return;

        set({
          history: null,
          sounds: {
            ...sounds,
            [id]: { ...sound, isFavorite: !sound.isFavorite },
          },
        });
      },

      toggleOscillation(id) {
        const sounds = get().sounds;
        const sound = sounds[id];

        if (!sound) return;

        set({
          sounds: {
            ...sounds,
            [id]: { ...sound, isOscillating: !sound.isOscillating },
          },
        });
      },

      togglePlay() {
        const { isPlaying, sounds } = get();

        if (!isPlaying && !hasAudibleSounds(sounds)) {
          set({ isPlaying: false });
          return;
        }

        set({ isPlaying: !isPlaying });
      },

      unlock() {
        set({ locked: false });
      },

      unselect(id) {
        const sounds = get().sounds;
        const sound = sounds[id];

        if (!sound) return;

        const nextSounds = {
          ...sounds,
          [id]: {
            ...sound,
            isOscillating: false,
            isSelected: false,
          },
        };

        set({
          isPlaying: hasAudibleSounds(nextSounds) ? get().isPlaying : false,
          sounds: nextSounds,
        });
      },

      unselectAll(pushToHistory = false) {
        const previous = get();

        if (!hasAudibleSounds(previous.sounds)) {
          if (previous.isPlaying) set({ isPlaying: false });
          return;
        }

        // Build a brand-new map + entries: subscribers select `state.sounds`
        // and must see a fresh reference for React to re-render.
        const sounds = Object.fromEntries(
          Object.entries(previous.sounds).map(([id, sound]) => [
            id,
            {
              ...sound,
              isOscillating: false,
              isSelected: false,
              volume: 0.5,
            },
          ]),
        ) as Record<string, SoundValue>;

        set({
          history: pushToHistory
            ? {
                isPlaying: previous.isPlaying,
                sounds: structuredClone(previous.sounds),
              }
            : previous.history,
          isPlaying: false,
          sounds,
        });
      },
    }),
    {
      merge: (persisted, current) => {
        if (!persisted || typeof persisted !== 'object') return current;
        const savedSounds = (persisted as Record<string, unknown>).sounds;
        if (!savedSounds || typeof savedSounds !== 'object') return current;

        const savedMap = savedSounds as Record<string, unknown>;
        const sounds: Record<string, SoundValue> = {};

        for (const [id, fallback] of Object.entries(current.sounds)) {
          const entry = savedMap[id];
          if (!entry || typeof entry !== 'object' || Array.isArray(entry)) {
            sounds[id] = fallback;
            continue;
          }

          const raw = entry as Record<string, unknown>;
          const volume =
            typeof raw.volume === 'number' && Number.isFinite(raw.volume)
              ? Math.min(1, Math.max(0, raw.volume))
              : fallback.volume;

          sounds[id] = {
            ...fallback,
            isFavorite:
              typeof raw.isFavorite === 'boolean'
                ? raw.isFavorite
                : fallback.isFavorite,
            isOscillating:
              typeof raw.isOscillating === 'boolean'
                ? raw.isOscillating
                : fallback.isOscillating,
            isSelected:
              typeof raw.isSelected === 'boolean'
                ? raw.isSelected
                : fallback.isSelected,
            volume,
          };
        }

        return { ...current, sounds };
      },
      name: 'moodist-sounds',
      partialize: state => ({
        sounds: state.sounds,
      }),
      skipHydration: true,
      storage: createJSONStorage(() => localStorage),
      version: 0,
    },
  ),
);
