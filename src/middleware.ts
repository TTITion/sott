import { defineMiddleware } from 'astro:middleware';

import { getClientIp } from '@/lib/server/auth';
import { isCookieSecure, isTrustedProxyEnabled } from '@/lib/server/config';
import { errorDetails, logger, truncate } from '@/lib/server/logger';

const ACCESS_LOG_HANDLED_BY_SERVER =
  process.env.RAINZEN_TRUSTED_CLIENT_IP === '1';

function isHttpsRequest(url: URL, request: Request): boolean {
  if (url.protocol === 'https:' || isCookieSecure()) return true;
  if (!isTrustedProxyEnabled()) return false;
  const forwardedProto = request.headers
    .get('x-forwarded-proto')
    ?.split(',')
    .map(part => part.trim().toLowerCase())
    .filter(Boolean)
    .pop();
  return forwardedProto === 'https';
}

export const onRequest = defineMiddleware(async (context, next) => {
  const startedAt = performance.now();
  const pathname = context.url.pathname;
  let response: Response;

  try {
    response = await next();
  } catch (error) {
    logger.error('http.error', {
      error: errorDetails(error),
      ip: getClientIp(context.request),
      method: context.request.method,
      path: pathname,
    });
    throw error;
  }

  response.headers.set('X-Content-Type-Options', 'nosniff');
  response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  response.headers.set('X-Frame-Options', 'SAMEORIGIN');
  response.headers.set(
    'Permissions-Policy',
    'camera=(), microphone=(), geolocation=()',
  );
  response.headers.set(
    'Content-Security-Policy',
    "default-src 'self'; script-src 'self' 'unsafe-inline' https://www.youtube.com; style-src 'self' 'unsafe-inline'; font-src 'self'; img-src 'self' data: https:; media-src 'self' https: blob:; connect-src 'self' https://all.api.radio-browser.info; frame-src https://www.youtube-nocookie.com https://www.youtube.com; worker-src 'self'; manifest-src 'self'; frame-ancestors 'self'; base-uri 'self'; object-src 'none'",
  );

  // HSTS is only emitted for HTTPS deployments: TLS terminated by this
  // process, SITE_URL=https://… / COOKIE_SECURE=true, or a trusted reverse
  // proxy reporting X-Forwarded-Proto: https.
  if (isHttpsRequest(context.url, context.request)) {
    response.headers.set('Strict-Transport-Security', 'max-age=15552000');
  }

  if (pathname.startsWith('/api/')) {
    response.headers.set('Cache-Control', 'no-store');
  }

  if (import.meta.env.DEV && !ACCESS_LOG_HANDLED_BY_SERVER) {
    const status = response.status;
    const isHealth = pathname === '/api/health';
    const level = status >= 500 ? 'error' : isHealth ? 'debug' : 'info';
    const userAgent = truncate(
      context.request.headers.get('user-agent') ?? undefined,
    );

    logger[level]('http.request', {
      durationMs: Math.round(performance.now() - startedAt),
      ip: getClientIp(context.request),
      method: context.request.method,
      path: pathname,
      status,
      ...(userAgent ? { userAgent } : {}),
    });
  }

  return response;
});
