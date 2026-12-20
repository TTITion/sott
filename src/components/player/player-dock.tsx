import { type CSSProperties, useCallback } from 'react';
import { BiPause, BiPlay } from 'react-icons/bi';

import { MediaControls } from '@/components/media-controls';
import { SharedModal } from '@/components/modals/shared';
import { StoreConsumer } from '@/components/store-consumer';
import { LocaleProvider, useT } from '@/contexts/locale';
import { SnackbarProvider, useSnackbar } from '@/contexts/snackbar';
import { cn } from '@/helpers/styles';
import { useAudibleCount, useIsPlaying } from '@/hooks/use-is-playing';
import type { Locale } from '@/i18n';
import {
  detectClassicSceneId,
  detectPresetId,
  presetById,
  sceneById,
} from '@/lib/scenes';
import { formatClock, useSleepTimerStore } from '@/stores/sleep-timer';
import { useSettingsStore } from '@/stores/settings';
import { useSoundStore } from '@/stores/sound';

import { AudioEngine } from './audio-engine';

import styles from './player-dock.module.css';

function DockInner() {
  const { t } = useT();
  const showSnackbar = useSnackbar();
  const isPlaying = useIsPlaying();
  const activeCount = useAudibleCount();
  const sounds = useSoundStore(state => state.sounds);
  const globalVolume = useSettingsStore(state => state.globalVolume);
  const setGlobalVolume = useSettingsStore(state => state.setGlobalVolume);
  const toggleMute = useSettingsStore(state => state.toggleMute);
  const timerActive = useSleepTimerStore(state => state.active);
  const timerRemaining = useSleepTimerStore(state => state.remaining);

  const presetId = detectPresetId(sounds);
  const preset = presetId ? presetById(presetId) : undefined;
  const sceneId = preset ? null : detectClassicSceneId(sounds);
  const scene = sceneId ? sceneById(sceneId) : undefined;
  const isEmpty = activeCount === 0;
  const title = isEmpty
    ? t('dock.emptyTitle')
    : preset
      ? t(preset.nameKey)
      : scene
        ? t(scene.nameKey)
        : t('dock.custom');

  const sub = isEmpty
    ? t('dock.emptySub')
    : isPlaying
      ? `${t('dock.trackCount', { count: activeCount })} · ${t('dock.playing')}`
      : t('dock.pausedTracks', { count: activeCount });

  const togglePlay = useCallback(() => {
    const store = useSoundStore.getState();

    if (store.locked) return;

    if (store.noSelected()) {
      showSnackbar(t('player.selectSoundFirst'));
      return;
    }

    store.togglePlay();
  }, [showSnackbar, t]);

  const volume = Math.round(globalVolume * 100);
  const muted = globalVolume <= 0.001;

  return (
    <div className={styles.wrapper}>
      <section
        aria-label={t('dock.aria')}
        className={styles.dock}
        data-empty={isEmpty ? 'true' : 'false'}
        data-state={isPlaying ? 'playing' : isEmpty ? 'empty' : 'paused'}
      >
        <div className={styles.left}>
          <button
            aria-label={
              isPlaying
                ? t('common.pause')
                : isEmpty
                  ? t('dock.emptyAria')
                  : t('common.play')
            }
            aria-pressed={isPlaying}
            className={cn(styles.play, isEmpty && styles.playEmpty)}
            type="button"
            onClick={togglePlay}
          >
            {isPlaying ? (
              <BiPause aria-hidden="true" />
            ) : (
              <BiPlay aria-hidden="true" />
            )}
          </button>

          <div className={styles.meta}>
            <div className={styles.title} title={title}>
              {title}
            </div>
            <div className={cn(styles.sub, 'mono')}>{sub}</div>
          </div>
        </div>

        <div className={styles.right}>
          {timerActive && timerRemaining > 0 && (
            <span
              className={cn(styles.timer, 'mono')}
              title={t('dock.timerAria')}
            >
              {formatClock(timerRemaining)}
            </span>
          )}

          <div className={styles.volume}>
            <button
              aria-label={muted ? t('dock.unmute') : t('dock.mute')}
              aria-pressed={muted}
              className={cn(styles.mute, muted && styles.muteOn)}
              data-muted={muted ? 'true' : 'false'}
              title={muted ? t('dock.unmute') : t('dock.mute')}
              type="button"
              onClick={toggleMute}
            >
              <svg
                aria-hidden="true"
                fill="none"
                height="16"
                stroke="currentColor"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                viewBox="0 0 24 24"
                width="16"
              >
                <path d="M11 5L6 9H2v6h4l5 4V5z" />
                {muted ? (
                  <>
                    <path d="M16 9l5 6" />
                    <path d="M21 9l-5 6" />
                  </>
                ) : (
                  <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
                )}
              </svg>
            </button>
            <input
              aria-label={t('dock.volumeAria')}
              autoComplete="off"
              className={styles.fader}
              id="dock-volume"
              max={100}
              min={0}
              name="volume"
              style={{ '--value': `${volume}%` } as CSSProperties}
              type="range"
              value={volume}
              onChange={event =>
                setGlobalVolume(Number(event.target.value) / 100)
              }
            />
          </div>
        </div>
      </section>
    </div>
  );
}

interface PlayerDockProps {
  locale?: Locale;
}

export function PlayerDock({ locale = 'zh-CN' }: PlayerDockProps) {
  return (
    <LocaleProvider locale={locale}>
      <SnackbarProvider>
        <StoreConsumer>
          <AudioEngine />
          <MediaControls />
          <SharedModal />
          <DockInner />
        </StoreConsumer>
      </SnackbarProvider>
    </LocaleProvider>
  );
}
