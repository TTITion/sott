import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { count } from '@/helpers/counter';

const NOTE_MAX_LENGTH = 50000;

interface NoteStore {
  characters: () => number;
  clear: () => void;
  history: string | null;
  note: string;
  restore: () => void;
  words: () => number;
  write: (note: string) => void;
}

export function sanitizeNoteText(value: unknown): string {
  if (typeof value !== 'string') return '';
  return value.length > NOTE_MAX_LENGTH
    ? value.slice(0, NOTE_MAX_LENGTH)
    : value;
}

export const useNoteStore = create<NoteStore>()(
  persist(
    (set, get) => ({
      characters() {
        return count(get().note).characters;
      },

      clear() {
        if (!get().note) return;

        set({ history: get().note, note: '' });
      },

      history: null,
      note: '',

      restore() {
        if (!get().history) return;

        // biome-ignore lint/style/noNonNullAssertion: it's guaranteed to be not null
        set({ history: null, note: get().history! });
      },

      words() {
        return count(get().note).words;
      },

      write(note) {
        set({ history: null, note: sanitizeNoteText(note) });
      },
    }),
    {
      merge: (persisted, current) => {
        if (!persisted || typeof persisted !== 'object') return current;
        const saved = persisted as Record<string, unknown>;
        return {
          ...current,
          note:
            typeof saved.note === 'string'
              ? sanitizeNoteText(saved.note)
              : current.note,
        };
      },
      name: 'moodist-note',
      partialize: state => ({ note: state.note }),
      skipHydration: true,
      storage: createJSONStorage(() => localStorage),
      version: 0,
    },
  ),
);
