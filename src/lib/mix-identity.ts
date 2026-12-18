import type { MixSnapshot } from '@/lib/mix';
import {
  type ClassicSceneId,
  detectClassicSceneId,
  detectPresetId,
  type PresetId,
} from '@/lib/scenes';

export type MixKind = 'preset' | 'scene' | 'saved' | 'custom' | 'empty';

export interface MixIdentity {
  kind: MixKind;
  presetId: PresetId | null;
  sceneId: ClassicSceneId | null;
}

interface SoundStateLike {
  isOscillating?: boolean;
  isSelected: boolean;
  volume: number;
}

const VOLUME_EPSILON = 0.006;

/** Max width of the hero overlay label: 10 full-width CJK characters. */
export const HUD_LABEL_MAX_UNITS = 20;

/** Classifies the current selection as a preset, a classic scene, custom or empty. */
export function identifyMix(
  sounds: Record<string, SoundStateLike>,
): MixIdentity {
  const audible = Object.values(sounds).some(
    sound => sound.isSelected && sound.volume > 0,
  );

  if (!audible) return { kind: 'empty', presetId: null, sceneId: null };

  const presetId = detectPresetId(sounds);
  if (presetId) return { kind: 'preset', presetId, sceneId: null };

  const sceneId = detectClassicSceneId(sounds);
  if (sceneId) return { kind: 'scene', presetId: null, sceneId };

  return { kind: 'custom', presetId: null, sceneId: null };
}

/** True when the live selection is exactly the mix stored in a saved snapshot. */
export function mixMatchesSnapshot(
  sounds: Record<string, SoundStateLike>,
  snapshot: MixSnapshot,
): boolean {
  const live = Object.entries(sounds).filter(
    ([, state]) => state.isSelected && state.volume > 0,
  );
  const saved = Object.entries(snapshot.sounds).filter(
    ([, state]) => state.volume > 0,
  );

  if (live.length === 0 || live.length !== saved.length) return false;

  return saved.every(([soundId, savedState]) => {
    const state = sounds[soundId];
    return (
      Boolean(state?.isSelected) &&
      state.volume > 0 &&
      Math.abs(state.volume - savedState.volume) < VOLUME_EPSILON
    );
  });
}

function glyphUnits(char: string): number {
  const code = char.codePointAt(0) ?? 0;
  if (
    (code >= 0x1100 && code <= 0x115f) ||
    (code >= 0x2e80 && code <= 0xa4cf) ||
    (code >= 0xac00 && code <= 0xd7a3) ||
    (code >= 0xf900 && code <= 0xfaff) ||
    (code >= 0xfe30 && code <= 0xfe4f) ||
    (code >= 0xff00 && code <= 0xff60) ||
    (code >= 0xffe0 && code <= 0xffe6) ||
    (code >= 0x1f300 && code <= 0x1faff)
  ) {
    return 2;
  }
  return 1;
}

/**
 * Truncates the hero image caption to at most `maxUnits` (default: 10 Chinese
 * characters wide) with a trailing ellipsis when it does not fit.
 */
export function truncateHudLabel(
  raw: string,
  maxUnits = HUD_LABEL_MAX_UNITS,
): string {
  const text = raw.replace(/\s+/g, ' ').trim();
  const glyphs = Array.from(text);
  const total = glyphs.reduce((sum, glyph) => sum + glyphUnits(glyph), 0);

  if (total <= maxUnits) return text;

  let used = 0;
  let out = '';

  for (const glyph of glyphs) {
    const units = glyphUnits(glyph);
    if (used + units > maxUnits - 2) break;
    out += glyph;
    used += units;
  }

  return `${out.trimEnd()}…`;
}
