import fs from 'node:fs';
import path from 'node:path';

export const DEFAULT_LOG_TIMEZONE = 'Asia/Shanghai';
export const DEFAULT_LOG_LEVEL = 'info';
export const DEFAULT_LOG_FORMAT = 'pretty';
export const DEFAULT_LOG_COLOR = 'auto';
export const DEFAULT_LOG_FILE_NAME = 'rainzen.log';
export const DEFAULT_LOG_MAX_SIZE = '10m';
export const DEFAULT_LOG_MAX_TOTAL_SIZE = '50m';

const LEVEL_WEIGHTS = {
  debug: 10,
  error: 40,
  info: 20,
  warn: 30,
};

const RESERVED_KEYS = new Set(['event', 'level', 'time']);
const formatterCache = new Map();

const ANSI = {
  blue: '\x1b[34m',
  bold: '\x1b[1m',
  cyan: '\x1b[36m',
  dim: '\x1b[2m',
  gray: '\x1b[90m',
  green: '\x1b[32m',
  magenta: '\x1b[35m',
  red: '\x1b[31m',
  reset: '\x1b[0m',
  yellow: '\x1b[33m',
};

const LEVEL_COLORS = {
  debug: ANSI.gray,
  error: `${ANSI.bold}${ANSI.red}`,
  info: ANSI.cyan,
  warn: ANSI.yellow,
};

const EVENT_TAG_WIDTH = 8;

const TAG_BY_PREFIX = {
  api: 'API',
  app: 'APP',
  auth: 'AUTH',
  http: 'HTTP',
  mix: 'MIX',
  server: 'SERVER',
  settings: 'SETTINGS',
  tools: 'TOOLS',
};

const TAG_COLORS = {
  API: ANSI.magenta,
  APP: ANSI.bold,
  AUTH: ANSI.yellow,
  HTTP: ANSI.cyan,
  MIX: ANSI.magenta,
  SERVER: ANSI.green,
  SETTINGS: ANSI.blue,
  TOOLS: ANSI.blue,
};

function getFormatter(timeZone) {
  let formatter = formatterCache.get(timeZone);
  if (!formatter) {
    formatter = new Intl.DateTimeFormat('en-CA', {
      day: '2-digit',
      hour: '2-digit',
      hourCycle: 'h23',
      minute: '2-digit',
      month: '2-digit',
      second: '2-digit',
      timeZone,
      timeZoneName: 'longOffset',
      year: 'numeric',
    });
    formatterCache.set(timeZone, formatter);
  }
  return formatter;
}

function formatOffset(value) {
  if (!value || value === 'GMT') return '+00:00';
  const match = /^GMT([+-])(\d{1,2})(?::?(\d{2}))?$/.exec(value);
  if (!match) return '+00:00';
  return `${match[1]}${match[2].padStart(2, '0')}:${(match[3] || '00').padStart(2, '0')}`;
}

export function resolveLogTimeZone(value) {
  const candidate =
    typeof value === 'string' && value.trim()
      ? value.trim()
      : DEFAULT_LOG_TIMEZONE;

  try {
    getFormatter(candidate);
    return candidate;
  } catch {
    return DEFAULT_LOG_TIMEZONE;
  }
}

export function resolveLogLevel(value) {
  const candidate = typeof value === 'string' ? value.trim().toLowerCase() : '';
  return Object.hasOwn(LEVEL_WEIGHTS, candidate)
    ? candidate
    : DEFAULT_LOG_LEVEL;
}

export function resolveLogFormat(value) {
  const candidate = typeof value === 'string' ? value.trim().toLowerCase() : '';
  return candidate === 'json' ? 'json' : DEFAULT_LOG_FORMAT;
}

export function resolveLogColor(value) {
  const candidate = typeof value === 'string' ? value.trim().toLowerCase() : '';
  if (candidate === 'always' || candidate === 'never') return candidate;
  return DEFAULT_LOG_COLOR;
}

/** Short category tag shown in pretty logs, e.g. http.request -> HTTP. */
export function eventTag(event) {
  const prefix = String(event ?? 'app')
    .split('.')[0]
    .toLowerCase();
  return (
    TAG_BY_PREFIX[prefix] ?? prefix.slice(0, EVENT_TAG_WIDTH).toUpperCase()
  );
}

/**
 * Condenses a User-Agent string to "Browser major / OS" for console logs
 * (e.g. "Edge 159 / Windows", "Chrome 159 / Android", "curl 8.0").
 */
