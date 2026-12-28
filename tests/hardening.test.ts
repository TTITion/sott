import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import {
  clampFrequency,
  computeBinauralFrequencies,
} from '@/components/tools/tool-bodies/brainwave-presets';
import { authenticate } from '@/lib/server/auth';
import { closeDb, resetDbForTests } from '@/lib/server/db';
import { AppError, assertSameOrigin } from '@/lib/server/http';
import { sanitizeSyncedSettings } from '@/lib/settings-sync';
import { sanitizeNoteText } from '@/stores/note';
import { sanitizeTodos } from '@/stores/todo';

describe('store deserialization hardening', () => {
  it('filters malformed, duplicate and oversized todos', () => {
    const result = sanitizeTodos([
      null,
      42,
      [],
      { id: '', todo: 'empty id' },
      { id: '1', todo: 123 },
      { id: 'a', todo: 'first', done: true, createdAt: 1000 },
      { id: 'a', todo: 'duplicate' },
      { id: 'b', todo: 'x'.repeat(600), done: 'nope', createdAt: Number.NaN },
    ]);

    expect(result).toHaveLength(2);
    expect(result[0]).toEqual({
      createdAt: 1000,
      done: true,
      id: 'a',
      todo: 'first',
    });
    expect(result[1].id).toBe('b');
    expect(result[1].done).toBe(false);
    expect(result[1].todo.length).toBe(500);
    expect(Number.isFinite(result[1].createdAt)).toBe(true);
  });

  it('clamps and sanitizes persisted notes', () => {
    expect(sanitizeNoteText(123)).toBe('');
    expect(sanitizeNoteText(null)).toBe('');
    expect(sanitizeNoteText('hello')).toBe('hello');
    expect(sanitizeNoteText('a'.repeat(60000)).length).toBe(50000);
  });
});

describe('brainwave frequency safety', () => {
  it('clamps NaN and out-of-range frequencies and avoids negative left ears', () => {
    expect(clampFrequency(Number.NaN, 20, 1500, 440)).toBe(440);
    expect(clampFrequency(-10, 20, 1500, 440)).toBe(20);
    expect(clampFrequency(9999, 20, 1500, 440)).toBe(1500);

    const low = computeBinauralFrequencies(5, 40);
    expect(low.leftFrequency).toBeGreaterThan(0);
    expect(low.rightFrequency - low.leftFrequency).toBeCloseTo(40, 5);
  });
});

describe('settings prototype validation', () => {
  it('rejects null-prototype objects and accepts plain objects', () => {
    const nullProto = Object.create(null) as Record<string, unknown>;
    nullProto.theme = 'dark';
    expect(sanitizeSyncedSettings(nullProto)).toBeNull();
    expect(sanitizeSyncedSettings({ theme: 'light' })?.theme).toBe('light');
  });
});

describe('assertSameOrigin missing Origin handling', () => {
  it('rejects missing Origin when Sec-Fetch-Site is same-site', () => {
    const req = new Request('http://localhost:4321/api/mixes', {
      method: 'POST',
      headers: { 'sec-fetch-site': 'same-site' },
    });
    expect(() => assertSameOrigin(req)).toThrow(AppError);
  });

  it('allows missing Origin for non-browser CLI or same-origin fetch', () => {
    const cli = new Request('http://localhost:4321/api/mixes', {
      method: 'POST',
    });
    const sameOrigin = new Request('http://localhost:4321/api/mixes', {
      method: 'POST',
      headers: { 'sec-fetch-site': 'same-origin' },
    });
    expect(() => assertSameOrigin(cli)).not.toThrow();
    expect(() => assertSameOrigin(sameOrigin)).not.toThrow();
  });
});

describe('authenticate unknown user handling', () => {
  let tmpDir: string;

  beforeAll(() => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'sott-auth-test-'));
    process.env.RAINZEN_DB_PATH = path.join(tmpDir, 'test.db');
    process.env.NODE_ENV = 'test';
    resetDbForTests();
  });

  afterAll(() => {
    closeDb();
    fs.rmSync(tmpDir, { force: true, recursive: true });
    delete process.env.RAINZEN_DB_PATH;
  });

  it('rejects non-existent users with INVALID_CREDENTIALS', async () => {
    await expect(
      authenticate('ghost_user_xyz', 'wrong-password-123', '127.0.0.1'),
    ).rejects.toMatchObject({ code: 'INVALID_CREDENTIALS', status: 401 });
  });
});
