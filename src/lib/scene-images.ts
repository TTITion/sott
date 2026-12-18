import type { ClassicSceneId, PresetId } from '@/lib/scenes';

export interface SceneImage {
  height: number;
  /** Responsive candidates, widest last. */
  sizes?: string;
  src: string;
  srcSet: string;
  width: number;
}

const CANDIDATE_WIDTHS = [960, 1440, 1920] as const;

/**
 * Builds the standard responsive entry for `/images/<name>-{960,1440,1920}.webp`
 * (16:9, 1536x864 intrinsic ratio used by the hero stage).
 */
export function responsiveSceneImage(base: string): SceneImage {
  return {
    height: 864,
    src: `${base}-1440.webp`,
    srcSet: CANDIDATE_WIDTHS.map(
      width => `${base}-${width}.webp ${width}w`,
    ).join(', '),
    width: 1536,
  };
}

export const DEFAULT_SCENE_IMAGE: SceneImage = responsiveSceneImage(
  '/images/hero-rainzen',
);

/**
 * Artwork shown in the hero stage, keyed by preset / classic scene id.
 *
 * To add scene-specific art later: drop `<name>-960.webp`,
 * `<name>-1440.webp` and `<name>-1920.webp` into `public/images/`, then
 * register it here, e.g.
 *
 *   rainy_study: responsiveSceneImage('/images/rainy-study'),
 *
 * Unregistered scenes (and custom mixes) fall back to the default veranda art.
 */
export const PRESET_IMAGES: Partial<Record<PresetId, SceneImage>> = {};

export const SCENE_IMAGES: Partial<Record<ClassicSceneId, SceneImage>> = {};

/** Picks the artwork for the current mix: preset art, then scene art, then default. */
export function resolveSceneImage(
  presetId: PresetId | null,
  sceneId: ClassicSceneId | null,
): SceneImage {
  if (presetId && PRESET_IMAGES[presetId]) return PRESET_IMAGES[presetId];
  if (sceneId && SCENE_IMAGES[sceneId]) return SCENE_IMAGES[sceneId];
  return DEFAULT_SCENE_IMAGE;
}
