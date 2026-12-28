import { JSON_BODY_LIMIT_BYTES, isTrustedProxyEnabled } from './config';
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

function lastHeaderValue(value: string | null): string | undefined {
  if (!value) return undefined;
  const parts = value
    .split(',')
    .map(part => part.trim())
    .filter(Boolean);
  return parts.length > 0 ? parts[parts.length - 1] : undefined;
}

function getExpectedOrigin(request: Request): string {
  const siteUrl = process.env.SITE_URL?.trim();
  if (siteUrl) {
    try {
      return new URL(siteUrl).origin;
    } catch {
      // Fall through to the request/forwarded origin.
    }
  }

  if (isTrustedProxyEnabled()) {
    const forwardedHost = lastHeaderValue(
      request.headers.get('x-forwarded-host'),
    );
    if (forwardedHost) {
      const forwardedProto = lastHeaderValue(
        request.headers.get('x-forwarded-proto'),
      );
      return `${forwardedProto === 'http' ? 'http' : 'https'}://${forwardedHost}`;
    }
  }

  return new URL(request.url).origin;
}

/**
 * Blocks cross-site state-changing requests. SameSite=Lax cookies are the
 * primary CSRF defence; this check is defense in depth for browsers that send
 * an Origin header. Forwarded host/proto headers are only honoured when
 * TRUST_PROXY is enabled (and SITE_URL is unset), so a directly exposed
 * instance cannot be tricked into trusting client-supplied forwarding headers.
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

  if (!origin) {
    // 若浏览器明确发送了非同源的 Sec-Fetch-Site，则在缺失 Origin 时也拒绝。
    if (fetchSite && fetchSite !== 'same-origin' && fetchSite !== 'none') {
      throw new AppError('FORBIDDEN_ORIGIN', 403);
    }
    return;
  }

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

async function readBodyWithLimit(
  request: Request,
  maxBytes: number,
): Promise<Uint8Array> {
  const stream = request.body;
  if (!stream) return new Uint8Array(0);

  const reader = stream.getReader();
  const chunks: Uint8Array[] = [];
  let received = 0;

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (!value) continue;
      received += value.byteLength;
      if (received > maxBytes) {
        // Stop reading as soon as the limit is crossed. The response is sent
        // with 413 while the remainder of the upload is discarded.
        reader.cancel().catch(() => {});
        throw new AppError('PAYLOAD_TOO_LARGE', 413);
      }
      chunks.push(value);
    }
  } catch (error) {
    if (error instanceof AppError) throw error;
    throw new AppError('INVALID_INPUT', 400, { cause: error });
  }

  if (chunks.length === 0) return new Uint8Array(0);
  if (chunks.length === 1) return chunks[0];

  const body = new Uint8Array(received);
  let offset = 0;
  for (const chunk of chunks) {
    body.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return body;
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

  // Enforce the limit while streaming: Content-Length can be omitted (chunked
  // transfer encoding) or forged, so the body must never be buffered without
  // an upper bound.
  const body = await readBodyWithLimit(request, maxBytes);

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
