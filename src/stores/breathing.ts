import { create } from 'zustand';

export type BreathPhase = 'inhale' | 'hold' | 'exhale';

export const BREATH_PHASES: ReadonlyArray<BreathPhase> = [
  'inhale',
  'hold',
  'exhale',
];

/** 4-7-8 rhythm: inhale 4s → hold 7s → exhale 8s. */
export const BREATH_DURATIONS: Record<BreathPhase, number> = {
  inhale: 4,
  hold: 7,
  exhale: 8,
};

interface BreathingStore {
  active: boolean;
  phase: BreathPhase;
  /** Seconds left in the current phase, counted down every second. */
  seconds: number;
  stop: () => void;
  toggle: () => void;
}

let timer: ReturnType<typeof setInterval> | null = null;

function clearTimer() {
  if (timer) {
    clearInterval(timer);
    timer = null;
  }
}

export const useBreathingStore = create<BreathingStore>()((set, get) => ({
  active: false,
  phase: 'inhale',
  seconds: BREATH_DURATIONS.inhale,

  stop() {
    clearTimer();
    set({ active: false, phase: 'inhale', seconds: BREATH_DURATIONS.inhale });
  },

  toggle() {
    if (get().active) {
      get().stop();
      return;
    }

    clearTimer();
    set({ active: true, phase: 'inhale', seconds: BREATH_DURATIONS.inhale });

    timer = setInterval(() => {
      const { active, phase, seconds } = get();
      if (!active) {
        clearTimer();
        return;
      }

      if (seconds > 1) {
        set({ seconds: seconds - 1 });
        return;
      }

      const next =
        BREATH_PHASES[
          (BREATH_PHASES.indexOf(phase) + 1) % BREATH_PHASES.length
        ];
      set({ phase: next, seconds: BREATH_DURATIONS[next] });
    }, 1000);
  },
}));
