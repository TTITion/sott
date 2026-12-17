import { afterAll, beforeEach, describe, expect, it } from 'vitest';

import { AppError } from '@/lib/server/http';
import {
  clearAttempts,
  closeDb,
  countRecentAttempts,
  createMix,
  createSession,
  createUser,
  deleteMix,
  deleteSession,
  getMix,
  getSessionUser,
  getUserForLogin,
  listMixes,
  recordAttempt,
  resetDbForTests,
  updateMix,
  updatePasswordHash,
} from '@/lib/server/db';

function setup() {
  process.env.STILLGROVE_DB_PATH = ':memory:';
  process.env.MAX_MIXES_PER_USER = '5';
}

beforeEach(() => {
  setup();
  resetDbForTests();
});

afterAll(() => {
  closeDb();
  delete process.env.STILLGROVE_DB_PATH;
  delete process.env.MAX_MIXES_PER_USER;
});

describe('users', () => {
  it('creates users and enforces case-insensitive unique usernames', () => {
    const user = createUser('Alice', 'hash-a');
    expect(user).toEqual({ id: 1, username: 'Alice' });

    try {
      createUser('alice', 'hash-b');
      throw new Error('expected duplicate error');
    } catch (error) {
      expect(error).toBeInstanceOf(AppError);
      expect((error as AppError).code).toBe('USERNAME_TAKEN');
    }

    expect(getUserForLogin('alice')).toEqual({
      id: 1,
      passwordHash: 'hash-a',
      username: 'Alice',
    });
    updatePasswordHash(1, 'hash-new');
    expect(getUserForLogin('ALICE')?.passwordHash).toBe('hash-new');
  });
});

describe('sessions', () => {
  it('stores, expires, and revokes sessions', () => {
    const user = createUser('bob', 'hash');
    createSession('token-hash', user.id, Date.now() + 60_000);
    expect(getSessionUser('token-hash')).toEqual({ id: 1, username: 'bob' });
    expect(getSessionUser('token-hash', Date.now() + 120_000)).toBeNull();
    expect(getSessionUser('missing')).toBeNull();
    deleteSession('token-hash');
    expect(getSessionUser('token-hash')).toBeNull();
  });
});

describe('mixes', () => {
  it('scopes every operation to its owner', () => {
    const alice = createUser('alice', 'hash');
    const bob = createUser('bobby', 'hash');

    const first = createMix({
      id: 'mix-1',
      name: 'Rain',
      snapshot: '{"version":1,"sounds":{"wind":{"volume":0.5}}}',
      userId: alice.id,
    });
    expect(first.name).toBe('Rain');

    const second = createMix({
      id: 'mix-2',
      name: 'Focus',
      snapshot: '{"version":1,"sounds":{"wind":{"volume":0.4}}}',
      userId: alice.id,
    });
    expect(listMixes(alice.id).map(mix => mix.id)).toEqual([
      second.id,
      first.id,
    ]);

    expect(getMix(bob.id, 'mix-1')).toBeNull();
    expect(() =>
      updateMix({ id: 'mix-1', name: 'Stolen', userId: bob.id }),
    ).toThrowError(AppError);
    expect(deleteMix(bob.id, 'mix-1')).toBe(false);

    const updated = updateMix({
      id: 'mix-1',
      name: 'Renamed',
      snapshot: '{"version":1,"sounds":{"wind":{"volume":0.3}}}',
      userId: alice.id,
    });
    expect(updated.name).toBe('Renamed');
    expect(updated.snapshot).toContain('0.3');
    expect(deleteMix(alice.id, 'mix-1')).toBe(true);
    expect(getMix(alice.id, 'mix-1')).toBeNull();
  });

  it('enforces the per-user mix limit', () => {
    process.env.MAX_MIXES_PER_USER = '1';
    const user = createUser('carol', 'hash');
    const snapshot = '{"version":1,"sounds":{"wind":{"volume":0.5}}}';
    createMix({ id: 'a', name: 'One', snapshot, userId: user.id });

    try {
      createMix({ id: 'b', name: 'Two', snapshot, userId: user.id });
      throw new Error('expected limit error');
    } catch (error) {
      expect(error).toBeInstanceOf(AppError);
      expect((error as AppError).code).toBe('MIX_LIMIT_REACHED');
    }
    expect(listMixes(user.id)).toHaveLength(1);
  });
});

describe('auth attempt counters', () => {
  it('counts recent attempts and clears them', () => {
    const now = Date.now();
    recordAttempt('login:ip:test', now - 1000);
    recordAttempt('login:ip:test', now);
    expect(countRecentAttempts('login:ip:test', now - 500)).toBe(1);
    expect(countRecentAttempts('login:ip:test', now - 5000)).toBe(2);
    clearAttempts('login:ip:test');
    expect(countRecentAttempts('login:ip:test', now - 5000)).toBe(0);
  });
});
