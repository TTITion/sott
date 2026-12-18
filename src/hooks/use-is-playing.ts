import {
  countAudibleSounds,
  hasAudibleSounds,
  useSoundStore,
} from '@/stores/sound';

/**
 * Single source of truth for "is audio actually playing": the engine flag must
 * be on AND at least one selected sound must have a positive volume.
 */
export function useIsPlaying(): boolean {
  return useSoundStore(
    state => state.isPlaying && hasAudibleSounds(state.sounds),
  );
}

/** Number of selected sounds that actually produce audio. */
export function useAudibleCount(): number {
  return useSoundStore(state => countAudibleSounds(state.sounds));
}
