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
        aria-label={isPlaying ? t('hero.ctaPlaying') : t('hero.cta')}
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
              height="13"
              viewBox="0 0 24 24"
              width="13"
            >
              <rect height="15" rx="1.6" width="4.2" x="6.6" y="4.5" />
              <rect height="15" rx="1.6" width="4.2" x="13.2" y="4.5" />
            </svg>
          ) : (
            <svg
              aria-hidden="true"
              fill="currentColor"
              height="13"
              viewBox="0 0 24 24"
              width="13"
            >
              <path d="M8 5.4v13.2a1 1 0 0 0 1.52.86l11.1-6.6a1 1 0 0 0 0-1.72l-11.1-6.6A1 1 0 0 0 8 5.4Z" />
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
