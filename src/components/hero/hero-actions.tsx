import { useCallback } from 'react';

import { LocaleProvider, useT } from '@/contexts/locale';
import { useIsPlaying } from '@/hooks/use-is-playing';
import type { Locale } from '@/i18n';
import { DEFAULT_PRESET, presetSnapshot } from '@/lib/scenes';
import { switchTab } from '@/lib/tabs';
import { useSoundStore } from '@/stores/sound';

import { HeroMeter } from './hero-meter';

import styles from './hero-actions.module.css';

function HeroActionsInner() {
  const { t } = useT();
  const isPlaying = useIsPlaying();

  const handleStart = useCallback(() => {
    const store = useSoundStore.getState();

    if (store.locked) return;

    // Nothing audible yet: load the default preset first, then play.
    if (!store.isPlaying && store.noSelected()) {
      const snapshot = presetSnapshot(DEFAULT_PRESET);
      if (snapshot) store.applyMix(snapshot, true);
    }

    const next = useSoundStore.getState();

    if (next.noSelected()) {
      switchTab('library');
      return;
    }

    next.togglePlay();
  }, []);

  return (
    <div className={styles.actions}>
      <button
        aria-label={isPlaying ? t('hero.pauseAria') : t('hero.cta')}
        aria-pressed={isPlaying}
        className={styles.cta}
        data-state={isPlaying ? 'playing' : 'idle'}
        type="button"
        onClick={handleStart}
      >
        <HeroMeter />

        <span className={styles.label}>
          {isPlaying ? t('hero.ctaPlaying') : t('hero.cta')}
        </span>

        <span aria-hidden="true" className={styles.icon}>
          {isPlaying ? (
            <svg
              aria-hidden="true"
              fill="currentColor"
              height="15"
              viewBox="0 0 24 24"
              width="15"
            >
              <rect height="14" rx="1.2" width="3.6" x="6.5" y="5" />
              <rect height="14" rx="1.2" width="3.6" x="13.9" y="5" />
            </svg>
          ) : (
            <svg
              aria-hidden="true"
              fill="currentColor"
              height="15"
              viewBox="0 0 24 24"
              width="15"
            >
              <path d="M7.5 4.86v14.28a1 1 0 0 0 1.52.85l11.42-7.14a1 1 0 0 0 0-1.7L9.02 4.01a1 1 0 0 0-1.52.85Z" />
            </svg>
          )}
        </span>
      </button>
    </div>
  );
}

interface HeroActionsProps {
  locale?: Locale;
}

export function HeroActions({ locale = 'zh-CN' }: HeroActionsProps) {
  return (
    <LocaleProvider locale={locale}>
      <HeroActionsInner />
    </LocaleProvider>
  );
}