export function simplifyUserAgent(value) {
  const ua = String(value ?? '').trim();
  if (!ua) return '';

  let browser = '';
  const edge = /(?:Edg|EdgA|EdgiOS)\/([\d.]+)/.exec(ua);
  const opera = /(?:OPR|OPT)\/([\d.]+)/.exec(ua);
  const chrome = /(?:Chrome|CriOS)\/([\d.]+)/.exec(ua);
  const firefox = /(?:Firefox|FxiOS)\/([\d.]+)/.exec(ua);
  const safari = /Version\/([\d.]+).*Safari/.exec(ua);

  if (edge) browser = `Edge ${edge[1].split('.')[0]}`;
  else if (opera) browser = `Opera ${opera[1].split('.')[0]}`;
  else if (chrome) browser = `Chrome ${chrome[1].split('.')[0]}`;
  else if (firefox) browser = `Firefox ${firefox[1].split('.')[0]}`;
  else if (safari) browser = `Safari ${safari[1].split('.')[0]}`;
  else {
    const token = /^([\w.+-]+)\/?([\d.]+)?/.exec(ua);
    browser = token
      ? `${token[1]}${token[2] ? ` ${token[2].split('.')[0]}` : ''}`.slice(
          0,
          24,
        )
      : '';
  }

  let os = '';
  if (/Windows NT/i.test(ua)) os = 'Windows';
  else if (/Android/i.test(ua)) os = 'Android';
  else if (/iPhone|iPad|iPod/i.test(ua)) os = 'iOS';
  else if (/Mac OS X|Macintosh/i.test(ua)) os = 'macOS';
  else if (/Linux|X11/i.test(ua)) os = 'Linux';

  if (browser && os) return `${browser} / ${os}`;
  return browser || os || ua.slice(0, 24);
}

export function shouldLog(level, minLevel) {
  const weight = LEVEL_WEIGHTS[level] ?? LEVEL_WEIGHTS.info;
  const minimum = LEVEL_WEIGHTS[minLevel] ?? LEVEL_WEIGHTS.info;
  return weight >= minimum;
}

const SIZE_PATTERN = /^(\d+(?:\.\d+)?)\s*(b|k|kb|kib|m|mb|mib|g|gb|gib)?$/i;
const SIZE_UNITS = {
  b: 1,
  g: 1024 ** 3,
  gb: 1024 ** 3,
  gib: 1024 ** 3,
  k: 1024,
  kb: 1024,
  kib: 1024,
  m: 1024 ** 2,
  mb: 1024 ** 2,
  mib: 1024 ** 2,
};

// Parses byte counts such as `524288`, `512k`, `10m`, `10MB` or `1g`
// (1k = 1024 bytes). Invalid or non-positive values return the fallback.
export function parseLogSize(value, fallbackBytes = 0) {
  if (typeof value === 'number' && Number.isFinite(value) && value > 0) {
    return Math.floor(value);
  }
  const match =
    typeof value === 'string' ? SIZE_PATTERN.exec(value.trim()) : null;
  if (!match) return fallbackBytes;
  const unit = (match[2] || 'b').toLowerCase();
  const bytes = Math.floor(Number(match[1]) * SIZE_UNITS[unit]);
  return Number.isFinite(bytes) && bytes > 0 ? bytes : fallbackBytes;
}

// Returns the log-file configuration derived from the environment, or null
// when LOG_DIR is empty/unset (console-only logging).
export function resolveLogFileConfig(env = {}) {
  const dir = typeof env.LOG_DIR === 'string' ? env.LOG_DIR.trim() : '';
  if (!dir) return null;

  const defaultMaxSize = parseLogSize(DEFAULT_LOG_MAX_SIZE, 10 * 1024 * 1024);
  const defaultMaxTotal = parseLogSize(
    DEFAULT_LOG_MAX_TOTAL_SIZE,
    50 * 1024 * 1024,
  );
  const maxSizeBytes = parseLogSize(env.LOG_MAX_SIZE, defaultMaxSize);
  const maxTotalBytes = Math.max(
    parseLogSize(env.LOG_MAX_TOTAL_SIZE, defaultMaxTotal),
    maxSizeBytes,
  );

  return { dir, maxSizeBytes, maxTotalBytes };
}

