import { useEffect } from 'react';

import { useT } from '@/contexts/locale';
import { cn } from '@/helpers/styles';
import type { MessageKey } from '@/i18n';
import { type BreathPhase, useBreathingStore } from '@/stores/breathing';

import styles from '../tools.module.css';

const PHASE_KEYS: Record<BreathPhase, MessageKey> = {
  inhale: 'breathing.phases.inhale',
  hold: 'breathing.phases.hold',
  exhale: 'breathing.phases.exhale',
};

/**
 * 4-7-8 breathing guide: the circle itself is the toggle, the inner ring
 * follows each phase (inhale/hold/exhale) and ticks down every second
 * 4→3→2→1 → 7→… → 8→…; copy sits to the right of the circle.
 */
export function BreathingTool() {
  const { t } = useT();
  const active = useBreathingStore(state => state.active);
  const phase = useBreathingStore(state => state.phase);
  const seconds = useBreathingStore(state => state.seconds);
  const toggle = useBreathingStore(state => state.toggle);

  useEffect(() => () => useBreathingStore.getState().stop(), []);

  return (
    <div
      className={styles.breathBox}
      data-breath-active={active ? 'true' : 'false'}
      data-breath-phase={phase}
    >
      <button
        aria-label={active ? t('breathing.stopAria') : t('breathing.startAria')}
        aria-pressed={active}
        className={styles.breathRing}
        type="button"
        onClick={toggle}
      >
        <span
          className={cn(
            styles.breathInner,
            active && styles[phase as BreathPhase],
          )}
        >
          <span className={styles.breathSec}>{seconds}s</span>
        </span>
      </button>

      <div aria-live="polite" className={styles.breathCopy}>
        <span className={styles.breathLabel}>
          {active ? t(PHASE_KEYS[phase]) : t('breathing.idle')}
        </span>
        <span className={styles.breathHint}>
          {active ? t('breathing.stopHint') : t('breathing.hint')}
        </span>
      </div>
    </div>
  );
}
