import { describe, expect, it } from 'vitest';

import {
  identifyMix,
  mixMatchesSnapshot,
  truncateHudLabel,
} from '@/lib/mix-identity';
import { CLASSIC_SCENES, SCENE_PRESETS, sceneSnapshot } from '@/lib/scenes';

function soundsFromLevels(levels: Record<string, number>) {
  const sounds: Record<
    string,
    { isOscillating: boolean; isSelected: boolean; volume: number }
  > = {};

  for (const [soundId, percent] of Object.entries(levels)) {
    sounds[soundId] = {
      isOscillating: false,
      isSelected: true,
      volume: percent / 100,
    };
  }

  return sounds;
}

describe('identifyMix', () => {
  it('reports an empty mix when nothing is audible', () => {
    expect(identifyMix({})).toEqual({
      kind: 'empty',
      presetId: null,
      sceneId: null,
    });
  });

  it('recognises built-in presets', () => {
    const preset = SCENE_PRESETS[1];
    expect(identifyMix(soundsFromLevels(preset.levels))).toEqual({
      kind: 'preset',
      presetId: preset.id,
      sceneId: null,
    });
  });

  it('recognises classic scenes', () => {
    const scene = CLASSIC_SCENES[7];
    expect(identifyMix(soundsFromLevels(scene.levels))).toEqual({
      kind: 'scene',
      presetId: null,
      sceneId: scene.id,
    });
  });

  it('treats edited volumes as a custom mix', () => {
    const preset = SCENE_PRESETS[0];
    const sounds = soundsFromLevels(preset.levels);
    const firstId = Object.keys(preset.levels)[0];
    sounds[firstId].volume = 0.33;

    expect(identifyMix(sounds)).toEqual({
      kind: 'custom',
      presetId: null,
      sceneId: null,
    });
  });
});

describe('mixMatchesSnapshot', () => {
  const scene = CLASSIC_SCENES[4];
  const snapshot = sceneSnapshot(scene);
  if (!snapshot) throw new Error('expected snapshot');

  it('matches the exact selection and volumes', () => {
    expect(mixMatchesSnapshot(soundsFromLevels(scene.levels), snapshot)).toBe(
      true,
    );
  });

  it('rejects a different volume or an extra layer', () => {
    const edited = soundsFromLevels(scene.levels);
    const firstId = Object.keys(scene.levels)[0];
    edited[firstId].volume = 0.31;
    expect(mixMatchesSnapshot(edited, snapshot)).toBe(false);

    const extra = soundsFromLevels({ ...scene.levels, birds: 40 });
    expect(mixMatchesSnapshot(extra, snapshot)).toBe(false);
  });
});

describe('truncateHudLabel', () => {
  it('keeps names within ten CJK characters intact', () => {
    expect(truncateHudLabel('竹林听雨心归宁静的夜')).toBe(
      '竹林听雨心归宁静的夜',
    );
    expect(truncateHudLabel('  Rainy   Night Study ')).toBe(
      'Rainy Night Study',
    );
  });

  it('caps longer CJK names at ten displayed characters', () => {
    expect(truncateHudLabel('竹林听雨心归宁静的漫漫长夜')).toBe(
      '竹林听雨心归宁静的…',
    );
  });

  it('uses a width budget of about 10 CJK characters for Latin names', () => {
    expect(truncateHudLabel('A Very Long Custom Mix Name')).toBe(
      'A Very Long Custom…',
    );
  });
});
