import { create } from 'zustand';

import { FADE_OUT } from '@/constants/events';
import { dispatch } from '@/lib/event';

interface SleepTimerStore {
  active: boolean;
  /** Selected duration in minutes (0 = off). */
  minutes: number;
  /** Remaining seconds while the timer runs. */
  remaining: number;
  /** Clears any running timer and returns to 00:00. */
  clear: () => void;
  /** Legacy setter used by the sleep timer modal. */
  set: (value: boolean) => void;
  /** Starts (or restarts) a countdown of `minutes` minutes. */
  start: (minutes: number) => void;
}

let intervalId: ReturnType<typeof setInterval> | null = null;

function stopInterval() {
  if (intervalId !== null) {
    clearInterval(intervalId);
    intervalId = null;
  }
}

export const useSleepTimerStore = create<SleepTimerStore>((set, get) => ({
  active: false,
  clear() {
    stopInterval();
    set({ active: false, minutes: 0, remaining: 0 });
  },
  minutes: 0,
  remaining: 0,
  set(value: boolean) {
    if (!value) {
      stopInterval();
      set({ active: false });
    } else {
      set({ active: true });
    }
  },
  start(minutes: number) {
    stopInterval();

    if (minutes <= 0) {
      set({ active: false, minutes: 0, remaining: 0 });
      return;
    }

    set({ active: true, minutes, remaining: minutes * 60 });

    intervalId = setInterval(() => {
      const { active, remaining } = get();

      if (!active) {
        stopInterval();
        return;
      }

      if (remaining <= 1) {
        stopInterval();
        set({ active: false, minutes: 0, remaining: 0 });
        dispatch(FADE_OUT, { duration: 1000 });
        return;
      }

      set({ remaining: remaining - 1 });
    }, 1000);
  },
}));

export function formatClock(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const minutes = Math.floor(safe / 60);
  const seconds = safe % 60;

  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}
