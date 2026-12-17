import { describe, expect, it } from 'vitest';

import {
  type MixSnapshot,
  countSnapshotSounds,
  encodeShare,
  legacyVolumesToSnapshot,
  parseShare,
  parseSnapshot,
  serializeSnapshot,
  snapshotFromSoundState,
} from '@/lib/mix';
import { migratePresetState } from '@/lib/preset-migration';

const validSnapshot: MixSnapshot = {
  sounds: {
    'light-rain': { volume: 0.5, oscillate: true },
    wind: { volume: 0.35 },
  },
  version: 1,
};

describe('parseSnapshot', () => {
  it('accepts and normalizes a valid snapshot', () => {
    const result = parseSnapshot(validSnapshot);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.snapshot).toEqual(validSnapshot);
    expect(countSnapshotSounds(result.snapshot)).toBe(2);
    expect(JSON.parse(serializeSnapshot(result.snapshot))).toEqual(
      validSnapshot,
    );
  });

  it('rounds volumes and omits false oscillation flags', () => {
    const result = parseSnapshot({
      sounds: { wind: { oscillate: false, volume: 0.12345 } },
      version: 1,
    });
    expect(result).toEqual({
      ok: true,
      snapshot: { sounds: { wind: { volume: 0.123 } }, version: 1 },
    });
  });

  it.each([
    ['null', null],
    ['array', []],
    ['empty object', {}],
    ['wrong version', { sounds: { wind: { volume: 0.5 } }, version: 2 }],
    ['empty sounds', { sounds: {}, version: 1 }],
    ['unknown sound', { sounds: { nope: { volume: 0.5 } }, version: 1 }],
    ['volume above 1', { sounds: { wind: { volume: 1.2 } }, version: 1 }],
    ['negative volume', { sounds: { wind: { volume: -0.1 } }, version: 1 }],
    ['NaN volume', { sounds: { wind: { volume: Number.NaN } }, version: 1 }],
    ['string volume', { sounds: { wind: { volume: '0.5' } }, version: 1 }],
    [
      'oscillate not boolean',
      { sounds: { wind: { oscillate: 'yes', volume: 0.5 } }, version: 1 },
    ],
    [
      'unsupported field',
      { sounds: { wind: { speed: 1.2, volume: 0.5 } }, version: 1 },
    ],
    [
      'extra top-level field',
      { extra: true, sounds: { wind: { volume: 0.5 } }, version: 1 },
    ],
    ['sounds as array', { sounds: [], version: 1 }],
  ])('rejects invalid input: %s', (_name, input) => {
    const result = parseSnapshot(input);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toBe('INVALID_SNAPSHOT');
  });

  it('rejects snapshots over the byte limit', () => {
    const result = parseSnapshot(validSnapshot, { maxBytes: 30 });
    expect(result).toEqual({ error: 'PAYLOAD_TOO_LARGE', ok: false });
  });
});

describe('legacy volumes and sound state adapters', () => {
  it('converts legacy volume maps used by presets', () => {
    const snapshot = legacyVolumesToSnapshot({
      'light-rain': 0.5,
      nope: 0.4,
      wind: { oscillate: true, volume: 0.25 },
    });
    expect(snapshot).toEqual({
      sounds: {
        'light-rain': { volume: 0.5 },
        wind: { oscillate: true, volume: 0.25 },
      },
      version: 1,
    });
  });

  it('clamps out-of-range legacy volumes and ignores invalid entries', () => {
    const snapshot = legacyVolumesToSnapshot({
      wind: 2,
      'light-rain': 'loud',
    });
    expect(snapshot).toEqual({
      sounds: { wind: { volume: 1 } },
      version: 1,
    });
  });

  it('creates snapshots from sound store state', () => {
    const snapshot = snapshotFromSoundState({
      'light-rain': { isOscillating: true, isSelected: true, volume: 0.3333 },
      nope: { isSelected: true, volume: 0.5 },
      wind: { isSelected: false, volume: 0.5 },
    });
    expect(snapshot).toEqual({
      sounds: { 'light-rain': { oscillate: true, volume: 0.333 } },
      version: 1,
    });
  });
});

describe('share links', () => {
  it('keeps volume-only mixes in the compact legacy format', () => {
    const snapshot: MixSnapshot = {
      sounds: { 'light-rain': { volume: 0.5 }, wind: { volume: 0.25 } },
      version: 1,
    };
    const encoded = encodeShare(snapshot);
    expect(JSON.parse(decodeURIComponent(encoded))).toEqual({
      'light-rain': 0.5,
      wind: 0.25,
    });

    const parsed = parseShare(encoded);
    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      expect(parsed.legacy).toBe(true);
      expect(parsed.snapshot).toEqual(snapshot);
    }
  });

  it('uses a versioned snapshot when Swell is present', () => {
    const encoded = encodeShare(validSnapshot);
    expect(JSON.parse(decodeURIComponent(encoded))).toEqual(validSnapshot);

    const parsed = parseShare(encoded);
    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      expect(parsed.legacy).toBe(false);
      expect(parsed.snapshot).toEqual(validSnapshot);
    }
  });

  it('parses legacy maps, double-encoded values and rejects junk', () => {
    const legacy = encodeURIComponent(
      JSON.stringify({ 'light-rain': 0.4, unknown: 0.9 }),
    );
    const once = parseShare(legacy);
    expect(once.ok && Object.keys(once.snapshot.sounds)).toEqual([
      'light-rain',
    ]);

    const twice = parseShare(encodeURIComponent(legacy));
    expect(twice.ok).toBe(true);

    expect(parseShare('not-json').ok).toBe(false);
    expect(parseShare(encodeURIComponent('[]')).ok).toBe(false);
    expect(parseShare(encodeURIComponent(JSON.stringify({}))).ok).toBe(false);
  });
});

describe('preset store migration', () => {
  it('migrates v1 presets to snapshots and drops invalid entries', () => {
    const migrated = migratePresetState(
      {
        presets: [
          {
            id: 'p1',
            label: '  Rainy day  ',
            sounds: { 'light-rain': 0.5, wind: 0.35 },
          },
          { id: 'p2', label: 'Broken', sounds: { unknown: 0.5 } },
          { label: 'No id', sounds: { wind: 0.3 } },
        ],
      },
      1,
    );

    expect(migrated.presets).toHaveLength(2);
    expect(migrated.presets[0]).toEqual({
      id: 'p1',
      label: 'Rainy day',
      snapshot: {
        sounds: { 'light-rain': { volume: 0.5 }, wind: { volume: 0.35 } },
        version: 1,
      },
    });
    expect(migrated.presets[1].label).toBe('No id');
    expect(migrated.presets[1].id).toMatch(/^[0-9a-f-]{36}$/);
  });

  it('keeps already migrated v2 state untouched', () => {
    const migrated = migratePresetState({ presets: [{ ...validSnapshot }] }, 2);
    expect(migrated.presets).toHaveLength(1);
  });
});
