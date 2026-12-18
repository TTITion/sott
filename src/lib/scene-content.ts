import type { MessageKey } from '@/i18n';
import type { ClassicSceneId, PresetId } from '@/lib/scenes';

/** Hero copy (two title lines, intro paragraph, artwork alt text). */
export interface SceneCopy {
  descriptionKey: MessageKey;
  imageAltKey: MessageKey;
  titleLine1Key: MessageKey;
  titleLine2Key: MessageKey;
}

/**
 * Per-scene overrides. Any omitted field falls back to the default hero copy
 * in `DEFAULT_SCENE_COPY`.
 */
export type SceneCopyOverride = Partial<SceneCopy>;

/** Default copy shown for custom mixes, empty state and unregistered scenes. */
export const DEFAULT_SCENE_COPY: SceneCopy = {
  descriptionKey: 'hero.description',
  imageAltKey: 'hero.imageAlt',
  titleLine1Key: 'hero.titleLine1',
  titleLine2Key: 'hero.titleLine2',
};

/**
 * Scene-specific hero copy, keyed by preset / classic scene id.
 *
 * To give a scene its own hero text later:
 *   1. add the zh-CN + en strings under `hero.scenes.<id>.*` in `src/i18n/`,
 *   2. register the keys here, e.g.
 *
 *   rainy_study: {
 *     titleLine1Key: 'hero.scenes.rainyStudy.titleLine1',
 *     titleLine2Key: 'hero.scenes.rainyStudy.titleLine2',
 *     descriptionKey: 'hero.scenes.rainyStudy.description',
 *     imageAltKey: 'hero.scenes.rainyStudy.imageAlt',
 *   },
 *
 * Unregistered scenes automatically reuse the default copy.
 */
export const PRESET_COPY: Partial<Record<PresetId, SceneCopyOverride>> = {};

export const SCENE_COPY: Partial<Record<ClassicSceneId, SceneCopyOverride>> =
  {};

/** Picks the hero copy for the current mix: preset copy, then scene copy, then default. */
export function resolveSceneCopy(
  presetId: PresetId | null,
  sceneId: ClassicSceneId | null,
): SceneCopy {
  const override =
    (presetId && PRESET_COPY[presetId]) ||
    (sceneId && SCENE_COPY[sceneId]) ||
    undefined;

  return override ? { ...DEFAULT_SCENE_COPY, ...override } : DEFAULT_SCENE_COPY;
}
