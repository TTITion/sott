import { useCallback } from 'react';

import { Container } from '@/components/container';
import { LocaleProvider, useT } from '@/contexts/locale';
import { cn } from '@/helpers/styles';
import { useIsPlaying } from '@/hooks/use-is-playing';
import { type Locale, soundLabel } from '@/i18n';
import {
  detectPresetId,
  OVERVIEW_PRESETS,
  presetLayers,
  presetSnapshot,
  SOUND_BY_ID,
  type ScenePreset,
} from '@/lib/scenes';
import { switchTab } from '@/lib/tabs';
import { useSoundStore } from '@/stores/sound';

import styles from './quick-scenes.module.css';

function QuickScenesInner() {
  const { t, locale } = useT();
  const sounds = useSoundStore(state => state.sounds);
  const isPlaying = useIsPlaying();
  const activeId = detectPresetId(sounds);

  const selectScene = useCallback((preset: ScenePreset) => {
    const store = useSoundStore.getState();

    if (store.locked) return;

    const snapshot = presetSnapshot(preset);
    if (!snapshot) return;

    store.applyMix(snapshot, true);
    store.play();
  }, []);

  return (
    <Container>
      <section aria-labelledby="scenes-title" className={styles.section}>
        <div className={styles.head}>
          <div>
            <div className={styles.titleRow}>
              <h2 className={styles.title} id="scenes-title">
                {t('scenes.title')}
              </h2>
              <span className={cn(styles.count, 'mono')}>
                {t('scenes.count', { count: OVERVIEW_PRESETS.length })}
              </span>
            </div>
            <p className={styles.sub}>{t('scenes.subtitle')}</p>
          </div>
          <button
            className={styles.cta}
            type="button"
            onClick={() => switchTab('mixer')}
          >
            {t('scenes.cta')}
          </button>
        </div>

        <div className={styles.grid}>
          {OVERVIEW_PRESETS.map(preset => {
            const layers = presetLayers(preset);
            const active = activeId === preset.id;
            const playing = active && isPlaying;
            const elements = layers
              .map(layer =>
                soundLabel(
                  locale,
                  layer.soundId,
                  SOUND_BY_ID.get(layer.soundId)?.label ?? layer.soundId,
                ),
              )
              .join(' · ');

            return (
              <button
                aria-pressed={active}
                className={cn(
                  styles.card,
                  active && styles.active,
                  playing && styles.playing,
                )}
                data-preset={preset.id}
                data-state={playing ? 'playing' : active ? 'loaded' : 'idle'}
                key={preset.id}
                type="button"
                onClick={() => selectScene(preset)}
              >
                <span className={styles.top}>
                  <span className={cn(styles.code, 'mono')}>{preset.code}</span>
                  <span className={styles.tags}>
                    {preset.tagKeys.map(key => (
                      <span className={styles.tag} key={key}>
                        {t(key)}
                      </span>
                    ))}
                  </span>
                </span>

                <span className={styles.nameRow}>
                  <span className={styles.name}>{t(preset.nameKey)}</span>
                  <span
                    className={cn(
                      styles.playState,
                      'mono',
                      playing && styles.playStateActive,
                      active && !playing && styles.playStateLoaded,
                    )}
                  >
                    <span
                      aria-hidden="true"
                      className={cn(
                        styles.dot,
                        playing && styles.dotPlaying,
                        active && !playing && styles.dotActive,
                      )}
                    />
                    {playing
                      ? t('scenes.playing')
                      : t('scenes.layers', { count: layers.length })}
                  </span>
                </span>

                <span className={styles.desc}>{t(preset.descriptionKey)}</span>

                <span className={styles.elements}>
                  <span className={cn(styles.elementsLabel, 'mono')}>
                    {t('scenes.elementsLabel')}
                  </span>
                  <span className={styles.elementsText}>{elements}</span>
                </span>

                <span className={styles.footer}>
                  <span className={cn(styles.footerHint, 'mono')}>
                    {playing ? t('scenes.playingHint') : t('scenes.playNow')}
                  </span>
                  <span aria-hidden="true" className={styles.footerArrow}>
                    →
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      </section>
    </Container>
  );
}

interface QuickScenesProps {
  locale?: Locale;
}

export function QuickScenes({ locale = 'zh-CN' }: QuickScenesProps) {
  return (
    <LocaleProvider locale={locale}>
      <QuickScenesInner />
    </LocaleProvider>
  );
}
