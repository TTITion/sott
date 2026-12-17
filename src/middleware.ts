import { defineMiddleware } from 'astro:middleware';

import { getClientIp } from '@/lib/server/auth';
import { errorDetails, logger, truncate } from '@/lib/server/logger';

const ACCESS_LOG_HANDLED_BY_SERVER =
  process.env.RAINZEN_TRUSTED_CLIENT_IP === '1';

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
