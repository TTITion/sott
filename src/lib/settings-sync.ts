import { isLocale, type Locale } from '@/i18n';
import { type ArtStyle, DEFAULT_ART_STYLE } from '@/lib/scene-images';

export type SyncedTheme = 'dark' | 'light' | 'system';

/** User settings mirrored to the account (`GET/PUT /api/settings`). */
export interface SyncedSettings {
  alarmVolume: number;
  artStyle: ArtStyle;
  globalVolume: number;
  language: Locale;
  theme: SyncedTheme;
}

export const DEFAULT_SYNCED_SETTINGS: SyncedSettings = {
  alarmVolume: 1,
  artStyle: DEFAULT_ART_STYLE,
  globalVolume: 1,
  language: 'zh-CN',
  theme: 'dark',
};

const SETTING_KEYS = new Set([
  'alarmVolume',
  'artStyle',
  'globalVolume',
  'language',
  'theme',
]);

const THEMES: ReadonlyArray<SyncedTheme> = ['dark', 'light', 'system'];
const STYLES: ReadonlyArray<ArtStyle> = ['manga', 'clay'];

function unitVolume(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value)
    ? Math.min(1, Math.max(0, value))
    : null;
}

/**
 * Validates a settings payload from the API or database. Unknown keys are
 * rejected; missing known keys fall back to their defaults (at least one
 * known key must be present).
 */
export function sanitizeSyncedSettings(value: unknown): SyncedSettings | null {
  if (
    !value ||
    typeof value !== 'object' ||
    Array.isArray(value) ||
    Object.getPrototypeOf(value) !== Object.prototype
  ) {
    return null;
  }

  const input = value as Record<string, unknown>;
  const keys = Object.keys(input);
  if (keys.length === 0) return null;
  if (keys.some(key => !SETTING_KEYS.has(key))) return null;

  const result: SyncedSettings = { ...DEFAULT_SYNCED_SETTINGS };
  let hasKnown = false;

  if ('alarmVolume' in input) {
    const volume = unitVolume(input.alarmVolume);
    if (volume === null) return null;
    result.alarmVolume = volume;
    hasKnown = true;
  }
  if ('globalVolume' in input) {
    const volume = unitVolume(input.globalVolume);
    if (volume === null) return null;
    result.globalVolume = volume;
    hasKnown = true;
  }
  if ('artStyle' in input) {
    if (
      typeof input.artStyle !== 'string' ||
      !(STYLES as ReadonlyArray<string>).includes(input.artStyle)
    ) {
      return null;
    }
    result.artStyle = input.artStyle as ArtStyle;
    hasKnown = true;
  }
  if ('language' in input) {
    if (!isLocale(input.language)) return null;
    result.language = input.language;
    hasKnown = true;
  }
  if ('theme' in input) {
    if (
      typeof input.theme !== 'string' ||
      !(THEMES as ReadonlyArray<string>).includes(input.theme)
    ) {
      return null;
    }
    result.theme = input.theme as SyncedTheme;
    hasKnown = true;
  }

  return hasKnown ? result : null;
}
