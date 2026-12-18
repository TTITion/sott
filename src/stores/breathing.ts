import { create } from 'zustand';

export const BREATH_PHASES = [
  { className: 'inhale', key: 'mixer.breath.inhale', seconds: 4 },
  { className: 'hold', key: 'mixer.breath.hold', seconds: 7 },
  { className: 'exhale', key: 'mixer.breath.exhale', seconds: 8 },
] as const;

interface BreathingStore {
  active: boolean;
  next: () => void;
  phase: number;
  stop: () => void;
  toggle: () => void;
}

/**
 * Breathing state lives in a store so swapping/replacing the module inside the
 * mixer rail never resets an in-progress 4-7-8 session.
 */
export const useBreathingStore = create<BreathingStore>(set => ({
  active: false,
  next() {
    set(state => ({ phase: (state.phase + 1) % BREATH_PHASES.length }));
  },
  phase: 0,
  stop() {
    set({ active: false, phase: 0 });
  },
  toggle() {
    set(state =>
      state.active ? { active: false, phase: 0 } : { active: true, phase: 0 },
    );
  },
}));
