import type { ReactNode } from 'react';

import { sounds as catalog } from '@/data/sounds';
import type { MessageKey } from '@/i18n';
import { legacyVolumesToSnapshot, type MixSnapshot } from '@/lib/mix';

export type PresetId =
  | 'rainy_study'
  | 'city_rain'
  | 'night_train'
  | 'temple_rain'
  | 'creek_camp'
  | 'forest_dawn';

export interface ScenePreset {
  id: PresetId;
  code: string;
  nameKey: MessageKey;
  descriptionKey: MessageKey;
  tagKeys: [MessageKey, MessageKey];
  /** soundId -> volume percent (1–100). Any catalog sound is allowed. */
  levels: Record<string, number>;
}

/**
 * Six curated, finished mixes shown on the overview. SC-01…SC-04 follow the
 * same recipe as SC-05 / SC-06: each one is a vivid place or moment built
 * from several catalog sounds, spanning natural elements and everyday human
 * settings (home study, city street, night train, temple, camp, forest).
 */
export const SCENE_PRESETS: ReadonlyArray<ScenePreset> = [
  {
    code: 'SC-01',
    descriptionKey: 'mixer.presets.rainyStudyDesc',
    id: 'rainy_study',
    levels: {
      'rain-on-window': 50,
      'light-rain': 30,
      clock: 26,
      paper: 30,
      'wind-in-trees': 18,
    },
    nameKey: 'mixer.presets.rainyStudy',
    tagKeys: ['mixer.tags.reading', 'mixer.tags.night'],
  },
  {
    code: 'SC-02',
    descriptionKey: 'mixer.presets.cityRainDesc',
    id: 'city_rain',
    levels: {
      'rain-on-umbrella': 34,
      'busy-street': 26,
      traffic: 22,
      crowd: 20,
      thunder: 18,
    },
    nameKey: 'mixer.presets.cityRain',
    tagKeys: ['mixer.tags.city', 'mixer.tags.night'],
  },
  {
    code: 'SC-03',
    descriptionKey: 'mixer.presets.nightTrainDesc',
    id: 'night_train',
    levels: {
      'inside-a-train': 44,
      train: 28,
      'rain-on-window': 34,
      paper: 22,
    },
    nameKey: 'mixer.presets.nightTrain',
    tagKeys: ['mixer.tags.journey', 'mixer.tags.unwind'],
  },
  {
    code: 'SC-04',
    descriptionKey: 'mixer.presets.templeRainDesc',
    id: 'temple_rain',
    levels: {
      temple: 32,
      'rain-on-leaves': 46,
      'wind-chimes': 28,
      'singing-bowl': 24,
      droplets: 24,
    },
    nameKey: 'mixer.presets.templeRain',
    tagKeys: ['mixer.tags.meditation', 'mixer.tags.zen'],
  },
  {
    code: 'SC-05',
    descriptionKey: 'mixer.presets.creekCampDesc',
    id: 'creek_camp',
    levels: {
      'wind-in-trees': 30,
      campfire: 46,
      crickets: 38,
      river: 48,
    },
    nameKey: 'mixer.presets.creekCamp',
    tagKeys: ['mixer.tags.camp', 'mixer.tags.unwind'],
  },
  {
    code: 'SC-06',
    descriptionKey: 'mixer.presets.forestDawnDesc',
    id: 'forest_dawn',
    levels: {
      'light-rain': 30,
      'wind-in-trees': 28,
      birds: 46,
      river: 40,
    },
    nameKey: 'mixer.presets.forestDawn',
    tagKeys: ['mixer.tags.morning', 'mixer.tags.refresh'],
  },
];

/** The overview tab lists every preset so each mix is visible at a glance. */
export const OVERVIEW_PRESETS = SCENE_PRESETS;

export const DEFAULT_PRESET = SCENE_PRESETS[0];

export type ClassicSceneId =
  | 'forest_shower'
  | 'ocean_tide'
  | 'summer_crickets'
  | 'mountain_stream'
  | 'rainy_window'
  | 'library_noon'
  | 'late_office'
  | 'cafe_rain';

