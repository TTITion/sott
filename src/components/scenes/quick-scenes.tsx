import { useCallback, useEffect, useState } from 'react';
import { FaPlay, FaRegTrashAlt } from 'react-icons/fa';

import { Container } from '@/components/container';
import {
  Modal,
  ModalActions,
  ModalButton,
  ModalDescription,
  ModalHeader,
  ModalTitle,
} from '@/components/modal';
import { LocaleProvider, useT } from '@/contexts/locale';
import { OPEN_ACCOUNT_EVENT, OPEN_PRESETS } from '@/constants/events';
import { cn } from '@/helpers/styles';
import { useIsPlaying } from '@/hooks/use-is-playing';
import { type Locale, soundLabel } from '@/i18n';
import { dispatch } from '@/lib/event';
import type { MixSnapshot } from '@/lib/mix';
import {
  detectPresetId,
  OVERVIEW_PRESETS,
  presetLayers,
  presetSnapshot,
  SOUND_BY_ID,
  type ScenePreset,
} from '@/lib/scenes';
import { switchTab } from '@/lib/tabs';
import { useAuthStore } from '@/stores/auth';
import { useCloudMixesStore, type CloudMix } from '@/stores/cloud-mixes';
import { usePresetStore, type Preset } from '@/stores/preset';
import { useSoundStore } from '@/stores/sound';

import styles from './quick-scenes.module.css';

type OverviewView = 'scenes' | 'presets';

function snapshotLayers(snapshot: MixSnapshot) {
  return Object.entries(snapshot.sounds)
    .filter(([, state]) => state.volume > 0)
    .map(([soundId, state]) => ({
      percent: Math.round(state.volume * 100),
      soundId,
    }))
    .sort((a, b) => b.percent - a.percent);
}

