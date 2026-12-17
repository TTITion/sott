import {
  createLogger,
  resolveLogLevel,
  resolveLogTimeZone,
} from './logging.js';

export type { LogFields, LogLevel } from './logging.js';

export const logTimeZone = resolveLogTimeZone(process.env.TZ);
export const logLevel = resolveLogLevel(process.env.LOG_LEVEL);

export const logger = createLogger({
  minLevel: logLevel,
  timeZone: logTimeZone,
});

export function truncate(
  value: string | null | undefined,
  maxLength = 300,
): string | undefined {
  if (!value) return undefined;
  const trimmed = value.trim();
  if (!trimmed) return undefined;
  return trimmed.length > maxLength
    ? `${trimmed.slice(0, maxLength)}...`
    : trimmed;
}

export function errorDetails(error: unknown, maxLength = 500): string {
  const message =
    error instanceof Error ? `${error.name}: ${error.message}` : String(error);
  return message.length > maxLength
    ? `${message.slice(0, maxLength)}...`
    : message;
}
