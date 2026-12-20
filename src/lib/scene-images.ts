import type { PresetId } from '@/lib/scenes';

/** Two artwork skins: Japanese manga illustration (default) and 3D clay diorama. */
export type ArtStyle = 'manga' | 'clay';

export const ART_STYLES: ReadonlyArray<ArtStyle> = ['manga', 'clay'];
export const DEFAULT_ART_STYLE: ArtStyle = 'manga';

export const ART_STYLE_STORAGE_KEY = 'rainzen-art-style';
export const ART_STYLE_EVENT = 'artstylechange';

export type HeroArtKey =
  | 'default'
  | 'custom'
  | 'rainy-study'
  | 'city-rain'
  | 'night-train'
  | 'temple-rain'
  | 'creek-camp'
  | 'forest-dawn';

export interface SceneImage {
  /** Per-skin responsive URLs (960w / 1440w WebP). */
  art: Record<ArtStyle, { large: string; small: string }>;
  height: number;
  key: HeroArtKey;
  /** Default-skin 1440w URL (used as a fallback / metadata image). */
  src: string;
  width: number;
}

export const SCENE_IMAGE_WIDTH = 1440;
export const SCENE_IMAGE_HEIGHT = 810;

/**
 * Builds the artwork entry for `/images/hero/<skin>/<key>-{960,1440}.webp`
 * (16:9, exported from `assets/hero-art/` by `pnpm hero:art`).
 */
export function sceneImage(key: HeroArtKey): SceneImage {
  const url = (style: ArtStyle, width: 960 | 1440) =>
    `/images/hero/${style}/${key}-${width}.webp`;

  return {
    art: {
      clay: { large: url('clay', 1440), small: url('clay', 960) },
      manga: { large: url('manga', 1440), small: url('manga', 960) },
    },
    height: SCENE_IMAGE_HEIGHT,
    key,
    src: url(DEFAULT_ART_STYLE, 1440),
    width: SCENE_IMAGE_WIDTH,
  };
}

/** Shown for the empty mix, classic scenes and the untouched default preset. */
export const DEFAULT_SCENE_IMAGE: SceneImage = sceneImage('default');

/** Shown for custom mixes and user-saved schemes. */
export const CUSTOM_SCENE_IMAGE: SceneImage = sceneImage('custom');

/** Artwork for each of the six quick-scene presets. */
export const PRESET_IMAGES: Record<PresetId, SceneImage> = {
  city_rain: sceneImage('city-rain'),
  creek_camp: sceneImage('creek-camp'),
  forest_dawn: sceneImage('forest-dawn'),
  night_train: sceneImage('night-train'),
  rainy_study: sceneImage('rainy-study'),
  temple_rain: sceneImage('temple-rain'),
};

/** Picks the artwork for the active scene / mix state (see resolveHeroScene). */
export function resolveSceneImage(
  kind: 'custom' | 'default' | 'empty' | 'preset' | 'saved' | 'scene',
  presetId: PresetId | null,
  chosenPreset: PresetId | null,
): SceneImage {
  if (kind === 'preset' && presetId) {
    if (presetId === 'rainy_study' && chosenPreset !== 'rainy_study') {
      return DEFAULT_SCENE_IMAGE;
    }
    return PRESET_IMAGES[presetId];
  }
  if (kind === 'custom' || kind === 'saved') return CUSTOM_SCENE_IMAGE;
  return DEFAULT_SCENE_IMAGE;
}

/** Maps a preset to the CSS variable names carrying its artwork URLs. */
export function sceneArtStyleVars(image: SceneImage): Record<string, string> {
  return {
    '--art-clay-1440': `url("${image.art.clay.large}")`,
    '--art-clay-960': `url("${image.art.clay.small}")`,
    '--art-manga-1440': `url("${image.art.manga.large}")`,
    '--art-manga-960': `url("${image.art.manga.small}")`,
  };
}
