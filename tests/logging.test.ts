import {
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

import {
  closeFileSink,
  createLogger,
  DEFAULT_LOG_TIMEZONE,
  eventTag,
  formatLogRecord,
  formatLogTime,
  formatPrettyRecord,
  parseLogSize,
  resolveClientIp,
  resolveLogColor,
  resolveLogFileConfig,
  resolveLogFormat,
  resolveLogLevel,
  resolveLogTimeZone,
  shouldLog,
  simplifyUserAgent,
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
      format: 'json',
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

  it('writes human-readable lines by default and keeps JSON optional', () => {
    const stdout: string[] = [];
    const logger = createLogger({
      stdout: { write: chunk => stdout.push(chunk) },
      stderr: { write: () => {} },
      timeZone: 'Asia/Shanghai',
    });
    logger.info('server.start', {
      host: '0.0.0.0',
      port: 8080,
      timeZone: 'Asia/Shanghai',
      logLevel: 'info',
      trustProxy: false,
    });

    expect(stdout[0]).toMatch(
      /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}\.\d{3} \[SERVER {2}\] INFO {2}listening on http:\/\/0\.0\.0\.0:8080 · timezone Asia\/Shanghai · level info · trust proxy off\n$/,
    );
    expect(stdout[0].startsWith('{')).toBe(false);

    const jsonStdout: string[] = [];
    const jsonLogger = createLogger({
      format: 'json',
      stdout: { write: chunk => jsonStdout.push(chunk) },
      stderr: { write: () => {} },
      timeZone: 'UTC',
    });
    jsonLogger.info('server.stop', { signal: 'SIGTERM' });
    expect(JSON.parse(jsonStdout[0])).toMatchObject({
      level: 'info',
      event: 'server.stop',
      signal: 'SIGTERM',
    });
  });
});

