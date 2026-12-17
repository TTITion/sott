export const DEFAULT_LOG_TIMEZONE: string;
export const DEFAULT_LOG_LEVEL: LogLevel;

export type LogLevel = 'debug' | 'info' | 'warn' | 'error';
export type LogFields = Record<string, unknown>;

export interface Logger {
  timeZone: string;
  minLevel: LogLevel;
  debug(event: string, fields?: LogFields): void;
  info(event: string, fields?: LogFields): void;
  warn(event: string, fields?: LogFields): void;
  error(event: string, fields?: LogFields): void;
}

export function resolveLogTimeZone(value?: string): string;
export function resolveLogLevel(value?: string): LogLevel;
export function shouldLog(level: LogLevel, minLevel: LogLevel): boolean;
export function formatLogTime(date?: Date, timeZone?: string): string;
export function formatLogRecord(options: {
  time?: Date;
  level?: LogLevel;
  event: string;
  fields?: LogFields;
  timeZone?: string;
}): string;
export function createLogger(options?: {
  timeZone?: string;
  minLevel?: string;
  stdout?: { write(chunk: string): unknown };
  stderr?: { write(chunk: string): unknown };
}): Logger;
export function resolveClientIp(options: {
  forwardedFor?: string | string[];
  realIp?: string | string[];
  remoteAddress?: string;
  trustProxy?: boolean;
}): string;
