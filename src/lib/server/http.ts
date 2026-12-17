import { JSON_BODY_LIMIT_BYTES } from './config';
import { errorDetails, logger } from './logger';

export type ErrorCode =
  | 'FORBIDDEN_ORIGIN'
  | 'INTERNAL'
  | 'INVALID_CREDENTIALS'
  | 'INVALID_INPUT'
  | 'INVALID_NAME'
  | 'INVALID_PASSWORD'
  | 'INVALID_SNAPSHOT'
  | 'INVALID_USERNAME'
  | 'MIX_LIMIT_REACHED'
  | 'MIX_NOT_FOUND'
  | 'NOT_FOUND'
  | 'PAYLOAD_TOO_LARGE'
  | 'RATE_LIMITED'
  | 'REGISTRATION_CLOSED'
  | 'UNAUTHENTICATED'
  | 'UNSUPPORTED_MEDIA_TYPE'
  | 'USERNAME_TAKEN';

export class AppError extends Error {
  code: ErrorCode;
  status: number;
  headers?: Record<string, string>;

  constructor(
    code: ErrorCode,
    status: number,
    options: { cause?: unknown; headers?: Record<string, string> } = {},
  ) {
    super(code, { cause: options.cause });
    this.name = 'AppError';
    this.code = code;
    this.status = status;
    this.headers = options.headers;
  }
}

const BASE_HEADERS = {
  'Cache-Control': 'no-store',
  'X-Content-Type-Options': 'nosniff',
};

export function jsonResponse(
  data: unknown,
  status = 200,
  headers: Record<string, string> = {},
): Response {
  return new Response(JSON.stringify(data), {
    headers: {
      ...BASE_HEADERS,
      'Content-Type': 'application/json; charset=utf-8',
      ...headers,
    },
    status,
  });
}

export function errorResponse(
  code: ErrorCode,
  status: number,
  headers: Record<string, string> = {},
): Response {
  return jsonResponse({ error: code }, status, headers);
}

export function handleApiError(error: unknown): Response {
  if (error instanceof AppError) {
    return errorResponse(error.code, error.status, error.headers);
  }

  logger.error('api.error', { error: errorDetails(error) });
  return errorResponse('INTERNAL', 500);
}

function getExpectedOrigin(request: Request): string | null {
  const forwardedHost = request.headers.get('x-forwarded-host')?.split(',')[0];
  const forwardedProto = request.headers
    .get('x-forwarded-proto')
    ?.split(',')[0];
  const requestedOrigin = new URL(request.url).origin;

  if (forwardedHost) {
    return `${forwardedProto || 'https'}://${forwardedHost.trim()}`;
  }

  const siteUrl = process.env.SITE_URL?.trim();
  if (siteUrl) {
    try {
      return new URL(siteUrl).origin;
    } catch {
      // Fall through to request origin.
    }
  }

  return requestedOrigin;
}

/**
 * Blocks cross-site state-changing requests. SameSite=Lax cookies are the
 * primary CSRF defence; this check is defense in depth for browsers that send
 * an Origin header.
 */
export function assertSameOrigin(request: Request): void {
  if (['GET', 'HEAD', 'OPTIONS'].includes(request.method.toUpperCase())) {
    return;
  }

  const origin = request.headers.get('origin');
  const fetchSite = request.headers.get('sec-fetch-site');

  if (fetchSite === 'cross-site') {
    throw new AppError('FORBIDDEN_ORIGIN', 403);
  }

  if (!origin) return;

  let normalized: string;
  try {
    normalized = new URL(origin).origin;
  } catch {
    throw new AppError('FORBIDDEN_ORIGIN', 403);
  }

  if (normalized !== 'null' && normalized !== getExpectedOrigin(request)) {
    throw new AppError('FORBIDDEN_ORIGIN', 403);
  }

  if (origin === 'null') throw new AppError('FORBIDDEN_ORIGIN', 403);
}

export async function readJsonObject(
  request: Request,
  maxBytes: number = JSON_BODY_LIMIT_BYTES,
): Promise<Record<string, unknown>> {
  const contentType = request.headers.get('content-type') || '';
  if (!contentType.toLowerCase().startsWith('application/json')) {
    throw new AppError('UNSUPPORTED_MEDIA_TYPE', 415);
  }

  const contentLength = Number(request.headers.get('content-length') || '0');
  if (Number.isFinite(contentLength) && contentLength > maxBytes) {
    throw new AppError('PAYLOAD_TOO_LARGE', 413);
  }

  let body: ArrayBuffer;
  try {
    body = await request.arrayBuffer();
  } catch (error) {
    throw new AppError('INVALID_INPUT', 400, { cause: error });
  }

  if (body.byteLength > maxBytes) {
    throw new AppError('PAYLOAD_TOO_LARGE', 413);
  }

  if (body.byteLength === 0) {
    throw new AppError('INVALID_INPUT', 400);
  }

  let parsed: unknown;
  try {
    const text = new TextDecoder().decode(body);
    parsed = JSON.parse(text);
  } catch (error) {
    throw new AppError('INVALID_INPUT', 400, { cause: error });
  }

  if (
    typeof parsed !== 'object' ||
    parsed === null ||
    Array.isArray(parsed) ||
    Object.getPrototypeOf(parsed) !== Object.prototype
  ) {
    throw new AppError('INVALID_INPUT', 400);
  }

  return parsed as Record<string, unknown>;
}
