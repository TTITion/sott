export const DEFAULT_LOG_TIMEZONE: string;
export const DEFAULT_LOG_LEVEL: LogLevel;
export const DEFAULT_LOG_FORMAT: LogFormat;
export const DEFAULT_LOG_COLOR: LogColor;
export const DEFAULT_LOG_FILE_NAME: string;
export const DEFAULT_LOG_MAX_SIZE: string;
export const DEFAULT_LOG_MAX_TOTAL_SIZE: string;

export type LogLevel = 'debug' | 'info' | 'warn' | 'error';
export type LogFormat = 'pretty' | 'json';
export type LogColor = 'auto' | 'always' | 'never';
export type LogFields = Record<string, unknown>;

export interface LogFileConfig {
  dir: string;
  maxSizeBytes?: number | string;
  maxTotalBytes?: number | string;
}

export interface ResolvedLogFileConfig {
  dir: string;
  maxSizeBytes: number;
  maxTotalBytes: number;
}

export interface LogFileInfo {
  dir: string;
  file: string;
  maxSizeBytes: number;
  maxTotalBytes: number;
  size: number;
  archives: string[];
}

export interface Logger {
  timeZone: string;
  minLevel: LogLevel;
  format: LogFormat;
  logFile: LogFileInfo | null;
  debug(event: string, fields?: LogFields): void;
  info(event: string, fields?: LogFields): void;
  warn(event: string, fields?: LogFields): void;
  error(event: string, fields?: LogFields): void;
  close(): void;
}

export function resolveLogTimeZone(value?: string): string;
export function resolveLogLevel(value?: string): LogLevel;
export function resolveLogFormat(value?: string): LogFormat;
export function resolveLogColor(value?: string): LogColor;
export function eventTag(event?: string): string;
export function simplifyUserAgent(value?: string | string[]): string;
export function shouldLog(level: LogLevel, minLevel: LogLevel): boolean;
export function parseLogSize(
  value: number | string | undefined,
  fallbackBytes?: number,
): number;
export function resolveLogFileConfig(
  env?: Record<string, string | undefined>,
): ResolvedLogFileConfig | null;
export function formatLogTime(date?: Date, timeZone?: string): string;
export function formatLogRecord(options: {
  time?: Date;
  level?: LogLevel;
  event: string;
  fields?: LogFields;
  timeZone?: string;
}): string;
export function formatPrettyRecord(options: {
  time?: Date;
  level?: LogLevel;
  event: string;
  fields?: LogFields;
  timeZone?: string;
  format?: LogFormat;
  color?: boolean;
}): string;
export function createFileSink(
  config?: Partial<LogFileConfig>,
  hooks?: { onError?: (error: unknown) => void },
): {
  write(line: string): void;
  close(): void;
  info(): LogFileInfo;
} | null;
export function closeFileSink(): void;
export function createLogger(options?: {
  timeZone?: string;
  minLevel?: string;
  format?: string;
  color?: boolean;
  colorMode?: string;
  stdout?: { write(chunk: string): unknown; isTTY?: boolean };
  stderr?: { write(chunk: string): unknown; isTTY?: boolean };
  file?: Partial<LogFileConfig> | false | null;
}): Logger;
export function resolveClientIp(options: {
  forwardedFor?: string | string[];
  realIp?: string | string[];
  remoteAddress?: string;
  trustProxy?: boolean;
}): string;
