import { describe, expect, it } from 'vitest';

import {
  hashPassword,
  needsRehash,
  validateMixName,
  validatePassword,
  validateUsername,
  verifyPassword,
} from '@/lib/server/auth';
import { AppError } from '@/lib/server/http';

function expectCode(fn: () => unknown, code: string) {
  try {
    fn();
  } catch (error) {
    expect(error).toBeInstanceOf(AppError);
    expect((error as AppError).code).toBe(code);
    return;
  }
  throw new Error(`Expected ${code} to be thrown`);
}

describe('username validation', () => {
  it.each([
    'alice',
    'alice_01',
    'a-b-c',
    '静林风',
    '用户123',
    '  trimmed  ',
  ])('accepts %s', input => {
    const value = validateUsername(input).trim();
    expect(value).toBe(input.trim());
    expect(value.length).toBeGreaterThanOrEqual(3);
  });

  it.each([
    ['too short', 'ab'],
    ['too long', 'a'.repeat(33)],
    ['contains space', 'a b c'],
    ['contains symbol', 'alice@example'],
    ['empty', ''],
    ['non-string', 123],
    ['newline', 'abc\ndef'],
  ])('rejects %s', (_name, input) => {
    expectCode(() => validateUsername(input), 'INVALID_USERNAME');
  });
});

describe('password validation', () => {
  it('accepts 8 to 72 bytes', () => {
    expect(validatePassword('12345678')).toBe('12345678');
    expect(validatePassword('a'.repeat(72))).toBe('a'.repeat(72));
  });

  it.each([
    ['too short', '1234567'],
    ['too long', 'a'.repeat(73)],
    ['non-string', 12345678],
  ])('rejects %s', (_name, input) => {
    expectCode(() => validatePassword(input), 'INVALID_PASSWORD');
  });
});

describe('mix name validation', () => {
  it('trims and accepts 1 to 60 characters', () => {
    expect(validateMixName('  Rainy afternoon  ')).toBe('Rainy afternoon');
    expect(validateMixName('雨'.repeat(60))).toBe('雨'.repeat(60));
  });

  it.each([
    ['empty', ''],
    ['whitespace', '   '],
    ['61 chars', 'a'.repeat(61)],
    ['non-string', null],
  ])('rejects %s', (_name, input) => {
    expectCode(() => validateMixName(input), 'INVALID_NAME');
  });
});

describe('password hashing', () => {
  it('hashes and verifies passwords', async () => {
    process.env.BCRYPT_COST = '4';
    const hash = await hashPassword('correct horse');
    expect(hash.startsWith('$2')).toBe(true);
    expect(await verifyPassword('correct horse', hash)).toBe(true);
    expect(await verifyPassword('wrong horse', hash)).toBe(false);
    expect(needsRehash(hash)).toBe(false);

    process.env.BCRYPT_COST = '5';
    expect(needsRehash(hash)).toBe(true);
    delete process.env.BCRYPT_COST;
  });
});
