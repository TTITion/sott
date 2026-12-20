import { afterAll, beforeEach, describe, expect, it } from 'vitest';

import {
  closeDb,
  createUser,
  getUserSettings,
  resetDbForTests,
  saveUserSettings,
} from '@/lib/server/db';
import {
  DEFAULT_SYNCED_SETTINGS,
  sanitizeSyncedSettings,
} from '@/lib/settings-sync';

beforeEach(() => {
  process.env.RAINZEN_DB_PATH = ':memory:';
  resetDbForTests();
});

afterAll(() => {
  closeDb();
  delete process.env.RAINZEN_DB_PATH;
});

describe('synced settings validation', () => {
  it('accepts full and partial payloads and clamps volumes', () => {
    expect(
      sanitizeSyncedSettings({
        alarmVolume: 0.4,
        artStyle: 'clay',
        globalVolume: 2,
        language: 'en',
        theme: 'light',
      }),
    ).toEqual({
      alarmVolume: 0.4,
      artStyle: 'clay',
      globalVolume: 1,
      language: 'en',
      theme: 'light',
    });

    expect(sanitizeSyncedSettings({ artStyle: 'manga' })).toEqual({
      ...DEFAULT_SYNCED_SETTINGS,
      artStyle: 'manga',
    });
  });

  it('rejects malformed payloads and unknown keys', () => {
    expect(sanitizeSyncedSettings(null)).toBeNull();
    expect(sanitizeSyncedSettings([])).toBeNull();
    expect(sanitizeSyncedSettings({})).toBeNull();
    expect(sanitizeSyncedSettings({ artStyle: 'pixel' })).toBeNull();
    expect(sanitizeSyncedSettings({ theme: 'neon' })).toBeNull();
    expect(sanitizeSyncedSettings({ language: 'fr' })).toBeNull();
    expect(sanitizeSyncedSettings({ globalVolume: 'loud' })).toBeNull();
    expect(
      sanitizeSyncedSettings({ artStyle: 'clay', extra: true }),
    ).toBeNull();
  });
});

describe('user settings storage', () => {
  it('stores and replaces one synced document per user', () => {
    const alice = createUser('alice', 'hash');
    const bob = createUser('bob', 'hash');

    expect(getUserSettings(alice.id)).toBeNull();

    saveUserSettings(
      alice.id,
      JSON.stringify({ ...DEFAULT_SYNCED_SETTINGS, theme: 'light' }),
    );
    saveUserSettings(
      alice.id,
      JSON.stringify({ ...DEFAULT_SYNCED_SETTINGS, artStyle: 'clay' }),
    );

    const saved = sanitizeSyncedSettings(
      JSON.parse(getUserSettings(alice.id) as string),
    );
    expect(saved?.artStyle).toBe('clay');
    expect(saved?.theme).toBe('dark');
    expect(getUserSettings(bob.id)).toBeNull();
  });
});