describe('pretty log formatting', () => {
  const instant = new Date('2026-12-17T03:32:30.123Z');

  it('formats access logs as compact human-readable lines', () => {
    const line = formatPrettyRecord({
      event: 'http.request',
      fields: {
        method: 'GET',
        path: '/zh',
        status: 200,
        durationMs: 5,
        ip: '203.0.113.10',
      },
      level: 'info',
      time: instant,
      timeZone: 'Asia/Shanghai',
    });

    expect(line).toBe(
      '2026-12-17 11:32:30.123 [HTTP    ] INFO  GET /zh 200 · 5ms · 203.0.113.10',
    );
    expect(line).not.toContain('\x1b[');
  });

  it('condenses user agents in pretty logs while keeping raw JSON fields', () => {
    const line = formatPrettyRecord({
      event: 'http.request',
      fields: {
        method: 'GET',
        path: '/',
        status: 200,
        durationMs: 2,
        ip: '203.0.113.10',
        userAgent:
          'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Mobile Safari/537.36 EdgA/159.0.0.0',
      },
      level: 'info',
      time: instant,
      timeZone: 'Asia/Shanghai',
    });
    expect(line).toBe(
      '2026-12-17 11:32:30.123 [HTTP    ] INFO  GET / 200 · 2ms · 203.0.113.10 · Edge 159 / Android',
    );

    const json = JSON.parse(
      formatLogRecord({
        event: 'http.request',
        fields: {
          method: 'GET',
          path: '/',
          status: 200,
          userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Edg/159.0.0.0',
        },
        level: 'info',
        time: instant,
      }),
    );
    expect(json.userAgent).toContain('Edg/159.0.0.0');
  });

  it('maps event prefixes to log tags and simplifies common user agents', () => {
    expect(eventTag('http.request')).toBe('HTTP');
    expect(eventTag('auth.login.failure')).toBe('AUTH');
    expect(eventTag('server.start')).toBe('SERVER');
    expect(eventTag('mix.create')).toBe('MIX');
    expect(eventTag('tools.layout.save')).toBe('TOOLS');
    expect(eventTag('custom.event')).toBe('CUSTOM');

    expect(
      simplifyUserAgent(
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36 Edg/159.0.0.0',
      ),
    ).toBe('Edge 159 / Windows');
    expect(
      simplifyUserAgent(
        'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/19.1 Safari/605.1.15',
      ),
    ).toBe('Safari 19 / macOS');
    expect(simplifyUserAgent('curl/8.0')).toBe('curl 8');
    expect(simplifyUserAgent('')).toBe('');
  });

  it('resolves LOG_COLOR modes and forces colour when requested', () => {
    expect(resolveLogColor(undefined)).toBe('auto');
    expect(resolveLogColor('ALWAYS')).toBe('always');
    expect(resolveLogColor('never')).toBe('never');
    expect(resolveLogColor('bogus')).toBe('auto');

    const previous = process.env.LOG_COLOR;
    try {
      process.env.LOG_COLOR = 'always';
      const stdout: string[] = [];
      const logger = createLogger({
        stdout: { isTTY: false, write: chunk => stdout.push(chunk) },
        stderr: { write: () => {} },
        timeZone: 'UTC',
      });
      logger.info('server.stop', { signal: 'SIGTERM' });
      expect(stdout[0]).toContain('\x1b[');
      expect(stdout[0]).toContain('SIGTERM');

      process.env.LOG_COLOR = 'never';
      const plain: string[] = [];
      const plainLogger = createLogger({
        stdout: { isTTY: true, write: chunk => plain.push(chunk) },
        stderr: { write: () => {} },
        timeZone: 'UTC',
      });
      plainLogger.info('server.stop', { signal: 'SIGTERM' });
      expect(plain[0]).not.toContain('\x1b[');
    } finally {
      if (previous === undefined) delete process.env.LOG_COLOR;
      else process.env.LOG_COLOR = previous;
    }
  });

  it('formats auth and error events as readable key=value pairs', () => {
    const warn = formatPrettyRecord({
      event: 'auth.login.failure',
      fields: {
        ip: '203.0.113.10',
        reason: 'INVALID_CREDENTIALS',
        username: 'alice',
      },
      level: 'warn',
      time: instant,
      timeZone: 'Asia/Shanghai',
    });
    expect(warn).toBe(
      '2026-12-17 11:32:30.123 [AUTH    ] WARN  auth.login.failure · ip=203.0.113.10 reason=INVALID_CREDENTIALS username=alice',
    );

    const error = formatPrettyRecord({
      event: 'api.error',
      fields: { error: 'Error: boom' },
      level: 'error',
      time: instant,
      timeZone: 'Asia/Shanghai',
    });
    expect(error).toBe(
      '2026-12-17 11:32:30.123 [API     ] ERROR api.error · error="Error: boom"',
    );

    const debug = formatPrettyRecord({
      event: 'http.request',
      fields: {
        aborted: true,
        method: 'GET',
        path: '/api/health',
        status: 499,
        durationMs: 12,
        ip: '127.0.0.1',
        userAgent: 'curl/8.0',
      },
      level: 'debug',
      time: instant,
      timeZone: 'Asia/Shanghai',
      color: true,
    });
    expect(debug).toContain('\x1b[');
    expect(debug).toContain('aborted');
    expect(debug).toContain('curl 8');
    expect(debug).toContain('499');
  });

  it('returns JSON when format is json', () => {
    const input = {
      event: 'server.stop',
      fields: { signal: 'SIGTERM' },
      level: 'info' as const,
      time: instant,
      timeZone: 'Asia/Shanghai',
    };
    expect(
      JSON.parse(formatPrettyRecord({ ...input, format: 'json' })),
    ).toEqual(JSON.parse(formatLogRecord(input)));
  });

  it('resolves log formats with pretty as the default', () => {
    expect(resolveLogFormat(undefined)).toBe('pretty');
    expect(resolveLogFormat('JSON')).toBe('json');
    expect(resolveLogFormat('pretty')).toBe('pretty');
    expect(resolveLogFormat('invalid')).toBe('pretty');
  });
});

