#!/usr/bin/env node
/**
 * Production HTTP server wrapper for the built Astro Node standalone bundle.
 *
 * It adds human-readable logs (access, startup, errors; set LOG_FORMAT=json
 * for JSON lines) to stdout/stderr and, when LOG_DIR is set, to a size-rotated
 * file in that directory (mounted as a persistent volume in Docker), while
 * delegating all routing and static file serving to Astro's exported handler.
 * Run `pnpm build` first, then `node ./server.mjs`.
 */
import fs from 'node:fs';
import http from 'node:http';
import https from 'node:https';

import {
  closeFileSink,
  createLogger,
  resolveClientIp,
  resolveLogTimeZone,
} from './src/lib/server/logging.js';

const DEFAULT_TIMEZONE = 'Asia/Shanghai';
const STATIC_ASSET_EXTENSIONS =
  /\.(?:avif|css|gif|ico|jpe?g|js|json|map|mp3|ogg|png|svg|ttf|txt|wav|webmanifest|webp|woff2?)$/i;

function envFlag(value, fallback) {
  if (value === undefined || value.trim() === '') return fallback;
  return !['0', 'false', 'no', 'off'].includes(value.trim().toLowerCase());
}

function formatError(error) {
  if (error instanceof Error) {
    return `${error.name}: ${error.message}`.slice(0, 500);
  }
  return String(error).slice(0, 500);
}

function getPathname(url) {
  try {
    return new URL(url || '/', 'http://localhost').pathname;
  } catch {
    return '/';
  }
}

function lastHeaderValue(value) {
  const raw = Array.isArray(value) ? value.join(',') : value;
  if (typeof raw !== 'string') return undefined;
  const parts = raw
    .split(',')
    .map(part => part.trim())
    .filter(Boolean);
  return parts.length > 0 ? parts[parts.length - 1] : undefined;
}

const requestedTimeZone = process.env.TZ?.trim() || DEFAULT_TIMEZONE;
const timeZone = resolveLogTimeZone(process.env.TZ);
const logger = createLogger({
  minLevel: process.env.LOG_LEVEL,
  timeZone,
});
const trustProxy = envFlag(process.env.TRUST_PROXY, false);
// Mirrors isCookieSecure() in src/lib/server/config.ts.
const secureCookies =
  process.env.COOKIE_SECURE !== undefined
    ? envFlag(process.env.COOKIE_SECURE, false)
    : Boolean(process.env.SITE_URL?.trim().startsWith('https://'));

function isHttpsRequest(req) {
  if (req.socket.encrypted === true || secureCookies) return true;
  if (!trustProxy) return false;
  return (
    lastHeaderValue(req.headers['x-forwarded-proto'])?.toLowerCase() === 'https'
  );
}
const portValue = Number.parseInt(process.env.PORT || '', 10);
const port = Number.isFinite(portValue) && portValue > 0 ? portValue : 8080;
const host = process.env.HOST?.trim() || '0.0.0.0';

if (requestedTimeZone !== timeZone) {
  logger.warn('server.timezone.invalid', {
    fallback: timeZone,
    requested: requestedTimeZone,
  });
}

// Must be set before importing the Astro entry so it does not auto-listen.
process.env.ASTRO_NODE_AUTOSTART = 'disabled';
process.env.RAINZEN_TRUSTED_CLIENT_IP = '1';

const { handler } = await import('./dist/server/entry.mjs');