function QuickScenesInner() {
  const { t, locale } = useT();
  const sounds = useSoundStore(state => state.sounds);
  const isPlaying = useIsPlaying();
  const activeId = detectPresetId(sounds);
  const [view, setView] = useState<OverviewView>('scenes');

  const selectScene = useCallback((preset: ScenePreset) => {
    const store = useSoundStore.getState();

    if (store.locked) return;

    const snapshot = presetSnapshot(preset);
    if (!snapshot) return;

    store.choosePreset(preset.id);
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
                {view === 'scenes' ? t('scenes.title') : t('presets.title')}
              </h2>
              {view === 'scenes' && (
                <span className={cn(styles.count, 'mono')}>
                  {t('scenes.count', { count: OVERVIEW_PRESETS.length })}
                </span>
              )}
            </div>
            <p className={styles.sub}>
              {view === 'scenes'
                ? t('scenes.subtitle')
                : t('overviewPresets.subtitle')}
            </p>
          </div>
          <div className={styles.headActions}>
            <div
              aria-label={t('scenes.title')}
              className={styles.switch}
              role="group"
            >
              <button
                aria-pressed={view === 'scenes'}
                className={cn(
                  styles.switchBtn,
                  view === 'scenes' && styles.switchBtnActive,
                )}
                data-overview-view="scenes"
                type="button"
                onClick={() => setView('scenes')}
              >
                {t('overviewPresets.tabScenes')}
              </button>
              <button
                aria-pressed={view === 'presets'}
                className={cn(
                  styles.switchBtn,
                  view === 'presets' && styles.switchBtnActive,
                )}
                data-overview-view="presets"
                type="button"
                onClick={() => setView('presets')}
              >
                {t('overviewPresets.tabPresets')}
              </button>
            </div>
            {view === 'scenes' ? (
              <button
                className={styles.cta}
                type="button"
                onClick={() => switchTab('mixer')}
              >
                {t('scenes.cta')}
              </button>
            ) : (
              <button
                className={styles.cta}
                type="button"
                onClick={() => dispatch(OPEN_PRESETS)}
              >
                {t('overviewPresets.manage')}
              </button>
            )}
          </div>
        </div>

        {view === 'scenes' ? (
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
                    <span className={cn(styles.code, 'mono')}>
                      {preset.code}
                    </span>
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

                  <span className={styles.desc}>
                    {t(preset.descriptionKey)}
                  </span>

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
        ) : (
          <PresetShowcase />
        )}
      </section>
    </Container>
  );
}

function PresetShowcase() {
  const { t, locale } = useT();
  const user = useAuthStore(state => state.user);
  const localPresets = usePresetStore(state => state.presets);
  const deletePreset = usePresetStore(state => state.deletePreset);
  const cloudItems = useCloudMixesStore(state => state.items);
  const status = useCloudMixesStore(state => state.status);
  const loadCloud = useCloudMixesStore(state => state.load);
  const removeCloud = useCloudMixesStore(state => state.remove);
  const [pendingId, setPendingId] = useState<string | null>(null);

  useEffect(() => {
    if (user) void loadCloud(user.id);
  }, [loadCloud, user]);

  const playSnapshot = useCallback((snapshot: MixSnapshot) => {
    const store = useSoundStore.getState();
    if (store.locked) return;
    store.applyMix(snapshot, true);
    store.play();
  }, []);

  const [confirmDeleteMix, setConfirmDeleteMix] = useState<CloudMix | null>(
    null,
  );

  const handleRemoveCloud = useCallback((mix: CloudMix) => {
    setConfirmDeleteMix(mix);
  }, []);

  const confirmRemoveCloud = useCallback(async () => {
    if (!confirmDeleteMix) return;
    const mix = confirmDeleteMix;
    setConfirmDeleteMix(null);
    setPendingId(mix.id);
    try {
      await removeCloud(mix.id);
    } catch {
      // Leave the item in place; a refresh can recover the latest list.
    } finally {
      setPendingId(null);
    }
  }, [confirmDeleteMix, removeCloud]);

  const renderCard = (options: {
    cloud?: CloudMix;
    local?: Preset;
    name: string;
    snapshot: MixSnapshot;
  }) => {
    const layers = snapshotLayers(options.snapshot);
    const visibleLayers = layers.slice(0, 4);
    const extra = layers.length - visibleLayers.length;
    const key = options.local?.id ?? options.cloud?.id ?? options.name;
    const deleting = options.cloud?.id === pendingId;

    return (
      <article className={cn(styles.card, styles.presetCard)} key={key}>
        <span className={styles.top}>
          <span
            className={cn(
              styles.presetBadge,
              options.cloud ? styles.presetBadgeCloud : styles.presetBadgeLocal,
              'mono',
            )}
          >
            {options.cloud
              ? t('overviewPresets.cloudSection')
              : t('overviewPresets.localSection')}
          </span>
          <span className={cn(styles.playState, 'mono')}>
            {t('overviewPresets.layers', { count: layers.length })}
          </span>
        </span>

        <span className={styles.nameRow}>
          <span className={styles.name} title={options.name}>
            {options.name}
          </span>
        </span>

        <span className={styles.elements}>
          <span className={styles.elementsText}>
            {visibleLayers
              .map(layer =>
                soundLabel(
                  locale,
                  layer.soundId,
                  SOUND_BY_ID.get(layer.soundId)?.label ?? layer.soundId,
                ),
              )
              .join(' · ')}
            {extra > 0
              ? ` · ${t('overviewPresets.more', { count: extra })}`
              : ''}
          </span>
        </span>

        <span className={styles.footer}>
          <button
            className={styles.presetPlay}
            type="button"
            onClick={() => playSnapshot(options.snapshot)}
          >
            <FaPlay aria-hidden="true" />
            <span>{t('overviewPresets.play')}</span>
          </button>
          <button
            aria-label={
              options.cloud
                ? t('cloud.delete', { name: options.name })
                : t('presets.deleteAria', { name: options.name })
            }
            className={styles.presetDelete}
            disabled={deleting}
            title={
              options.cloud
                ? t('cloud.delete', { name: options.name })
                : t('presets.deleteAria', { name: options.name })
            }
            type="button"
            onClick={() => {
              if (options.cloud) {
                void handleRemoveCloud(options.cloud);
              } else if (options.local) {
                deletePreset(options.local.id);
              }
            }}
          >
            <FaRegTrashAlt aria-hidden="true" />
          </button>
        </span>
      </article>
    );
  };

  const localList = localPresets;

  return (
    <div className={styles.presetSections}>
      <section aria-labelledby="overview-local-presets">
        <div className={styles.presetSectionHead}>
          <h3 className={styles.presetSectionTitle} id="overview-local-presets">
            {t('overviewPresets.localSection')}
          </h3>
          <span className={cn(styles.count, 'mono')}>{localList.length}</span>
        </div>
        {localList.length > 0 ? (
          <div className={styles.grid}>
            {localList.map(preset =>
              renderCard({
                local: preset,
                name: preset.label.trim() || t('presets.untitled'),
                snapshot: preset.snapshot,
              }),
            )}
          </div>
        ) : (
          <div className={styles.presetEmpty}>
            {t('overviewPresets.emptyLocal')}
          </div>
        )}
      </section>

      <section aria-labelledby="overview-cloud-presets">
        <div className={styles.presetSectionHead}>
          <h3 className={styles.presetSectionTitle} id="overview-cloud-presets">
            {t('overviewPresets.cloudSection')}
          </h3>
          {user && (
            <span className={cn(styles.count, 'mono')}>
              {cloudItems.length}
            </span>
          )}
        </div>

        {!user ? (
          <div className={styles.presetLogin}>
            <span>{t('overviewPresets.loginHint')}</span>
            <button
              className={styles.cta}
              type="button"
              onClick={() =>
                window.dispatchEvent(new CustomEvent(OPEN_ACCOUNT_EVENT))
              }
            >
              {t('overviewPresets.loginCta')}
            </button>
          </div>
        ) : status === 'loading' && cloudItems.length === 0 ? (
          <div className={styles.presetEmpty}>
            {t('overviewPresets.loading')}
          </div>
        ) : status === 'error' ? (
          <div className={styles.presetEmpty}>
            {t('overviewPresets.loadFailed')}
          </div>
        ) : cloudItems.length > 0 ? (
          <div className={styles.grid}>
            {cloudItems.map(mix =>
              renderCard({
                cloud: mix,
                name: mix.name,
                snapshot: mix.snapshot,
              }),
            )}
          </div>
        ) : (
          <div className={styles.presetEmpty}>
            {t('overviewPresets.emptyCloud')}
          </div>
        )}
      </section>

      <Modal
        show={Boolean(confirmDeleteMix)}
        onClose={() => setConfirmDeleteMix(null)}
      >
        <ModalHeader>
          <div>
            <ModalTitle>
              {t('cloud.delete', { name: confirmDeleteMix?.name ?? '' })}
            </ModalTitle>
            <ModalDescription>
              {t('cloud.deleteConfirm', { name: confirmDeleteMix?.name ?? '' })}
            </ModalDescription>
          </div>
        </ModalHeader>
        <ModalActions>
          <ModalButton type="button" onClick={() => setConfirmDeleteMix(null)}>
            {t('common.cancel')}
          </ModalButton>
          <ModalButton
            type="button"
            variant="primary"
            onClick={() => void confirmRemoveCloud()}
          >
            {t('common.delete')}
          </ModalButton>
        </ModalActions>
      </Modal>
    </div>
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