function buildLogRecord({
  time = new Date(),
  level = 'info',
  event,
  fields = {},
  timeZone = DEFAULT_LOG_TIMEZONE,
} = {}) {
  const record = {
    time: formatLogTime(time, timeZone),
    level,
    event,
  };

  if (fields && typeof fields === 'object') {
    for (const [key, value] of Object.entries(fields)) {
      if (value === undefined || RESERVED_KEYS.has(key)) continue;
      record[key] = value;
    }
  }

  return record;
}

export function formatLogTime(
  date = new Date(),
  timeZone = DEFAULT_LOG_TIMEZONE,
) {
  const safeDate = Number.isNaN(date.getTime()) ? new Date() : date;
  const zone = resolveLogTimeZone(timeZone);
  const parts = getFormatter(zone).formatToParts(safeDate);
  const values = {};

  for (const part of parts) {
    if (part.type !== 'literal') values[part.type] = part.value;
  }

  const millis = String(safeDate.getMilliseconds()).padStart(3, '0');
  const offset = formatOffset(values.timeZoneName);

  return `${values.year}-${values.month}-${values.day}T${values.hour}:${values.minute}:${values.second}.${millis}${offset}`;
}

export function formatLogRecord(options = {}) {
  const record = buildLogRecord(options);

  try {
    return JSON.stringify(record);
  } catch {
    return JSON.stringify({
      time: record.time,
      level: record.level,
      event: record.event,
    });
  }
}

function paint(color, code, text) {
  return color ? `${code}${text}${ANSI.reset}` : text;
}

function formatPrettyTime(isoTime) {
  // '2026-12-17T11:32:30.123+08:00' → '2026-12-17 11:32:30.123'
  return isoTime.length >= 23
    ? `${isoTime.slice(0, 10)} ${isoTime.slice(11, 23)}`
    : isoTime;
}

