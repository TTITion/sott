import type { MessageKey } from '@/i18n';
import {
  CUSTOM_SCENE_IMAGE,
  DEFAULT_SCENE_IMAGE,
  type SceneImage,
  resolveSceneImage,
} from '@/lib/scene-images';
import type { MixKind } from '@/lib/mix-identity';
import type { ClassicSceneId, PresetId } from '@/lib/scenes';

/** Hero copy (two title lines, optional intro paragraph, artwork alt text). */
export interface SceneCopy {
  /** `null` hides the paragraph; otherwise the caption shown under the title. */
  descriptionKey: MessageKey | null;
  imageAltKey: MessageKey;
  titleLine1Key: MessageKey;
  titleLine2Key: MessageKey;
}

/** Default hero copy — untouched default preset, empty mix and classic scenes. */
export const DEFAULT_SCENE_COPY: SceneCopy = {
  descriptionKey: 'hero.description',
  imageAltKey: 'hero.imageAlt',
  titleLine1Key: 'hero.titleLine1',
  titleLine2Key: 'hero.titleLine2',
};

/** Custom mixes and saved schemes: "随心混响 / 自在听雨" + existing custom caption. */
export const CUSTOM_SCENE_COPY: SceneCopy = {
  descriptionKey: 'mixer.customDesc',
  imageAltKey: 'hero.custom.imageAlt',
  titleLine1Key: 'hero.custom.titleLine1',
  titleLine2Key: 'hero.custom.titleLine2',
};

/** Short two-line titles for the six quick-scene presets + existing captions. */
export const PRESET_COPY: Record<PresetId, SceneCopy> = {
  city_rain: {
    descriptionKey: 'mixer.presets.cityRainDesc',
    imageAltKey: 'hero.scenes.cityRain.imageAlt',
    titleLine1Key: 'hero.scenes.cityRain.titleLine1',
    titleLine2Key: 'hero.scenes.cityRain.titleLine2',
  },
  creek_camp: {
    descriptionKey: 'mixer.presets.creekCampDesc',
    imageAltKey: 'hero.scenes.creekCamp.imageAlt',
    titleLine1Key: 'hero.scenes.creekCamp.titleLine1',
    titleLine2Key: 'hero.scenes.creekCamp.titleLine2',
  },
  forest_dawn: {
    descriptionKey: 'mixer.presets.forestDawnDesc',
    imageAltKey: 'hero.scenes.forestDawn.imageAlt',
    titleLine1Key: 'hero.scenes.forestDawn.titleLine1',
    titleLine2Key: 'hero.scenes.forestDawn.titleLine2',
  },
  night_train: {
    descriptionKey: 'mixer.presets.nightTrainDesc',
    imageAltKey: 'hero.scenes.nightTrain.imageAlt',
    titleLine1Key: 'hero.scenes.nightTrain.titleLine1',
    titleLine2Key: 'hero.scenes.nightTrain.titleLine2',
  },
  rainy_study: {
    descriptionKey: 'mixer.presets.rainyStudyDesc',
    imageAltKey: 'hero.scenes.rainyStudy.imageAlt',
    titleLine1Key: 'hero.scenes.rainyStudy.titleLine1',
    titleLine2Key: 'hero.scenes.rainyStudy.titleLine2',
  },
  temple_rain: {
    descriptionKey: 'mixer.presets.templeRainDesc',
    imageAltKey: 'hero.scenes.templeRain.imageAlt',
    titleLine1Key: 'hero.scenes.templeRain.titleLine1',
    titleLine2Key: 'hero.scenes.templeRain.titleLine2',
  },
};

/**
 * Classic mixer scenes keep the default title + default artwork, but reuse
 * their existing scene description as the caption.
 */
