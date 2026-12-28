import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';

import {
  MIX_NAME_MAX_LENGTH,
  PASSWORD_MAX_BYTES,
  PASSWORD_MIN_BYTES,
  RATE_LIMIT_LOGIN_MAX,
  RATE_LIMIT_LOGIN_USER_MAX,
  RATE_LIMIT_REGISTER_MAX,
  RATE_LIMIT_WINDOW_MS,
  SESSION_COOKIE_NAME,
  USERNAME_MAX_LENGTH,
  USERNAME_MIN_LENGTH,
  getBcryptCost,
  getSessionTtlMs,
  isTrustedProxyEnabled,
} from './config';
import {
  clearAttempts,
  countRecentAttempts,
  createSession,
  deleteAttempt,
  deleteSession,
  getSessionUser,
  getUserForLogin,
  pruneSessions,
  recordAttempt,
  updatePasswordHash,
  type PublicUser,
} from './db';
import { AppError } from './http';
import { resolveClientIp } from './logging.js';
import { errorDetails, logger } from './logger';

export function validateUsername(value: unknown): string {
  if (typeof value !== 'string') throw new AppError('INVALID_USERNAME', 400);

  const normalized = value.normalize('NFC').trim();
  const length = Array.from(normalized).length;

  if (
    length < USERNAME_MIN_LENGTH ||
    length > USERNAME_MAX_LENGTH ||
    !/^[\p{L}\p{N}_-]+$/u.test(normalized)
  ) {
    throw new AppError('INVALID_USERNAME', 400);
  }

  return normalized;
}

export function validatePassword(value: unknown): string {
  if (typeof value !== 'string') throw new AppError('INVALID_PASSWORD', 400);
  const bytes = Buffer.byteLength(value, 'utf8');
  if (bytes < PASSWORD_MIN_BYTES || bytes > PASSWORD_MAX_BYTES) {
    throw new AppError('INVALID_PASSWORD', 400);
  }
  return value;
}

export function validateMixName(value: unknown): string {
  if (typeof value !== 'string') throw new AppError('INVALID_NAME', 400);
  const normalized = value.normalize('NFC').trim();
  const length = Array.from(normalized).length;
  if (length < 1 || length > MIX_NAME_MAX_LENGTH) {
    throw new AppError('INVALID_NAME', 400);
  }
  return normalized;
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, getBcryptCost());
}

export async function verifyPassword(
  password: string,
  hash: string,
): Promise<boolean> {
  try {
    return await bcrypt.compare(password, hash);
  } catch {
    return false;
  }
}

export function needsRehash(hash: string): boolean {
  const match = /^\$2[aby]\$(\d{2})\$/.exec(hash);
  if (!match) return true;
  return Number.parseInt(match[1], 10) !== getBcryptCost();
}

export function generateSessionToken(): string {
  return crypto.randomBytes(32).toString('base64url');
}

export function hashSessionToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

export interface SessionToken {
  expiresAt: number;
  maxAgeSeconds: number;
  token: string;
}

export function issueSession(userId: number): SessionToken {
  const token = generateSessionToken();
  const ttl = getSessionTtlMs();
  const expiresAt = Date.now() + ttl;

  createSession(hashSessionToken(token), userId, expiresAt);

  // Opportunistic cleanup of expired sessions.
  if (Math.random() < 0.05) pruneSessions();

  return {
    expiresAt,
    maxAgeSeconds: Math.floor(ttl / 1000),
    token,
  };
}

export function revokeSession(token: string | undefined): void {
  if (!token) return;
  try {
    deleteSession(hashSessionToken(token));
  } catch (error) {
    logger.error('auth.session.revoke_failed', {
      error: errorDetails(error),
    });
  }
}

export function getUserFromSessionToken(
  token: string | undefined | null,
): PublicUser | null {
  if (!token) return null;
  try {
    return getSessionUser(hashSessionToken(token));
  } catch (error) {
    logger.error('auth.session.read_failed', {
      error: errorDetails(error),
    });
    return null;
  }
}

export function getSessionCookieName(): string {
  return SESSION_COOKIE_NAME;
}

