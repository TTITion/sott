import path from 'node:path';

export const SESSION_COOKIE_NAME = 'stillgrove_session';

function envFlag(value: string | undefined, fallback: boolean): boolean {
  if (value === undefined || value.trim() === '') return fallback;
  return !['0', 'false', 'no', 'off'].includes(value.trim().toLowerCase());
}

function envInt(value: string | undefined, fallback: number): number {
  if (!value) return fallback;
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) ? parsed : fallback;
}

export function getDataDir(): string {
  return process.env.DATA_DIR?.trim() || path.join(process.cwd(), 'data');
}

export function getDatabasePath(): string {
  const explicit = process.env.STILLGROVE_DB_PATH?.trim();
  if (explicit) return explicit;
  return path.join(getDataDir(), 'moodist.db');
}

export function isRegistrationAllowed(): boolean {
  return envFlag(process.env.ALLOW_REGISTRATION, true);
}

export function getSessionTtlMs(): number {
  const days = Math.min(
    365,
    Math.max(1, envInt(process.env.SESSION_TTL_DAYS, 30)),
  );
  return days * 24 * 60 * 60 * 1000;
}

export function isCookieSecure(): boolean {
  if (process.env.COOKIE_SECURE !== undefined) {
    return envFlag(process.env.COOKIE_SECURE, false);
  }
  const siteUrl = process.env.SITE_URL?.trim();
  if (siteUrl) return siteUrl.startsWith('https://');
  return false;
}

export function getBcryptCost(): number {
  const configured = envInt(process.env.BCRYPT_COST, 0);
  if (configured >= 4 && configured <= 15) return configured;
  return process.env.NODE_ENV === 'test' ? 4 : 12;
}

export function getMaxMixesPerUser(): number {
  return Math.min(
    1000,
    Math.max(1, envInt(process.env.MAX_MIXES_PER_USER, 100)),
  );
}

export function isTrustedProxyEnabled(): boolean {
  return envFlag(process.env.TRUST_PROXY, true);
}

export const MIX_NAME_MAX_LENGTH = 60;
export const USERNAME_MIN_LENGTH = 3;
export const USERNAME_MAX_LENGTH = 32;
export const PASSWORD_MIN_BYTES = 8;
export const PASSWORD_MAX_BYTES = 72;
export const JSON_BODY_LIMIT_BYTES = 64 * 1024;

export const RATE_LIMIT_WINDOW_MS = 10 * 60 * 1000;
export const RATE_LIMIT_LOGIN_MAX = envInt(
  process.env.RATE_LIMIT_LOGIN_MAX,
  30,
);
export const RATE_LIMIT_LOGIN_USER_MAX = envInt(
  process.env.RATE_LIMIT_LOGIN_USER_MAX,
  10,
);
export const RATE_LIMIT_REGISTER_MAX = envInt(
  process.env.RATE_LIMIT_REGISTER_MAX,
  10,
);
