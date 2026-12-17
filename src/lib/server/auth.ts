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

export function getClientIp(request: Request): string {
  if (process.env.RAINZEN_TRUSTED_CLIENT_IP === '1') {
    const managedIp = request.headers.get('x-rainzen-client-ip')?.trim();
    if (managedIp) return managedIp.slice(0, 100);
  }

  return resolveClientIp({
    forwardedFor: request.headers.get('x-forwarded-for') ?? undefined,
    realIp: request.headers.get('x-real-ip') ?? undefined,
    remoteAddress: 'local',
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

export function assertLoginAllowed(ip: string, username: string): void {
  assertUnderLimit(
    `login:ip:${ip}`,
    RATE_LIMIT_LOGIN_MAX,
    RATE_LIMIT_WINDOW_MS,
  );
  assertUnderLimit(
    `login:user:${username.toLowerCase()}`,
    RATE_LIMIT_LOGIN_USER_MAX,
    RATE_LIMIT_WINDOW_MS,
  );
}

export function recordLoginFailure(ip: string, username: string): void {
  const now = Date.now();
  recordAttempt(`login:ip:${ip}`, now);
  recordAttempt(`login:user:${username.toLowerCase()}`, now);
}

export function clearLoginUserFailures(username: string): void {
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

export async function authenticate(
  usernameInput: unknown,
  passwordInput: unknown,
  ip: string,
): Promise<LoginResult> {
  const username = validateUsername(usernameInput);
  const password = validatePassword(passwordInput);

  assertLoginAllowed(ip, username);

  const record = getUserForLogin(username);
  if (!record) {
    recordLoginFailure(ip, username);
    throw new AppError('INVALID_CREDENTIALS', 401);
  }

  const valid = await verifyPassword(password, record.passwordHash);
  if (!valid) {
    recordLoginFailure(ip, username);
    throw new AppError('INVALID_CREDENTIALS', 401);
  }

  let rehash: string | undefined;
  if (needsRehash(record.passwordHash)) {
    rehash = await hashPassword(password);
    updatePasswordHash(record.id, rehash);
  }

  clearLoginUserFailures(username);

  return { rehash, user: { id: record.id, username: record.username } };
}
