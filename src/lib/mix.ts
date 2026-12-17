import { SOUND_ID_SET } from '@/data/sound-ids';

export const MIX_VERSION = 1 as const;
export const MAX_MIX_SOUNDS = 100;
export const MAX_SNAPSHOT_BYTES = 32 * 1024;

export interface MixSoundState {
  oscillate?: boolean;
  volume: number;
}

export interface MixSnapshot {
  sounds: Record<string, MixSoundState>;
  version: typeof MIX_VERSION;
}

export type SnapshotError = 'INVALID_SNAPSHOT' | 'PAYLOAD_TOO_LARGE';

export type SnapshotResult =
  | { ok: true; snapshot: MixSnapshot }
  | { ok: false; error: SnapshotError };

export type ShareParseResult =
  | { ok: true; legacy: boolean; snapshot: MixSnapshot }
  | { ok: false; error: 'INVALID_SHARE' };

interface ParseOptions {
  maxBytes?: number;
  maxSounds?: number;
  validIds?: ReadonlySet<string>;
}

const DEFAULT_VALID_IDS = SOUND_ID_SET;

export function isPlainObject(
  value: unknown,
): value is Record<string, unknown> {
  return (
    typeof value === 'object' &&
    value !== null &&
    !Array.isArray(value) &&
    Object.getPrototypeOf(value) === Object.prototype
  );
}

export function clampVolume(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.min(1, Math.max(0, value));
}

export function roundVolume(value: number): number {
  return Math.round(clampVolume(value) * 1000) / 1000;
}

function byteLength(value: string): number {
  return new TextEncoder().encode(value).length;
}

export function parseSnapshot(
  input: unknown,
  options: ParseOptions = {},
): SnapshotResult {
  const validIds = options.validIds ?? DEFAULT_VALID_IDS;
  const maxSounds = options.maxSounds ?? MAX_MIX_SOUNDS;
  const maxBytes = options.maxBytes ?? MAX_SNAPSHOT_BYTES;

  if (!isPlainObject(input)) return { ok: false, error: 'INVALID_SNAPSHOT' };

  const topKeys = Object.keys(input);
  if (topKeys.some(key => key !== 'version' && key !== 'sounds')) {
    return { ok: false, error: 'INVALID_SNAPSHOT' };
  }

  if (input.version !== MIX_VERSION) {
    return { ok: false, error: 'INVALID_SNAPSHOT' };
  }

  if (!isPlainObject(input.sounds)) {
    return { ok: false, error: 'INVALID_SNAPSHOT' };
  }

  const entries = Object.entries(input.sounds);
  if (entries.length === 0 || entries.length > maxSounds) {
    return { ok: false, error: 'INVALID_SNAPSHOT' };
  }

  const sounds: Record<string, MixSoundState> = {};

  for (const [id, raw] of entries) {
    if (!validIds.has(id) || !isPlainObject(raw)) {
      return { ok: false, error: 'INVALID_SNAPSHOT' };
    }

    const keys = Object.keys(raw);
    if (keys.some(key => key !== 'volume' && key !== 'oscillate')) {
      return { ok: false, error: 'INVALID_SNAPSHOT' };
    }

    if (typeof raw.volume !== 'number' || !Number.isFinite(raw.volume)) {
      return { ok: false, error: 'INVALID_SNAPSHOT' };
    }

    if (raw.volume < 0 || raw.volume > 1) {
      return { ok: false, error: 'INVALID_SNAPSHOT' };
    }

    if (raw.oscillate !== undefined && typeof raw.oscillate !== 'boolean') {
      return { ok: false, error: 'INVALID_SNAPSHOT' };
    }

    const state: MixSoundState = { volume: roundVolume(raw.volume) };
    if (raw.oscillate === true) state.oscillate = true;
    sounds[id] = state;
  }

  const snapshot: MixSnapshot = { sounds, version: MIX_VERSION };

  if (byteLength(JSON.stringify(snapshot)) > maxBytes) {
    return { ok: false, error: 'PAYLOAD_TOO_LARGE' };
  }

  return { ok: true, snapshot };
}

