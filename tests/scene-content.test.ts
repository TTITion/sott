import { describe, expect, it } from 'vitest';

import { resolveHeroScene } from '@/lib/scene-content';
import {
  CUSTOM_SCENE_IMAGE,
  DEFAULT_SCENE_IMAGE,
  PRESET_IMAGES,
} from '@/lib/scene-images';

describe('hero scene resolution', () => {
  it('keeps the untouched default preset on the default artwork', () => {
    const scene = resolveHeroScene({
      chosenPreset: null,
      kind: 'preset',
      presetId: 'rainy_study',
    });
    expect(scene.image).toBe(DEFAULT_SCENE_IMAGE);
    expect(scene.variantKey).toBe('default');
    expect(scene.copy.titleLine1Key).toBe('hero.titleLine1');
    expect(scene.copy.descriptionKey).toBe('hero.description');
  });

  it('gives each quick-scene preset its own artwork and short title', () => {
    const scene = resolveHeroScene({
      chosenPreset: 'rainy_study',
      kind: 'preset',
      presetId: 'rainy_study',
    });
    expect(scene.image).toBe(PRESET_IMAGES.rainy_study);
    expect(scene.variantKey).toBe('rainy_study');
    expect(scene.copy.descriptionKey).toBe('mixer.presets.rainyStudyDesc');

    const city = resolveHeroScene({
      chosenPreset: null,
      kind: 'preset',
      presetId: 'city_rain',
    });
    expect(city.image).toBe(PRESET_IMAGES.city_rain);
  });

  it('uses the custom artwork for custom mixes and saved schemes', () => {
    for (const kind of ['custom', 'saved'] as const) {
      const scene = resolveHeroScene({
        chosenPreset: null,
        kind,
        presetId: null,
      });
      expect(scene.image).toBe(CUSTOM_SCENE_IMAGE);
      expect(scene.copy.titleLine1Key).toBe('hero.custom.titleLine1');
      expect(scene.copy.titleLine2Key).toBe('hero.custom.titleLine2');
      expect(scene.copy.descriptionKey).toBe('mixer.customDesc');
    }
  });

  it('falls back to the default artwork for empty and classic scenes', () => {
    const empty = resolveHeroScene({
      chosenPreset: 'rainy_study',
      kind: 'empty',
      presetId: null,
    });
    expect(empty.image).toBe(DEFAULT_SCENE_IMAGE);
    expect(empty.copy.titleLine1Key).toBe('hero.titleLine1');
    expect(empty.copy.descriptionKey).toBe('hero.description');
  });

  it('keeps the default title but uses the classic scene description', () => {
    const scene = resolveHeroScene({
      chosenPreset: null,
      kind: 'scene',
      presetId: null,
      sceneId: 'ocean_tide',
    });
    expect(scene.image).toBe(DEFAULT_SCENE_IMAGE);
    expect(scene.variantKey).toBe('ocean_tide');
    expect(scene.copy.titleLine1Key).toBe('hero.titleLine1');
    expect(scene.copy.descriptionKey).toBe('mixer.scenes.oceanTideDesc');
  });

  it('exposes 960/1440 webp URLs for both skins', () => {
    expect(DEFAULT_SCENE_IMAGE.art.manga.large).toBe(
      '/images/hero/manga/default-1440.webp',
    );
    expect(PRESET_IMAGES.temple_rain.art.clay.small).toBe(
      '/images/hero/clay/temple-rain-960.webp',
    );
    expect(CUSTOM_SCENE_IMAGE.art.manga.small).toBe(
      '/images/hero/manga/custom-960.webp',
    );
  });
});
