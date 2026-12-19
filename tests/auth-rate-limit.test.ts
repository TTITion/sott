import { afterAll, beforeEach, describe, expect, it } from 'vitest';

import { authenticate, hashPassword } from '@/lib/server/auth';
import {
  closeDb,
  countRecentAttempts,
  createUser,
  resetDbForTests,
} from '@/lib/server/db';
import { AppError } from '@/lib/server/http';

beforeEach(() => {
  process.env.RAINZEN_DB_PATH = ':memory:';
  process.env.BCRYPT_COST = '4';
  resetDbForTests();
});

afterAll(() => {
  closeDb();
  delete process.env.RAINZEN_DB_PATH;
  delete process.env.BCRYPT_COST;
});

function rejectionCode(result: PromiseSettledResult<unknown>): string {
  if (result.status !== 'rejected') return 'FULFILLED';
  return result.reason instanceof AppError ? result.reason.code : 'UNKNOWN';
}

describe('login rate limiting', () => {
  it('reserves attempts before bcrypt so concurrent bursts cannot exceed the username quota', async () => {
    createUser('burstuser', await hashPassword('correct-password'));
    const ip = '203.0.113.10';
    const usernameLimit = Number(process.env.RATE_LIMIT_LOGIN_USER_MAX || '10');

    const results = await Promise.allSettled(
      Array.from({ length: usernameLimit + 4 }, () =>
        authenticate('burstuser', 'wrong-password', ip),
      ),
    );
    const codes = results.map(rejectionCode);

    expect(codes.filter(code => code === 'INVALID_CREDENTIALS')).toHaveLength(
      usernameLimit,
    );
    expect(codes.filter(code => code === 'RATE_LIMITED')).toHaveLength(4);
    expect(
      countRecentAttempts('login:user:burstuser', Date.now() - 60_000),
    ).toBe(usernameLimit);
  });

  it('counts attempts for unknown usernames and rejects once over the limit', async () => {
    const ip = '203.0.113.11';
    const usernameLimit = Number(process.env.RATE_LIMIT_LOGIN_USER_MAX || '10');

    for (let i = 0; i < usernameLimit; i += 1) {
      await expect(
        authenticate('ghostuser', 'whatever-123', ip),
      ).rejects.toMatchObject({ code: 'INVALID_CREDENTIALS' });
    }
    await expect(
      authenticate('ghostuser', 'whatever-123', ip),
    ).rejects.toMatchObject({ code: 'RATE_LIMITED' });
  });

  it('releases the IP reservation on success and clears username failures', async () => {
    const password = 'correct-password';
    createUser('clearuser', await hashPassword(password));
    const ip = '198.51.100.20';

    await expect(
      authenticate('clearuser', 'wrong-password', ip),
    ).rejects.toMatchObject({ code: 'INVALID_CREDENTIALS' });
    expect(
      countRecentAttempts('login:user:clearuser', Date.now() - 60_000),
    ).toBe(1);
    expect(countRecentAttempts(`login:ip:${ip}`, Date.now() - 60_000)).toBe(1);

    const result = await authenticate('clearuser', password, ip);
    expect(result.user.username).toBe('clearuser');
    expect(
      countRecentAttempts('login:user:clearuser', Date.now() - 60_000),
    ).toBe(0);
    // The earlier failed attempt stays in the IP budget; only the reservation
    // made by the successful login is released.
    expect(countRecentAttempts(`login:ip:${ip}`, Date.now() - 60_000)).toBe(1);
  });

  it('does not accumulate failures for repeated successful logins from one IP', async () => {
    const password = 'correct-password';
    createUser('repeatuser', await hashPassword(password));
    const ip = '198.51.100.30';

    for (let i = 0; i < 12; i += 1) {
      const result = await authenticate('repeatuser', password, ip);
      expect(result.user.username).toBe('repeatuser');
    }
    expect(countRecentAttempts(`login:ip:${ip}`, Date.now() - 60_000)).toBe(0);
  });
});
