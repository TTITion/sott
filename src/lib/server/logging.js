export const DEFAULT_LOG_TIMEZONE = 'Asia/Shanghai';
export const DEFAULT_LOG_LEVEL = 'info';

const LEVEL_WEIGHTS = {
  debug: 10,
  error: 40,
  info: 20,
  warn: 30,
};

const RESERVED_KEYS = new Set(['event', 'level', 'time']);
const formatterCache = new Map();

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

export function shouldLog(level, minLevel) {
  const weight = LEVEL_WEIGHTS[level] ?? LEVEL_WEIGHTS.info;
  const minimum = LEVEL_WEIGHTS[minLevel] ?? LEVEL_WEIGHTS.info;
  return weight >= minimum;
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

export function formatLogRecord({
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

export function createLogger(options = {}) {
  const timeZone = resolveLogTimeZone(options.timeZone);
  const minLevel = resolveLogLevel(options.minLevel);
  const stdout = options.stdout || process.stdout;
  const stderr = options.stderr || process.stderr;

  function write(level, event, fields) {
    if (!shouldLog(level, minLevel)) return;
    const line = formatLogRecord({
      fields,
      level,
      event,
      time: new Date(),
      timeZone,
    });
    const stream = level === 'warn' || level === 'error' ? stderr : stdout;
    stream.write(`${line}\n`);
  }

  return {
    timeZone,
    minLevel,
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