export type SceneFamily = 'nature' | 'human';

export interface ClassicScene {
  id: ClassicSceneId;
  family: SceneFamily;
  nameKey: MessageKey;
  descriptionKey: MessageKey;
  /** soundId -> volume percent (1–100). */
  levels: Record<string, number>;
}

/**
 * Classic scenes power the mixer: each one is a familiar setting used as a
 * starting point. Loading a scene turns every layer into an editable track
 * that can be toggled, balanced, removed or extended with any other sound.
 */
export const CLASSIC_SCENES: ReadonlyArray<ClassicScene> = [
  {
    descriptionKey: 'mixer.scenes.forestShowerDesc',
    family: 'nature',
    id: 'forest_shower',
    levels: {
      'rain-on-leaves': 58,
      'heavy-rain': 34,
      'wind-in-trees': 30,
      river: 26,
      thunder: 20,
    },
    nameKey: 'mixer.scenes.forestShower',
  },
  {
    descriptionKey: 'mixer.scenes.oceanTideDesc',
    family: 'nature',
    id: 'ocean_tide',
    levels: {
      waves: 58,
      wind: 32,
      seagulls: 26,
      sailboat: 18,
    },
    nameKey: 'mixer.scenes.oceanTide',
  },
  {
    descriptionKey: 'mixer.scenes.summerCricketsDesc',
    family: 'nature',
    id: 'summer_crickets',
    levels: {
      crickets: 46,
      frog: 28,
      'wind-in-trees': 26,
      'night-village': 22,
    },
    nameKey: 'mixer.scenes.summerCrickets',
  },
  {
    descriptionKey: 'mixer.scenes.mountainStreamDesc',
    family: 'nature',
    id: 'mountain_stream',
    levels: {
      river: 48,
      waterfall: 34,
      birds: 26,
      'wind-in-trees': 28,
    },
    nameKey: 'mixer.scenes.mountainStream',
  },
  {
    descriptionKey: 'mixer.scenes.rainyWindowDesc',
    family: 'human',
    id: 'rainy_window',
    levels: {
      'rain-on-window': 48,
      'light-rain': 26,
      clock: 24,
      'cat-purring': 26,
    },
    nameKey: 'mixer.scenes.rainyWindow',
  },
  {
    descriptionKey: 'mixer.scenes.libraryNoonDesc',
    family: 'human',
    id: 'library_noon',
    levels: {
      library: 40,
      paper: 30,
      clock: 24,
      'rain-on-window': 26,
    },
    nameKey: 'mixer.scenes.libraryNoon',
  },
  {
    descriptionKey: 'mixer.scenes.lateOfficeDesc',
    family: 'human',
    id: 'late_office',
    levels: {
      office: 32,
      keyboard: 36,
      paper: 22,
      clock: 20,
    },
    nameKey: 'mixer.scenes.lateOffice',
  },
  {
    descriptionKey: 'mixer.scenes.cafeRainDesc',
    family: 'human',
    id: 'cafe_rain',
    levels: {
      cafe: 44,
      'rain-on-window': 30,
      keyboard: 26,
      paper: 20,
    },
    nameKey: 'mixer.scenes.cafeRain',
  },
];

export interface CatalogSoundInfo {
  categoryId: string;
  icon: ReactNode;
  id: string;
  label: string;
  src: string;
}

/** Flat catalog in display order, used by the library and quick lookups. */
export const ALL_SOUNDS: ReadonlyArray<CatalogSoundInfo> =
  catalog.categories.flatMap(category =>
    category.sounds.map(sound => ({
      categoryId: category.id,
      icon: sound.icon,
      id: sound.id,
      label: sound.label,
      src: sound.src,
    })),
  );

export const SOUND_BY_ID: ReadonlyMap<string, CatalogSoundInfo> = new Map(
  ALL_SOUNDS.map(sound => [sound.id, sound]),
);

export const SOUND_ORDER: ReadonlyMap<string, number> = new Map(
  ALL_SOUNDS.map((sound, index) => [sound.id, index]),
);