export function serializeSnapshot(snapshot: MixSnapshot): string {
  return JSON.stringify(snapshot);
}

export function countSnapshotSounds(snapshot: MixSnapshot): number {
  return Object.keys(snapshot.sounds).length;
}

interface SoundStateLike {
  isOscillating?: boolean;
  isSelected: boolean;
  volume: number;
}

export function snapshotFromSoundState(
  states: Record<string, SoundStateLike>,
  validIds: ReadonlySet<string> = DEFAULT_VALID_IDS,
): MixSnapshot {
  const sounds: Record<string, MixSoundState> = {};

  for (const [id, state] of Object.entries(states)) {
    if (!state?.isSelected || !validIds.has(id)) continue;
    const entry: MixSoundState = { volume: roundVolume(state.volume) };
    if (state.isOscillating) entry.oscillate = true;
    sounds[id] = entry;
  }

  return { sounds, version: MIX_VERSION };
}

export function legacyVolumesToSnapshot(
  volumes: Record<string, unknown>,
  validIds: ReadonlySet<string> = DEFAULT_VALID_IDS,
): MixSnapshot | null {
  const sounds: Record<string, MixSoundState> = {};

  for (const [id, raw] of Object.entries(volumes)) {
    if (!validIds.has(id)) continue;

    let numeric: number | null = null;

    if (typeof raw === 'number' && Number.isFinite(raw)) numeric = raw;
    else if (isPlainObject(raw) && typeof raw.volume === 'number') {
      numeric = raw.volume;
    }

    if (numeric === null || !Number.isFinite(numeric)) continue;

    const entry: MixSoundState = { volume: roundVolume(numeric) };
    if (isPlainObject(raw) && raw.oscillate === true) entry.oscillate = true;
    sounds[id] = entry;
  }

  if (Object.keys(sounds).length === 0) return null;

  return { sounds, version: MIX_VERSION };
}

/**
 * Encodes a snapshot for the `?share=` query parameter.
 * Volume-only mixes keep the compact legacy object shape so links stay short
 * and remain readable by older Moodist/Stillgrove builds. Mixes using Swell
 * are encoded as a versioned snapshot.
 */
export function encodeShare(snapshot: MixSnapshot): string {
  const hasOscillate = Object.values(snapshot.sounds).some(
    sound => sound.oscillate === true,
  );

  const payload = hasOscillate
    ? snapshot
    : Object.fromEntries(
        Object.entries(snapshot.sounds).map(([id, state]) => [
          id,
          state.volume,
        ]),
      );

  return encodeURIComponent(JSON.stringify(payload));
}

export function parseShare(
  raw: string,
  validIds: ReadonlySet<string> = DEFAULT_VALID_IDS,
): ShareParseResult {
  let decoded = raw;

  // URLSearchParams already decodes once. Tolerate values that were encoded
  // twice (or more) or passed through a raw hash/query parser without decoding.
  for (let attempt = 0; attempt < 2 && decoded.startsWith('%'); attempt += 1) {
    try {
      const next = decodeURIComponent(decoded);
      if (next === decoded) break;
      decoded = next;
    } catch {
      break;
    }
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(decoded);
  } catch {
    return { ok: false, error: 'INVALID_SHARE' };
  }

  if (!isPlainObject(parsed)) return { ok: false, error: 'INVALID_SHARE' };

  if ('version' in parsed) {
    const result = parseSnapshot(parsed, { validIds });
    if (!result.ok) return { ok: false, error: 'INVALID_SHARE' };
    return { ok: true, legacy: false, snapshot: result.snapshot };
  }

  const snapshot = legacyVolumesToSnapshot(parsed, validIds);
  if (!snapshot) return { ok: false, error: 'INVALID_SHARE' };
  return { ok: true, legacy: true, snapshot };
}
