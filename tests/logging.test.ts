import { describe, expect, it } from 'vitest';

import {
  createLogger,
  DEFAULT_LOG_TIMEZONE,
  formatLogRecord,
  formatLogTime,
  resolveClientIp,
  resolveLogLevel,
  resolveLogTimeZone,
  shouldLog,
} from '@/lib/server/logging.js';

describe('log time zone', () => {
  it('defaults to Asia/Shanghai and falls back for invalid zones', () => {
    expect(DEFAULT_LOG_TIMEZONE).toBe('Asia/Shanghai');
    expect(resolveLogTimeZone(undefined)).toBe('Asia/Shanghai');
    expect(resolveLogTimeZone('  ')).toBe('Asia/Shanghai');
    expect(resolveLogTimeZone('Not/AZone')).toBe('Asia/Shanghai');
    expect(resolveLogTimeZone('UTC')).toBe('UTC');
  });

  it('formats timestamps with milliseconds and numeric offset', () => {
    const instant = new Date('2026-12-17T03:32:30.123Z');
    expect(formatLogTime(instant)).toBe('2026-12-17T11:32:30.123+08:00');
    expect(formatLogTime(instant, 'Asia/Shanghai')).toBe(
      '2026-12-17T11:32:30.123+08:00',
    );
    expect(formatLogTime(instant, 'UTC')).toBe('2026-12-17T03:32:30.123+00:00');
    expect(formatLogTime(instant, 'America/New_York')).toBe(
      '2026-12-16T22:32:30.123-05:00',
    );
  });
});

describe('log records', () => {
  it('writes JSON with protected core fields and configured timezone', () => {
    const line = formatLogRecord({
      fields: {
        event: 'fake-event',
        ip: '203.0.113.10',
        level: 'error',
        path: '/zh',
        time: 'fake-time',
        userAgent: undefined,
      },
      level: 'info',
      event: 'http.request',
      time: new Date('2026-12-17T03:32:30.123Z'),
      timeZone: 'Asia/Shanghai',
    });
    const record = JSON.parse(line);

    expect(record).toEqual({
      time: '2026-12-17T11:32:30.123+08:00',
      level: 'info',
      event: 'http.request',
      ip: '203.0.113.10',
      path: '/zh',
    });
    expect(Object.hasOwn(record, 'userAgent')).toBe(false);
  });

  it('resolves levels and filters by minimum level', () => {
    expect(resolveLogLevel(undefined)).toBe('info');
    expect(resolveLogLevel('DEBUG')).toBe('debug');
    expect(resolveLogLevel('invalid')).toBe('info');
    expect(shouldLog('debug', 'info')).toBe(false);
    expect(shouldLog('info', 'info')).toBe(true);
    expect(shouldLog('error', 'info')).toBe(true);
  });

  it('routes info to stdout and warn/error to stderr', () => {
    const stdout: string[] = [];
    const stderr: string[] = [];
    const logger = createLogger({
      minLevel: 'warn',
      stdout: { write: chunk => stdout.push(chunk) },
      stderr: { write: chunk => stderr.push(chunk) },
      timeZone: 'UTC',
    });

    logger.info('ignored');
    logger.warn('auth.login.failure', {
      ip: '127.0.0.1',
      reason: 'INVALID_CREDENTIALS',
    });
    logger.error('api.error', { error: 'boom' });

    expect(stdout).toHaveLength(0);
    expect(stderr).toHaveLength(2);
    const warn = JSON.parse(stderr[0]);
    expect(warn.level).toBe('warn');
    expect(warn.event).toBe('auth.login.failure');
    expect(warn.ip).toBe('127.0.0.1');
    expect(warn.reason).toBe('INVALID_CREDENTIALS');
    expect(warn.time.endsWith('+00:00')).toBe(true);
    expect(JSON.parse(stderr[1]).event).toBe('api.error');
  });
});

describe('client IP resolution', () => {
  it('uses the last X-Forwarded-For entry appended by a trusted proxy', () => {
    // A client may send its own X-Forwarded-For value; the trusted proxy
    // appends the address it actually observed as the final entry.
    expect(
      resolveClientIp({
        forwardedFor: '203.0.113.7, 198.51.100.23',
        realIp: '198.51.100.1',
        remoteAddress: '172.17.0.1',
        trustProxy: true,
      }),
    ).toBe('198.51.100.23');
    expect(
      resolveClientIp({
        forwardedFor: '203.0.113.7',
        remoteAddress: '172.17.0.1',
        trustProxy: true,
      }),
    ).toBe('203.0.113.7');
    expect(
      resolveClientIp({
        realIp: '198.51.100.1',
        remoteAddress: '172.17.0.1',
        trustProxy: true,
      }),
    ).toBe('198.51.100.1');
  });

  it('ignores forwarded headers by default and when proxy trust is disabled', () => {
    expect(
      resolveClientIp({
        forwardedFor: '203.0.113.7',
        realIp: '198.51.100.1',
        remoteAddress: '::ffff:172.17.0.2',
      }),
    ).toBe('172.17.0.2');
    expect(
      resolveClientIp({
        forwardedFor: '203.0.113.7',
        remoteAddress: '::ffff:172.17.0.2',
        trustProxy: false,
      }),
    ).toBe('172.17.0.2');
    expect(resolveClientIp({ trustProxy: false })).toBe('unknown');
  });
});
