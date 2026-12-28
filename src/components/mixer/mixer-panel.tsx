import {
  type CSSProperties,
  memo,
  type ReactNode,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { LuSave } from 'react-icons/lu';

import { Container } from '@/components/container';
import { OPEN_PRESETS } from '@/constants/events';
import { LocaleProvider, useT } from '@/contexts/locale';
import { SnackbarProvider, useSnackbar } from '@/contexts/snackbar';
import { cn } from '@/helpers/styles';
import { useAudibleCount, useIsPlaying } from '@/hooks/use-is-playing';
import { type Locale, categoryLabel, soundLabel } from '@/i18n';
import { dispatch } from '@/lib/event';
import {
  ALL_SOUNDS,
  CLASSIC_SCENES,
  type ClassicScene,
  type ClassicSceneId,
  detectClassicSceneId,
  detectPresetId,
  effectiveChannelLevel,
  mixLayers,
  presetById,
  SOUND_BY_ID,
  sceneById,
  sceneLayers,
  sceneSnapshot,
} from '@/lib/scenes';
import { type SoundValue, useSoundStore } from '@/stores/sound';

import { TrackPalette } from './track-palette';

import styles from './mixer-panel.module.css';

const DEFAULT_TRACK_VOL = 50;
const SCENE_FAMILIES = ['nature', 'human'] as const;

function sameIds(a: ReadonlyArray<string>, b: ReadonlyArray<string>): boolean {
  return a.length === b.length && a.every((id, index) => id === b[index]);
}

/** Catalog-ordered ids of every sound currently switched on. */
function selectedSoundIds(sounds: Record<string, SoundValue>): Array<string> {
  return ALL_SOUNDS.filter(sound => sounds[sound.id]?.isSelected).map(
    sound => sound.id,
  );
}

/** Selected ids ordered from loudest to quietest, used when loading a mix. */
function orderedSoundIds(sounds: Record<string, SoundValue>): Array<string> {
  return mixLayers(sounds).map(layer => layer.soundId);
}

interface ChannelView {
  icon: ReactNode;
  key: string;
  meta: string;
  name: string;
  soundId: string;
}

interface ChannelCardProps {
  channel: ChannelView;
  level: number;
  onRemove: (soundId: string) => void;
  onSlide: (soundId: string, value: number) => void;
  onToggle: (soundId: string) => void;
}

const ChannelCard = memo(function ChannelCard({
  channel,
  level,
  onRemove,
  onSlide,
  onToggle,
}: ChannelCardProps) {
  const { t } = useT();
  const on = level > 0;

  return (
    <div
      className={cn(styles.channelCard, on && styles.on)}
      data-channel={channel.soundId}
      data-on={on ? 'true' : 'false'}
    >
      <div className={styles.channelHead}>
        <div className={styles.channelInfo}>
          <span aria-hidden="true" className={styles.channelIcon}>
            {channel.icon}
          </span>
          <div className={styles.channelText}>
            <div className={styles.channelName}>{channel.name}</div>
            <div className={cn(styles.channelMeta, 'mono')}>{channel.meta}</div>
          </div>
        </div>
        <div className={styles.channelActions}>
          <button
            aria-label={t('mixer.removeTrackAria', { name: channel.name })}
            className={styles.removeBtn}
            title={t('mixer.removeTitle')}
            type="button"
            onClick={() => onRemove(channel.soundId)}
          >
            <svg
              aria-hidden="true"
              fill="none"
              height="12"
              stroke="currentColor"
              strokeLinecap="round"
              strokeWidth="1.9"
              viewBox="0 0 24 24"
              width="12"
            >
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
          <button
            aria-checked={on}
            aria-label={t('mixer.toggleAria', { name: channel.name })}
            className={cn(styles.switch, on && styles.switchOn)}
            role="switch"
            type="button"
            onClick={() => onToggle(channel.soundId)}
          />
        </div>
      </div>

      <div className={styles.faderRow}>
        <input
          aria-label={t('mixer.faderAria', { name: channel.name })}
          className={styles.fader}
          id={`mixer-fader-${channel.soundId}`}
          max={100}
          min={0}
          name={`fader-${channel.soundId}`}
          style={{ '--fill': `${level}%` } as CSSProperties}
          type="range"
          value={level}
          onChange={event =>
            onSlide(channel.soundId, Number(event.target.value))
          }
        />
        <span className={cn(styles.faderVal, 'mono')}>{level}%</span>
      </div>
    </div>
  );
});

function MixerPanelInner() {
  const { t, locale } = useT();
  const showSnackbar = useSnackbar();
  const sounds = useSoundStore(state => state.sounds);
  const audibleCount = useAudibleCount();
  const isPlaying = useIsPlaying();
  const [rackIds, setRackIds] = useState<Array<string>>(() =>
    orderedSoundIds(useSoundStore.getState().sounds),
  );
  const [baseSceneId, setBaseSceneId] = useState<ClassicSceneId | null>(null);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const previousSelected = useRef<Set<string> | null>(null);

  // Keep the visible track rack in sync with the sound store while letting
  // switched-off cards stay in place. Wholesale changes (loading a scene or
  // preset, external updates) rebuild the rack from the loudest sound down;
  // single toggles only append the newly added track at the end.
  useEffect(() => {
    const selected = selectedSoundIds(sounds);
    const ordered = orderedSoundIds(sounds);
    const nextSet = new Set(selected);
    const previous = previousSelected.current;
    previousSelected.current = nextSet;

    setRackIds(current => {
      if (selected.length === 0) return current.length === 0 ? current : [];

      if (!previous) return sameIds(ordered, current) ? current : ordered;

      let changes = 0;
      for (const id of selected) if (!previous.has(id)) changes += 1;
      for (const id of previous) if (!nextSet.has(id)) changes += 1;

      if (changes > 1) {
        return sameIds(ordered, current) ? current : ordered;
      }

      let next = current;
      for (const id of selected) {
        if (!previous.has(id) && !next.includes(id)) next = [...next, id];
      }

      return sameIds(next, current) ? current : next;
    });
  }, [sounds]);

  const activeSceneId = detectClassicSceneId(sounds);
  const activeScene = activeSceneId ? sceneById(activeSceneId) : undefined;
  const activePresetId = detectPresetId(sounds);
  const activePreset = activePresetId ? presetById(activePresetId) : undefined;
  const baseScene = baseSceneId ? sceneById(baseSceneId) : undefined;
  const liveLayers = useMemo(() => mixLayers(sounds), [sounds]);
  const isEmpty = audibleCount === 0;

  // A loaded preset supersedes the scene it may have been tweaked from.
  useEffect(() => {
    if (activePresetId && baseSceneId) setBaseSceneId(null);
  }, [activePresetId, baseSceneId]);

  // An empty mix no longer belongs to a base scene.
  useEffect(() => {
    if (audibleCount === 0 && baseSceneId) setBaseSceneId(null);
  }, [audibleCount, baseSceneId]);

  const channels = useMemo<Array<ChannelView>>(
    () =>
      rackIds.map(soundId => {
        const info = SOUND_BY_ID.get(soundId);
        const name = soundLabel(locale, soundId, info?.label ?? soundId);

        return {
          icon: info?.icon ?? null,
          key: soundId,
          meta: info
            ? `${info.label.toUpperCase()} · ${categoryLabel(locale, info.categoryId)}`
            : soundId.toUpperCase(),
          name,
          soundId,
        };
      }),
    [locale, rackIds],
  );

  const loadScene = useCallback(
    (scene: ClassicScene) => {
      const store = useSoundStore.getState();

      if (store.locked) return;

      const snapshot = sceneSnapshot(scene);
      if (!snapshot) return;

      store.applyMix(snapshot, true);
      store.play();
      setBaseSceneId(scene.id);
      showSnackbar(t('mixer.toastScene', { name: t(scene.nameKey) }), 2200);
    },
    [showSnackbar, t],
  );

  const clearAll = useCallback(() => {
    const store = useSoundStore.getState();

    if (store.locked) return;

    // unselectAll replaces the sounds map immutably and turns playback off,
    // so tracks, dock, pill, HUD and hero CTA all reset together.
    store.unselectAll();
    setRackIds([]);
    setBaseSceneId(null);
    setPaletteOpen(false);
    showSnackbar(t('mixer.toastClear'));
  }, [showSnackbar, t]);

  const toggleTrack = useCallback((soundId: string) => {
    const store = useSoundStore.getState();

    if (store.locked) return;

    const state = store.sounds[soundId];

    if (state?.isSelected) {
      store.unselect(soundId);
      return;
    }

    if (!state || state.volume <= 0.02) {
      store.setVolume(soundId, DEFAULT_TRACK_VOL / 100);
    }

    store.select(soundId);
  }, []);

  const slideTrack = useCallback((soundId: string, value: number) => {
    const store = useSoundStore.getState();

    if (store.locked) return;

    if (value <= 0) {
      store.setVolume(soundId, 0);
      if (store.sounds[soundId]?.isSelected) store.unselect(soundId);
      return;
    }

    store.setVolume(soundId, value / 100);
    if (!store.sounds[soundId]?.isSelected) store.select(soundId);
  }, []);

  const removeTrack = useCallback((soundId: string) => {
    const store = useSoundStore.getState();

    if (store.locked) return;

    if (store.sounds[soundId]?.isSelected) store.unselect(soundId);
    setRackIds(current => current.filter(id => id !== soundId));
  }, []);

  const infoTitle = activeScene
    ? t(activeScene.nameKey)
    : activePreset
      ? t(activePreset.nameKey)
      : t('mixer.customTitle');

  const infoDesc = activeScene
    ? t(activeScene.descriptionKey)
    : activePreset
      ? t(activePreset.descriptionKey)
      : baseScene
        ? t('mixer.customBasedOn', { name: t(baseScene.nameKey) })
        : t('mixer.customDesc');

  return (
    <Container className={styles.panel}>
      <div className={styles.toolbar}>
        <div className={styles.heading}>
          <h2 className={styles.title}>{t('mixer.title')}</h2>
          <p className={styles.subtitle}>{t('mixer.subtitle')}</p>
        </div>
        <div className={styles.toolbarActions}>
          <button
            aria-label={t('mixer.addTrack')}
            className={styles.addBtn}
            data-add-track="true"
            type="button"
            onClick={() => setPaletteOpen(true)}
          >
            <svg
              aria-hidden="true"
              fill="none"
              height="14"
              stroke="currentColor"
              strokeLinecap="round"
              strokeWidth="2"
              viewBox="0 0 24 24"
              width="14"
            >
              <path d="M12 5v14M5 12h14" />
            </svg>
            <span>{t('mixer.addTrack')}</span>
          </button>
          <button
            aria-label={t('mixer.savePreset')}
            className={styles.saveBtn}
            data-save-preset="toolbar"
            disabled={isEmpty}
            title={t('mixer.savePreset')}
            type="button"
            onClick={() => dispatch(OPEN_PRESETS)}
          >
            <LuSave aria-hidden="true" />
            <span>{t('mixer.savePreset')}</span>
          </button>
          <button
            aria-label={t('mixer.clearAria')}
            className={styles.clearBtn}
            data-clear-button="true"
            disabled={isEmpty}
            type="button"
            onClick={clearAll}
          >
            <svg
              aria-hidden="true"
              fill="none"
              height="14"
              stroke="currentColor"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="1.9"
              viewBox="0 0 24 24"
              width="14"
            >
              <path d="M4 7h16" />
              <path d="M9 7V5h6v2" />
              <path d="M6.5 7l.9 12h9.2l.9-12" />
              <path d="M10 11v5M14 11v5" />
            </svg>
            <span>{t('mixer.clear')}</span>
          </button>
        </div>
      </div>

      <section aria-labelledby="mixer-scenes-title" className={styles.scenes}>
        <div className={styles.scenesHead}>
          <h3 className={styles.scenesTitle} id="mixer-scenes-title">
            {t('mixer.scenesTitle')}
          </h3>
          <p className={styles.scenesHint}>{t('mixer.scenesHint')}</p>
        </div>

        <div className={styles.sceneGroups}>
          {SCENE_FAMILIES.map(family => {
            const scenes = CLASSIC_SCENES.filter(
              scene => scene.family === family,
            );

            return (
              <div className={styles.sceneGroup} key={family}>
                <div className={styles.groupLabel}>
                  <span className={styles.groupName}>
                    {t(
                      family === 'nature'
                        ? 'mixer.familyNature'
                        : 'mixer.familyHuman',
                    )}
                  </span>
                  <span className={cn(styles.groupCount, 'mono')}>
                    {String(scenes.length).padStart(2, '0')}
                  </span>
                </div>
                <div className={styles.sceneGrid}>
                  {scenes.map(scene => {
                    const layers = sceneLayers(scene);
                    const lead = SOUND_BY_ID.get(layers[0]?.soundId ?? '');
                    const selected = activeSceneId === scene.id;

                    return (
                      <button
                        aria-pressed={selected}
                        className={cn(
                          styles.sceneCard,
                          selected && styles.sceneCardActive,
                        )}
                        data-playing={selected && isPlaying ? 'true' : 'false'}
                        data-scene={scene.id}
                        data-state={
                          selected ? (isPlaying ? 'playing' : 'loaded') : 'idle'
                        }
                        key={scene.id}
                        title={t(scene.descriptionKey)}
                        type="button"
                        onClick={() => loadScene(scene)}
                      >
                        <span className={styles.sceneTop}>
                          <span aria-hidden="true" className={styles.sceneIcon}>
                            {lead?.icon}
                          </span>
                          <span className={cn(styles.sceneCount, 'mono')}>
                            {t('mixer.sceneTracks', { count: layers.length })}
                          </span>
                        </span>
                        <span className={styles.sceneNameRow}>
                          <span className={styles.sceneName}>
                            {t(scene.nameKey)}
                          </span>
                          {selected && (
                            <span
                              aria-hidden="true"
                              className={styles.sceneDot}
                            />
                          )}
                        </span>
                        <span className={styles.sceneDesc}>
                          {t(scene.descriptionKey)}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {!isEmpty && (
        <div
          className={cn(
            styles.mixInfo,
            activeScene && styles.mixInfoScene,
            activePreset && styles.mixInfoPreset,
            !activeScene && !activePreset && styles.mixInfoCustom,
          )}
          data-active-preset={activePresetId ?? 'custom'}
          data-active-scene={activeSceneId ?? 'custom'}
          data-mix-info="true"
        >
          <div className={styles.mixInfoHead}>
            {(activeScene || activePreset) && (
              <span className={cn(styles.mixInfoEyebrow, 'mono')}>
                {activeScene
                  ? t('mixer.infoScene')
                  : `${t('mixer.infoPreset')} · ${activePreset?.code}`}
              </span>
            )}
            <span className={styles.mixInfoTitle}>{infoTitle}</span>
            {activeScene && (
              <span className={styles.mixInfoTags}>
                <span className={styles.mixInfoTag}>
                  {t(
                    activeScene.family === 'nature'
                      ? 'mixer.familyNature'
                      : 'mixer.familyHuman',
                  )}
                </span>
              </span>
            )}
            {activePreset && (
              <span className={styles.mixInfoTags}>
                {activePreset.tagKeys.map(key => (
                  <span className={styles.mixInfoTag} key={key}>
                    {t(key)}
                  </span>
                ))}
              </span>
            )}
            <span className={cn(styles.mixInfoCount, 'mono')}>
              {t('mixer.layersCount', { count: liveLayers.length })}
            </span>
            <span className={styles.mixInfoDesc}>{infoDesc}</span>
            {!activeScene && !activePreset && baseScene && (
              <>
                <button
                  aria-label={t('mixer.savePreset')}
                  className={cn(styles.restoreBtn, styles.restoreSave)}
                  data-save-preset="mix-info"
                  title={t('mixer.savePreset')}
                  type="button"
                  onClick={() => dispatch(OPEN_PRESETS)}
                >
                  <LuSave aria-hidden="true" />
                  {t('mixer.savePreset')}
                </button>
                <button
                  className={cn(styles.restoreBtn, styles.restoreScene)}
                  data-restore-scene="true"
                  type="button"
                  onClick={() => loadScene(baseScene)}
                >
                  {t('mixer.restoreScene')} · {t(baseScene.nameKey)}
                </button>
              </>
            )}
          </div>

          <div className={styles.mixInfoLayers}>
            {liveLayers.map(layer => {
              const info = SOUND_BY_ID.get(layer.soundId);

              return (
                <span className={styles.layerChip} key={layer.soundId}>
                  <span className={styles.layerChipName}>
                    {soundLabel(
                      locale,
                      layer.soundId,
                      info?.label ?? layer.soundId,
                    )}
                  </span>
                  <span className={cn(styles.layerChipPct, 'mono')}>
                    {layer.percent}%
                  </span>
                </span>
              );
            })}
          </div>
        </div>
      )}

      <div
        aria-label={t('mixer.tracksAria')}
        className={styles.channels}
        role="group"
      >
        {channels.length === 0 ? (
          <div className={styles.emptyRack}>
            <span aria-hidden="true" className={styles.emptyIcon}>
              <svg
                aria-hidden="true"
                fill="none"
                height="20"
                stroke="currentColor"
                strokeLinecap="round"
                strokeWidth="2"
                viewBox="0 0 24 24"
                width="20"
              >
                <path d="M4 12v1M8 9v7M12 5v14M16 8v9M20 11v3" />
              </svg>
            </span>
            <div className={styles.emptyTitle}>{t('mixer.emptyTitle')}</div>
            <p className={styles.emptyDesc}>{t('mixer.emptyDesc')}</p>
            <button
              className={styles.emptyBtn}
              data-empty-add="true"
              type="button"
              onClick={() => setPaletteOpen(true)}
            >
              <svg
                aria-hidden="true"
                fill="none"
                height="13"
                stroke="currentColor"
                strokeLinecap="round"
                strokeWidth="2"
                viewBox="0 0 24 24"
                width="13"
              >
                <path d="M12 5v14M5 12h14" />
              </svg>
              <span>{t('mixer.emptyAction')}</span>
            </button>
          </div>
        ) : (
          channels.map(channel => (
            <ChannelCard
              channel={channel}
              key={channel.key}
              level={effectiveChannelLevel(sounds[channel.soundId])}
              onRemove={removeTrack}
              onSlide={slideTrack}
              onToggle={toggleTrack}
            />
          ))
        )}
      </div>

      {paletteOpen && (
        <TrackPalette
          onClose={() => setPaletteOpen(false)}
          onToggle={toggleTrack}
          soundsState={sounds}
        />
      )}
    </Container>
  );
}

interface MixerPanelProps {
  locale?: Locale;
}

export function MixerPanel({ locale = 'zh-CN' }: MixerPanelProps) {
  return (
    <LocaleProvider locale={locale}>
      <SnackbarProvider>
        <MixerPanelInner />
      </SnackbarProvider>
    </LocaleProvider>
  );
}
