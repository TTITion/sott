import type { AstroCookies } from 'astro';

import { SESSION_COOKIE_NAME, isCookieSecure } from './config';
import { getUserFromSessionToken } from './auth';
import type { PublicUser } from './db';
import { AppError } from './http';

export function setSessionCookie(
  cookies: AstroCookies,
  token: string,
  maxAgeSeconds: number,
): void {
  cookies.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    maxAge: maxAgeSeconds,
    path: '/',
    sameSite: 'lax',
    secure: isCookieSecure(),
  });
}

export function clearSessionCookie(cookies: AstroCookies): void {
  cookies.delete(SESSION_COOKIE_NAME, { path: '/' });
}

export function getSessionToken(cookies: AstroCookies): string | undefined {
  return cookies.get(SESSION_COOKIE_NAME)?.value;
}

export function getOptionalUser(cookies: AstroCookies): PublicUser | null {
  return getUserFromSessionToken(getSessionToken(cookies));
}

export function requireUser(cookies: AstroCookies): PublicUser {
  const user = getOptionalUser(cookies);
  if (!user) throw new AppError('UNAUTHENTICATED', 401);
  return user;
}