function listener(req, res) {
  const startedAt = performance.now();
  const pathname = getPathname(req.url);
  const isApi = pathname === '/api' || pathname.startsWith('/api/');
  const shouldAccessLog = isApi || !STATIC_ASSET_EXTENSIONS.test(pathname);
  const clientIp = resolveClientIp({
    forwardedFor: req.headers['x-forwarded-for'],
    realIp: req.headers['x-real-ip'],
    remoteAddress: req.socket.remoteAddress,
    trustProxy,
  });

  // Always overwrite any client-supplied internal header; app-side event logs
  // and rate limiting read this verified value from the wrapper.
  delete req.headers['x-rainzen-client-ip'];
  req.headers['x-rainzen-client-ip'] = clientIp;

  const userAgent =
    typeof req.headers['user-agent'] === 'string'
      ? req.headers['user-agent'].trim().slice(0, 300)
      : undefined;
  let logged = false;

  function writeAccessLog(aborted) {
    if (!shouldAccessLog || logged) return;
    logged = true;

    const status = res.statusCode;
    const isHealth = pathname === '/api/health';
    const level = status >= 500 ? 'error' : isHealth ? 'debug' : 'info';
    logger[level]('http.request', {
      method: req.method || 'GET',
      path: pathname,
      status,
      durationMs: Math.round(performance.now() - startedAt),
      ip: clientIp,
      ...(userAgent ? { userAgent } : {}),
      ...(aborted ? { aborted: true } : {}),
    });
  }

  res.on('finish', () => writeAccessLog(false));
  res.on('close', () => {
    if (!logged) writeAccessLog(!res.writableEnded);
  });

  // Prerendered HTML pages and static files are served without running Astro
  // middleware, so the baseline security headers are applied here for every
  // response. SSR/API routes receive the same headers from src/middleware.ts.
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader(
    'Permissions-Policy',
    'camera=(), microphone=(), geolocation=()',
  );
  // 启用强制 CSP：允许内联主题/语言脚本与样式，白名单放行 YouTube nocookie 与 Radio Browser。
  res.setHeader(
    'Content-Security-Policy',
    "default-src 'self'; script-src 'self' 'unsafe-inline' https://www.youtube.com; style-src 'self' 'unsafe-inline'; font-src 'self'; img-src 'self' data: https:; media-src 'self' https: blob:; connect-src 'self' https://all.api.radio-browser.info; frame-src https://www.youtube-nocookie.com https://www.youtube.com; worker-src 'self'; manifest-src 'self'; frame-ancestors 'self'; base-uri 'self'; object-src 'none'",
  );
  if (isHttpsRequest(req)) {
    res.setHeader('Strict-Transport-Security', 'max-age=15552000');
  }
  if (pathname.startsWith('/_astro/')) {
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
  } else if (
    pathname.startsWith('/sounds/') ||
    pathname.startsWith('/images/') ||
    pathname.startsWith('/assets/pwa/')
  ) {
    res.setHeader(
      'Cache-Control',
      'public, max-age=2592000, stale-while-revalidate=86400',
    );
  }

  try {
    handler(req, res);
  } catch (error) {
    logger.error('http.error', {
      method: req.method || 'GET',
      path: pathname,
      ip: clientIp,
      error: formatError(error),
    });
    if (!res.headersSent) {
      res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
    }
    res.end();
  }
}

let server;
if (process.env.SERVER_CERT_PATH && process.env.SERVER_KEY_PATH) {
  server = https.createServer(
    {
      cert: fs.readFileSync(process.env.SERVER_CERT_PATH),
      key: fs.readFileSync(process.env.SERVER_KEY_PATH),
    },
    listener,
  );
} else {
  server = http.createServer(listener);
}

server.on('error', error => {
  logger.error('server.error', {
    error: formatError(error),
    host,
    port,
  });
  process.exit(1);
});

server.listen(port, host, () => {
  logger.info('server.start', {
    host,
    port,
    timeZone: logger.timeZone,
    logLevel: logger.minLevel,
    trustProxy,
    secureCookies,
    logFormat: logger.format,
    ...(logger.logFile ? { logFile: logger.logFile.file } : {}),
  });
  if (!secureCookies) {
    logger.warn('server.cookie_insecure', {
      hint: 'HTTPS 反向代理部署请设置 SITE_URL=https://... 或 COOKIE_SECURE=true',
    });
  }
});

process.on('exit', () => {
  closeFileSink();
});

let shuttingDown = false;
function shutdown(signal) {
  if (shuttingDown) return;
  shuttingDown = true;
  logger.info('server.stop', { signal });

  const forceTimer = setTimeout(() => {
    logger.warn('server.stop.forced', { signal, timeoutMs: 10000 });
    server.closeAllConnections?.();
    process.exit(1);
  }, 10000);
  forceTimer.unref();

  server.close(error => {
    clearTimeout(forceTimer);
    if (error) {
      logger.error('server.stop.error', { error: formatError(error) });
      process.exit(1);
    }
    process.exit(0);
  });
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