function quoteFieldValue(value) {
  if (typeof value === 'string') {
    return value === '' || /[\s"=]/.test(value) ? JSON.stringify(value) : value;
  }
  if (typeof value === 'number' || typeof value === 'boolean') {
    return String(value);
  }
  try {
    return JSON.stringify(value);
  } catch {
    return String(value);
  }
}

function formatFieldPairs(record, excluded = [], color = false) {
  const pairs = [];
  for (const [key, value] of Object.entries(record)) {
    if (RESERVED_KEYS.has(key) || excluded.includes(key)) continue;
    if (value === undefined) continue;
    const rendered = quoteFieldValue(value);
    const text = paint(color && key === 'error', ANSI.red, rendered);
    pairs.push(`${paint(color, ANSI.dim, key)}=${text}`);
  }
  return pairs.join(' ');
}

function formatHttpRequest(record, color) {
  const statusCode = Number(record.status);
  const statusColor = !color
    ? ''
    : statusCode >= 500
      ? ANSI.red
      : statusCode >= 400
        ? ANSI.yellow
        : statusCode >= 200 && statusCode < 400
          ? ANSI.green
          : '';
  const statusText = String(record.status ?? '-');
  const method = paint(color, ANSI.bold, String(record.method ?? 'GET'));
  const separator = paint(color, ANSI.dim, ' · ');
  const parts = [
    `${method} ${record.path ?? '/'} ${paint(Boolean(statusColor), statusColor, statusText)}`,
  ];

  if (record.durationMs !== undefined) {
    parts.push(paint(color, ANSI.dim, `${record.durationMs}ms`));
  }
  if (record.aborted) parts.push(paint(color, ANSI.yellow, 'aborted'));
  if (record.ip !== undefined) parts.push(String(record.ip));
  if (record.userAgent) {
    const agent = simplifyUserAgent(record.userAgent);
    if (agent) parts.push(paint(color, ANSI.dim, agent));
  }

  const extras = formatFieldPairs(
    record,
    ['method', 'path', 'status', 'durationMs', 'aborted', 'ip', 'userAgent'],
    color,
  );
  if (extras) parts.push(extras);

  return parts.join(separator);
}

function formatServerStart(record, color) {
  const host = record.host ?? '0.0.0.0';
  const port = record.port ?? '';
  const details = [];
  if (record.timeZone) details.push(`timezone ${record.timeZone}`);
  if (record.logLevel) details.push(`level ${record.logLevel}`);
  if (record.trustProxy !== undefined) {
    details.push(record.trustProxy ? 'trust proxy on' : 'trust proxy off');
  }

  const parts = [`listening on http://${host}:${port}`, ...details];
  const extras = formatFieldPairs(
    record,
    ['host', 'port', 'timeZone', 'logLevel', 'trustProxy'],
    color,
  );
  if (extras) parts.push(extras);

  return parts.join(' · ');
}

// Human-readable single line: `TIME [TAG] LEVEL  message · key=value …`,
// e.g. `2026-12-20 09:52:47.120 [HTTP  ] INFO   GET /api/auth/me 200 · 8ms
// · 212.107.28.52 · Edge 159 / Windows`. `format: 'json'` keeps the
// machine-readable JSON-lines output instead.
export function formatPrettyRecord(options = {}) {
  const { color = false, format = DEFAULT_LOG_FORMAT, ...input } = options;
  if (format === 'json') return formatLogRecord(input);

  const record = buildLogRecord(input);
  const level = String(record.level);
  const levelLabel = level.toUpperCase().padEnd(5, ' ');
  const tag = eventTag(record.event);
  const tagLabel = `[${tag.padEnd(EVENT_TAG_WIDTH, ' ')}]`;

  let body;
  if (record.event === 'http.request') {
    body = formatHttpRequest(record, color);
  } else if (record.event === 'server.start') {
    body = formatServerStart(record, color);
  } else {
    const fields = formatFieldPairs(record, [], color);
    const eventLabel = paint(color, ANSI.bold, String(record.event));
    body = fields ? `${eventLabel} · ${fields}` : eventLabel;
  }

  const levelColor = LEVEL_COLORS[level];
  const tagColor = color ? TAG_COLORS[tag] || ANSI.bold : '';
  const timeLabel = paint(color, ANSI.dim, formatPrettyTime(record.time));
  const tagText = paint(Boolean(tagColor), tagColor, tagLabel);
  const levelText = paint(color && Boolean(levelColor), levelColor, levelLabel);
  const head = `${timeLabel} ${tagText} ${levelText} ${body}`;
  return body ? head : head.trimEnd();
}

function pad(value, width = 2) {
  return String(value).padStart(width, '0');
}

function archiveTimestamp(date = new Date()) {
  return `${date.getUTCFullYear()}${pad(date.getUTCMonth() + 1)}${pad(date.getUTCDate())}-${pad(date.getUTCHours())}${pad(date.getUTCMinutes())}${pad(date.getUTCSeconds())}-${pad(date.getUTCMilliseconds(), 3)}`;
}

const ARCHIVE_PATTERN = /^rainzen-\d{8}-\d{6}-\d{3}(?:-\d+)?\.log$/;

// Size-based rotating file sink: writes `rainzen.log` inside `dir`, renames it
// to `rainzen-<UTC timestamp>.log` when it would exceed `maxSizeBytes`, and
// deletes the oldest archives so the directory never exceeds `maxTotalBytes`
// (a full `maxSizeBytes` is always reserved for the active file).
export function createFileSink(config = {}, hooks = {}) {
  const dir = typeof config.dir === 'string' ? config.dir.trim() : '';
  if (!dir) return null;

  const maxSizeBytes = Math.max(
    1,
    parseLogSize(config.maxSizeBytes, parseLogSize(DEFAULT_LOG_MAX_SIZE, 0)),
  );
  const maxTotalBytes = Math.max(
    maxSizeBytes,
    parseLogSize(
      config.maxTotalBytes,
      parseLogSize(DEFAULT_LOG_MAX_TOTAL_SIZE, 0),
    ),
  );
  const activePath = path.join(dir, DEFAULT_LOG_FILE_NAME);
  const onError = typeof hooks.onError === 'function' ? hooks.onError : null;

  let fd = null;
  let size = 0;
  let archives = [];
  let broken = false;
  let pending = [];
  let flushing = false;
  let scheduled = null;
  let closed = false;

  function fail(error) {
    if (broken) return;
    broken = true;
    pending = [];
    if (scheduled !== null) {
      clearImmediate(scheduled);
      scheduled = null;
    }
    try {
      if (fd !== null) fs.closeSync(fd);
    } catch {}
    fd = null;
    onError?.(error);
  }

  function listArchives() {
    const found = [];
    let entries = [];
    try {
      entries = fs.readdirSync(dir);
    } catch {
      entries = [];
    }
    for (const name of entries) {
      if (!ARCHIVE_PATTERN.test(name)) continue;
      try {
        const stats = fs.statSync(path.join(dir, name));
        if (stats.isFile()) found.push({ name, size: stats.size });
      } catch {}
    }
    found.sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
    archives = found;
  }

  function prune() {
    const archiveBudget = Math.max(0, maxTotalBytes - maxSizeBytes);
    let archiveTotal = archives.reduce((sum, item) => sum + item.size, 0);
    while (archives.length > 0 && archiveTotal > archiveBudget) {
      const oldest = archives.shift();
      try {
        fs.unlinkSync(path.join(dir, oldest.name));
        archiveTotal -= oldest.size;
      } catch {
        break;
      }
    }
  }

  function openActive() {
    fd = fs.openSync(activePath, 'a');
    size = fs.fstatSync(fd).size;
  }

  function closeFd() {
    try {
      if (fd !== null) fs.closeSync(fd);
    } catch {}
    fd = null;
  }

  function rotate() {
    closeFd();
    try {
      const stamp = archiveTimestamp();
      let target = path.join(dir, `rainzen-${stamp}.log`);
      for (let n = 1; fs.existsSync(target); n++) {
        target = path.join(dir, `rainzen-${stamp}-${n}.log`);
      }
      if (fs.existsSync(activePath)) fs.renameSync(activePath, target);
      openActive();
      listArchives();
      prune();
    } catch (error) {
      fail(error);
    }
  }

  // 把同一事件循环周期内积压的日志行合并成连续批次，仅在单批超出阈值时切分轮转。
  function takeNextBatch() {
    if (pending.length === 0) return null;
    if (size > 0 && size + pending[0].bytes > maxSizeBytes) {
      rotate();
      if (broken || fd === null) return null;
    }

    let total = 0;
    let count = 0;
    while (count < pending.length) {
      const next = pending[count].bytes;
      if (count > 0 && size + total + next > maxSizeBytes) break;
      total += next;
      count += 1;
    }

    const items = pending.splice(0, count);
    return {
      buffer: Buffer.from(items.map(item => item.text).join(''), 'utf8'),
      bytes: total,
    };
  }

  function flushSync() {
    if (scheduled !== null) {
      clearImmediate(scheduled);
      scheduled = null;
    }
    while (!broken && fd !== null && pending.length > 0) {
      const batch = takeNextBatch();
      if (!batch) break;
      try {
        fs.writeSync(fd, batch.buffer);
        size += batch.bytes;
      } catch (error) {
        fail(error);
        break;
      }
    }
  }

  function flushAsync() {
    scheduled = null;
    if (flushing || broken || closed || fd === null || pending.length === 0) {
      return;
    }
    const batch = takeNextBatch();
    if (!batch) return;

    flushing = true;
    const currentFd = fd;
    size += batch.bytes;
    fs.write(currentFd, batch.buffer, 0, batch.buffer.length, null, error => {
      flushing = false;
      if (error) {
        fail(error);
        return;
      }
      if (closed) {
        flushSync();
        closeFd();
        return;
      }
      if (pending.length > 0 && scheduled === null) {
        scheduled = setImmediate(flushAsync);
        scheduled.unref?.();
      }
    });
  }

  function close() {
    closed = true;
    if (flushing) return;
    flushSync();
    closeFd();
  }

  function write(line) {
    if (broken || closed || fd === null) return;
    const text = `${line}\n`;
    pending.push({ bytes: Buffer.byteLength(text), text });
    if (!flushing && scheduled === null) {
      scheduled = setImmediate(flushAsync);
      scheduled.unref?.();
    }
  }

  function info() {
    return {
      dir,
      file: activePath,
      maxSizeBytes,
      maxTotalBytes,
      size,
      archives: archives.map(item => item.name),
    };
  }

  try {
    fs.mkdirSync(dir, { recursive: true });
    listArchives();
    openActive();
    prune();
  } catch (error) {
    fail(error);
    return null;
  }

  return { write, close, info };
}

const FILE_SINK_SYMBOL = Symbol.for('rainzen.logging.fileSink');

function normalizeFileConfig(config) {
  const maxSizeBytes = parseLogSize(
    config.maxSizeBytes,
    parseLogSize(DEFAULT_LOG_MAX_SIZE, 10 * 1024 * 1024),
  );
  return {
    dir: config.dir,
    maxSizeBytes,
    maxTotalBytes: Math.max(
      parseLogSize(
        config.maxTotalBytes,
        parseLogSize(DEFAULT_LOG_MAX_TOTAL_SIZE, 50 * 1024 * 1024),
      ),
      maxSizeBytes,
    ),
  };
}

// One shared sink per process so the wrapper (`server.mjs`) and the bundled
// Astro server (which carries its own copy of this module) append to the same
// file without competing rotation state.
function getSharedFileSink(config) {
  const key = `${path.resolve(config.dir)}|${config.maxSizeBytes}|${config.maxTotalBytes}`;
  const holder = globalThis[FILE_SINK_SYMBOL];
  if (holder && holder.key === key) return holder.sink;
  if (holder?.sink) {
    try {
      holder.sink.close();
    } catch {}
  }
  const sink = createFileSink(config, {
    onError(error) {
      try {
        process.stderr.write(
          `[rainzen] file logging disabled (${config.dir}): ${error?.message || error}\n`,
        );
      } catch {}
    },
  });
  globalThis[FILE_SINK_SYMBOL] = { key, sink };
  return sink;
}

export function closeFileSink() {
  const holder = globalThis[FILE_SINK_SYMBOL];
  if (!holder) return;
  try {
    holder.sink?.close?.();
  } catch {}
  delete globalThis[FILE_SINK_SYMBOL];
}

export function createLogger(options = {}) {
  const timeZone = resolveLogTimeZone(options.timeZone);
  const minLevel = resolveLogLevel(options.minLevel);
  const format = resolveLogFormat(options.format ?? process.env.LOG_FORMAT);
  const stdout = options.stdout || process.stdout;
  const stderr = options.stderr || process.stderr;

  let fileSink = null;
  let ownsSink = false;
  if (options.file && typeof options.file === 'object') {
    fileSink = createFileSink(normalizeFileConfig(options.file), {
      onError(error) {
        try {
          stderr.write(
            `[rainzen] file logging disabled (${options.file.dir}): ${error?.message || error}\n`,
          );
        } catch {}
      },
    });
    ownsSink = true;
  } else if (options.file !== false && options.file !== null) {
    const fileConfig = resolveLogFileConfig(process.env);
    if (fileConfig) fileSink = getSharedFileSink(fileConfig);
  }

  function streamColor(stream) {
    if (options.color !== undefined) return Boolean(options.color);
    const mode = resolveLogColor(options.colorMode ?? process.env.LOG_COLOR);
    if (mode === 'always') return true;
    if (mode === 'never') return false;
    return Boolean(stream?.isTTY) && !process.env.NO_COLOR;
  }

  function write(level, event, fields) {
    if (!shouldLog(level, minLevel)) return;
    const input = {
      fields,
      level,
      event,
      time: new Date(),
      timeZone,
    };
    const stream = level === 'warn' || level === 'error' ? stderr : stdout;
    stream.write(
      `${formatPrettyRecord({ ...input, format, color: streamColor(stream) })}\n`,
    );
    if (fileSink) {
      fileSink.write(formatPrettyRecord({ ...input, format, color: false }));
    }
  }

  return {
    timeZone,
    minLevel,
    format,
    logFile: fileSink ? fileSink.info() : null,
    debug(event, fields) {
      write('debug', event, fields);
    },
    error(event, fields) {
      write('error', event, fields);
    },
    info(event, fields) {
      write('info', event, fields);
    },
    warn(event, fields) {
      write('warn', event, fields);
    },
    close() {
      if (ownsSink) fileSink?.close();
    },
  };
}

function headerValue(value) {
  if (Array.isArray(value)) return value[0];
  return typeof value === 'string' ? value : undefined;
}

function normalizeIp(value) {
  const raw = (headerValue(value) || '').trim().slice(0, 100);
  if (!raw) return 'unknown';
  return raw.startsWith('::ffff:') ? raw.slice(7) : raw;
}

function lastForwardedValue(value) {
  const raw = Array.isArray(value) ? value.join(',') : headerValue(value);
  if (!raw) return undefined;
  const parts = raw
    .split(',')
    .map(part => part.trim())
    .filter(Boolean);
  return parts.length > 0 ? parts[parts.length - 1] : undefined;
}

export function resolveClientIp({
  forwardedFor,
  realIp,
  remoteAddress,
  trustProxy = false,
} = {}) {
  if (trustProxy) {
    // Proxies append the address they received the request from, so the last
    // X-Forwarded-For entry is the one the trusted proxy observed. Earlier
    // entries are client-controlled and must not be used for rate limiting.
    const forwarded = lastForwardedValue(forwardedFor);
    if (forwarded) return normalizeIp(forwarded);

    const real = lastForwardedValue(realIp);
    if (real) return normalizeIp(real);
  }

  return normalizeIp(remoteAddress);
}