export const CLASSIC_SCENE_COPY: Record<ClassicSceneId, SceneCopy> = {
  cafe_rain: {
    descriptionKey: 'mixer.scenes.cafeRainDesc',
    imageAltKey: 'hero.imageAlt',
    titleLine1Key: 'hero.titleLine1',
    titleLine2Key: 'hero.titleLine2',
  },
  forest_shower: {
    descriptionKey: 'mixer.scenes.forestShowerDesc',
    imageAltKey: 'hero.imageAlt',
    titleLine1Key: 'hero.titleLine1',
    titleLine2Key: 'hero.titleLine2',
  },
  late_office: {
    descriptionKey: 'mixer.scenes.lateOfficeDesc',
    imageAltKey: 'hero.imageAlt',
    titleLine1Key: 'hero.titleLine1',
    titleLine2Key: 'hero.titleLine2',
  },
  library_noon: {
    descriptionKey: 'mixer.scenes.libraryNoonDesc',
    imageAltKey: 'hero.imageAlt',
    titleLine1Key: 'hero.titleLine1',
    titleLine2Key: 'hero.titleLine2',
  },
  mountain_stream: {
    descriptionKey: 'mixer.scenes.mountainStreamDesc',
    imageAltKey: 'hero.imageAlt',
    titleLine1Key: 'hero.titleLine1',
    titleLine2Key: 'hero.titleLine2',
  },
  ocean_tide: {
    descriptionKey: 'mixer.scenes.oceanTideDesc',
    imageAltKey: 'hero.imageAlt',
    titleLine1Key: 'hero.titleLine1',
    titleLine2Key: 'hero.titleLine2',
  },
  rainy_window: {
    descriptionKey: 'mixer.scenes.rainyWindowDesc',
    imageAltKey: 'hero.imageAlt',
    titleLine1Key: 'hero.titleLine1',
    titleLine2Key: 'hero.titleLine2',
  },
  summer_crickets: {
    descriptionKey: 'mixer.scenes.summerCricketsDesc',
    imageAltKey: 'hero.imageAlt',
    titleLine1Key: 'hero.titleLine1',
    titleLine2Key: 'hero.titleLine2',
  },
};

export interface HeroSceneContent {
  copy: SceneCopy;
  image: SceneImage;
  /** Stable identity of the visible variant, e.g. for `data-scene-key`. */
  variantKey: string;
}

/**
 * Single source of truth for the hero artwork + copy, following the active
 * mix:
 * - quick-scene preset → its own artwork + short title + existing scene
 *   description (`rainy_study` stays on the default artwork until it is
 *   explicitly picked from the quick scenes);
 * - custom mix / saved scheme → custom artwork + "随心混响 / 自在听雨" +
 *   existing custom caption;
 * - empty mix and the untouched default preset → default artwork + default
 *   copy ("云舒雨落 / 静谧自成" + caption matching the ripple-pond art);
 * - classic mixer scene → default artwork + default title + that scene's
 *   existing description.
 */
export function resolveHeroScene(options: {
  chosenPreset: PresetId | null;
  kind: MixKind;
  presetId: PresetId | null;
  sceneId?: ClassicSceneId | null;
}): HeroSceneContent {
  const { chosenPreset, kind, presetId, sceneId = null } = options;
  const image = resolveSceneImage(kind, presetId, chosenPreset);

  if (kind === 'preset' && presetId) {
    if (image === DEFAULT_SCENE_IMAGE) {
      return { copy: DEFAULT_SCENE_COPY, image, variantKey: 'default' };
    }
    return { copy: PRESET_COPY[presetId], image, variantKey: presetId };
  }
  if (kind === 'custom' || kind === 'saved') {
    return {
      copy: CUSTOM_SCENE_COPY,
      image: CUSTOM_SCENE_IMAGE,
      variantKey: 'custom',
    };
  }
  if (kind === 'scene' && sceneId) {
    return {
      copy: CLASSIC_SCENE_COPY[sceneId],
      image: DEFAULT_SCENE_IMAGE,
      variantKey: sceneId,
    };
  }
  return {
    copy: DEFAULT_SCENE_COPY,
    image: DEFAULT_SCENE_IMAGE,
    variantKey: 'default',
  };
}