export interface MixLayer {
  percent: number;
  soundId: string;
}

function levelsToLayers(levels: Record<string, number>): Array<MixLayer> {
  return Object.entries(levels)
    .filter(([soundId, percent]) => percent > 0 && SOUND_BY_ID.has(soundId))
    .map(([soundId, percent]) => ({ percent, soundId }))
    .sort((a, b) => b.percent - a.percent);
}

/** Layers of a preset sorted from loudest to quietest, ignoring silence. */
export function presetLayers(preset: ScenePreset): Array<MixLayer> {
  return levelsToLayers(preset.levels);
}

/** Layers of a classic scene sorted from loudest to quietest. */
export function sceneLayers(scene: ClassicScene): Array<MixLayer> {
  return levelsToLayers(scene.levels);
}

/** Layers of a live `sounds` map sorted from loudest to quietest. */
export function mixLayers(
  sounds: Record<string, { isSelected: boolean; volume: number }>,
): Array<MixLayer> {
  return Object.entries(sounds)
    .filter(
      ([soundId, state]) =>
        state.isSelected && state.volume > 0 && SOUND_BY_ID.has(soundId),
    )
    .map(([soundId, state]) => ({
      percent: Math.round(state.volume * 100),
      soundId,
    }))
    .sort((a, b) => b.percent - a.percent);
}

export function snapshotFromVolumes(
  levels: Record<string, number>,
): MixSnapshot | null {
  const volumes: Record<string, number> = {};

  for (const [soundId, level] of Object.entries(levels)) {
    if (level > 0 && SOUND_BY_ID.has(soundId)) volumes[soundId] = level / 100;
  }

  return legacyVolumesToSnapshot(volumes);
}

export function presetSnapshot(preset: ScenePreset): MixSnapshot | null {
  return snapshotFromVolumes(preset.levels);
}

export function sceneSnapshot(scene: ClassicScene): MixSnapshot | null {
  return snapshotFromVolumes(scene.levels);
}

export function presetById(id: PresetId): ScenePreset | undefined {
  return SCENE_PRESETS.find(preset => preset.id === id);
}

export function sceneById(id: ClassicSceneId): ClassicScene | undefined {
  return CLASSIC_SCENES.find(scene => scene.id === id);
}

interface SoundStateLike {
  isSelected: boolean;
  volume: number;
}

interface LevelCollection<T extends string> {
  id: T;
  levels: Record<string, number>;
}

function detectExactId<T extends string>(
  collection: ReadonlyArray<LevelCollection<T>>,
  sounds: Record<string, SoundStateLike>,
): T | null {
  const audible = Object.entries(sounds).filter(
    ([, state]) => state.isSelected && state.volume > 0,
  );

  if (audible.length === 0) return null;

  for (const item of collection) {
    const layers = levelsToLayers(item.levels);

    if (layers.length !== audible.length) continue;

    const matches = layers.every(layer => {
      const state = sounds[layer.soundId];

      if (!state?.isSelected || state.volume <= 0) return false;

      return Math.abs(state.volume - layer.percent / 100) < 0.006;
    });

    if (matches) return item.id;
  }

  return null;
}

/**
 * Returns the preset that exactly matches the current audible selection, or
 * null when the mix has been customized (or includes extra sounds).
 */
export function detectPresetId(
  sounds: Record<string, SoundStateLike>,
): PresetId | null {
  return detectExactId<PresetId>(SCENE_PRESETS, sounds);
}

/**
 * Returns the classic scene that exactly matches the current audible
 * selection, or null when the tracks have been edited.
 */
export function detectClassicSceneId(
  sounds: Record<string, SoundStateLike>,
): ClassicSceneId | null {
  return detectExactId<ClassicSceneId>(CLASSIC_SCENES, sounds);
}

/** Percent (0–100, rounded) for a selected sound, or 0 when it is off. */
export function effectiveChannelLevel(
  state: SoundStateLike | undefined,
): number {
  if (!state?.isSelected) return 0;
  return Math.round(state.volume * 100);
}