describe('log file rotation', () => {
  it('parses byte sizes and clamps the total limit', () => {
    expect(parseLogSize('10m', 1)).toBe(10 * 1024 * 1024);
    expect(parseLogSize('512k', 1)).toBe(512 * 1024);
    expect(parseLogSize('1.5g', 1)).toBe(1.5 * 1024 ** 3);
    expect(parseLogSize('2MiB', 1)).toBe(2 * 1024 * 1024);
    expect(parseLogSize('2048', 1)).toBe(2048);
    expect(parseLogSize('nonsense', 77)).toBe(77);
    expect(parseLogSize('0', 77)).toBe(77);
    expect(parseLogSize(undefined, 77)).toBe(77);

    expect(resolveLogFileConfig({})).toBeNull();
    expect(resolveLogFileConfig({ LOG_DIR: '  ' })).toBeNull();
    expect(resolveLogFileConfig({ LOG_DIR: '/app/logs' })).toEqual({
      dir: '/app/logs',
      maxSizeBytes: 10 * 1024 * 1024,
      maxTotalBytes: 50 * 1024 * 1024,
    });
    expect(
      resolveLogFileConfig({
        LOG_DIR: '/app/logs',
        LOG_MAX_SIZE: '1k',
        LOG_MAX_TOTAL_SIZE: '3k',
      }),
    ).toEqual({ dir: '/app/logs', maxSizeBytes: 1024, maxTotalBytes: 3072 });
    expect(
      resolveLogFileConfig({
        LOG_DIR: '/app/logs',
        LOG_MAX_SIZE: '5m',
        LOG_MAX_TOTAL_SIZE: '1m',
      }),
    ).toEqual({
      dir: '/app/logs',
      maxSizeBytes: 5 * 1024 * 1024,
      maxTotalBytes: 5 * 1024 * 1024,
    });
  });

  it('rotates the active file and caps the total size on disk', () => {
    const dir = mkdtempSync(join(tmpdir(), 'rainzen-log-'));
    try {
      const maxSizeBytes = 400;
      const maxTotalBytes = 1000;
      const logger = createLogger({
        file: { dir, maxSizeBytes, maxTotalBytes },
        format: 'json',
        stderr: { write: () => {} },
        stdout: { write: () => {} },
        timeZone: 'UTC',
      });

      expect(logger.logFile?.file).toBe(join(dir, 'rainzen.log'));
      for (let i = 0; i < 40; i++) {
        logger.info('http.request', {
          durationMs: i,
          ip: '203.0.113.10',
          method: 'GET',
          path: `/item/${i}`,
          status: 200,
          userAgent: `Mozilla/5.0 (X11; Linux x86_64) Chrome/120 Safari/537.36 entry-${i}`,
        });
      }
      logger.close();

      const names = readdirSync(dir).sort();
      const active = names.filter(name => name === 'rainzen.log');
      const archives = names.filter(name => name !== 'rainzen.log');
      expect(active).toHaveLength(1);
      expect(archives.length).toBeGreaterThanOrEqual(2);
      for (const name of archives) {
        expect(name).toMatch(/^rainzen-\d{8}-\d{6}-\d{3}(?:-\d+)?\.log$/);
      }

      let totalBytes = 0;
      for (const name of names) {
        const info = statSync(join(dir, name));
        totalBytes += info.size;
        expect(info.size).toBeLessThanOrEqual(maxSizeBytes);
        const lines = readFileSync(join(dir, name), 'utf8').trim().split('\n');
        for (const line of lines) expect(() => JSON.parse(line)).not.toThrow();
      }
      expect(totalBytes).toBeLessThanOrEqual(maxTotalBytes);

      const activeText = readFileSync(join(dir, 'rainzen.log'), 'utf8');
      expect(activeText).toContain('entry-39');
    } finally {
      rmSync(dir, { force: true, recursive: true });
    }
  });

  it('shares one rotated file between logger instances via LOG_DIR', () => {
    const dir = mkdtempSync(join(tmpdir(), 'rainzen-shared-log-'));
    const previousDir = process.env.LOG_DIR;
    const previousFormat = process.env.LOG_FORMAT;
    try {
      process.env.LOG_DIR = dir;
      process.env.LOG_FORMAT = 'pretty';
      const sink = { write: () => {} };
      const first = createLogger({
        stdout: sink,
        stderr: sink,
        timeZone: 'UTC',
      });
      const second = createLogger({
        stdout: sink,
        stderr: sink,
        timeZone: 'UTC',
      });
      expect(first.logFile?.file).toBe(join(dir, 'rainzen.log'));
      first.info('server.start', {
        host: '0.0.0.0',
        port: 8080,
        timeZone: 'UTC',
        logLevel: 'info',
        trustProxy: false,
      });
      second.info('auth.logout', { ip: '127.0.0.1', userId: 1 });
      closeFileSink();

      const lines = readFileSync(join(dir, 'rainzen.log'), 'utf8')
        .trim()
        .split('\n');
      expect(lines).toHaveLength(2);
      expect(lines[0]).toMatch(
        /\[SERVER {2}\] INFO +listening on http:\/\/0\.0\.0\.0:8080/,
      );
      expect(lines[1]).toMatch(
        /\[AUTH {4}\] INFO +auth\.logout · ip=127\.0\.0\.1 userId=1/,
      );
    } finally {
      closeFileSink();
      if (previousDir === undefined) delete process.env.LOG_DIR;
      else process.env.LOG_DIR = previousDir;
      if (previousFormat === undefined) delete process.env.LOG_FORMAT;
      else process.env.LOG_FORMAT = previousFormat;
      rmSync(dir, { force: true, recursive: true });
    }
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