export function getClientIp(
  request: Request,
  fallbackAddress = 'local',
): string {
  if (process.env.RAINZEN_TRUSTED_CLIENT_IP === '1') {
    const managedIp = request.headers.get('x-rainzen-client-ip')?.trim();
    if (managedIp) return managedIp.slice(0, 100);
  }

  return resolveClientIp({
    forwardedFor: request.headers.get('x-forwarded-for') ?? undefined,
    realIp: request.headers.get('x-real-ip') ?? undefined,
    remoteAddress: fallbackAddress,
    trustProxy: isTrustedProxyEnabled(),
  });
}

function assertUnderLimit(key: string, max: number, windowMs: number): void {
  if (max <= 0) return;
  const now = Date.now();
  const count = countRecentAttempts(key, now - windowMs);
  if (count >= max) {
    const retryAfter = Math.ceil(windowMs / 1000);
    throw new AppError('RATE_LIMITED', 429, {
      headers: { 'Retry-After': String(retryAfter) },
    });
  }
}

/**
 * Checks both login windows and immediately reserves one attempt in each.
 *
 * The checks and the inserts run synchronously (better-sqlite3) so concurrent
 * requests cannot all pass the check while earlier attempts are still waiting
 * on async bcrypt verification. Without the reservation, a burst of parallel
 * requests could exceed the configured quota before any failure was recorded.
 * Returns the row id of the IP attempt so it can be released on success.
 */
function reserveLoginAttempt(ip: string, username: string): number {
  const ipKey = `login:ip:${ip}`;
  const userKey = `login:user:${username.toLowerCase()}`;

  assertUnderLimit(ipKey, RATE_LIMIT_LOGIN_MAX, RATE_LIMIT_WINDOW_MS);
  assertUnderLimit(userKey, RATE_LIMIT_LOGIN_USER_MAX, RATE_LIMIT_WINDOW_MS);

  const now = Date.now();
  recordAttempt(userKey, now);
  return recordAttempt(ipKey, now);
}

function releaseSuccessfulLogin(ipAttemptId: number, username: string): void {
  // Successful logins do not consume the per-IP failure budget and reset the
  // per-username failure window.
  deleteAttempt(ipAttemptId);
  clearAttempts(`login:user:${username.toLowerCase()}`);
}

export function assertRegisterAllowed(ip: string): void {
  assertUnderLimit(
    `register:ip:${ip}`,
    RATE_LIMIT_REGISTER_MAX,
    60 * 60 * 1000,
  );
  recordAttempt(`register:ip:${ip}`);
}

export interface LoginResult {
  rehash?: string;
  user: PublicUser;
}

// 惰性缓存同 cost 的伪哈希，用户不存在时仍执行 bcrypt 比较以消除耗时差枚举（SEC-006）。
let dummyHashPromise: Promise<{ cost: number; hash: string }> | null = null;

async function getDummyHash(): Promise<string> {
  const cost = getBcryptCost();
  if (dummyHashPromise) {
    const cached = await dummyHashPromise;
    if (cached.cost === cost) return cached.hash;
  }
  dummyHashPromise = bcrypt
    .hash('sott-timing-equalization-placeholder', cost)
    .then(hash => ({ cost, hash }));
  return (await dummyHashPromise).hash;
}

export async function authenticate(
  usernameInput: unknown,
  passwordInput: unknown,
  ip: string,
): Promise<LoginResult> {
  const username = validateUsername(usernameInput);
  const password = validatePassword(passwordInput);

  const ipAttemptId = reserveLoginAttempt(ip, username);

  const record = getUserForLogin(username);
  if (!record) {
    await verifyPassword(password, await getDummyHash());
    throw new AppError('INVALID_CREDENTIALS', 401);
  }

  const valid = await verifyPassword(password, record.passwordHash);
  if (!valid) {
    throw new AppError('INVALID_CREDENTIALS', 401);
  }

  let rehash: string | undefined;
  if (needsRehash(record.passwordHash)) {
    rehash = await hashPassword(password);
    updatePasswordHash(record.id, rehash);
  }

  releaseSuccessfulLogin(ipAttemptId, username);

  return { rehash, user: { id: record.id, username: record.username } };
}
