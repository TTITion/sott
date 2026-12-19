import { afterEach, describe, expect, it } from 'vitest';

import { isTrustedProxyEnabled } from '@/lib/server/config';
import { AppError, assertSameOrigin, readJsonObject } from '@/lib/server/http';

const ENV_KEYS = ['SITE_URL', 'TRUST_PROXY'] as const;
const originalEnv = Object.fromEntries(
  ENV_KEYS.map(key => [key, process.env[key]]),
);

afterEach(() => {
  for (const key of ENV_KEYS) {
    const value = originalEnv[key];
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
});

function expectAppError(fn: () => unknown, code: string, status?: number) {
  try {
    fn();
  } catch (error) {
    expect(error).toBeInstanceOf(AppError);
    expect((error as AppError).code).toBe(code);
    if (status !== undefined) expect((error as AppError).status).toBe(status);
    return;
  }
  throw new Error(`Expected ${code} to be thrown`);
}

function jsonPost(
  body: BodyInit | null,
  headers: Record<string, string> = {},
): Request {
  return new Request('http://internal.local/api/auth/login', {
    body,
    duplex: 'half',
    headers: { 'content-type': 'application/json', ...headers },
    method: 'POST',
  } as RequestInit);
}

function streamBody(chunks: string[], onCancel?: () => void) {
  let index = 0;
  return new ReadableStream<Uint8Array>({
    cancel() {
      onCancel?.();
    },
    pull(controller) {
      if (index >= chunks.length) {
        controller.close();
        return;
      }
      controller.enqueue(new TextEncoder().encode(chunks[index]));
      index += 1;
    },
  });
}

describe('TRUST_PROXY default', () => {
  it('is disabled unless TRUST_PROXY is explicitly enabled', () => {
    delete process.env.TRUST_PROXY;
    expect(isTrustedProxyEnabled()).toBe(false);

    process.env.TRUST_PROXY = 'false';
    expect(isTrustedProxyEnabled()).toBe(false);

    process.env.TRUST_PROXY = 'true';
    expect(isTrustedProxyEnabled()).toBe(true);

    process.env.TRUST_PROXY = '1';
    expect(isTrustedProxyEnabled()).toBe(true);

    process.env.TRUST_PROXY = 'off';
    expect(isTrustedProxyEnabled()).toBe(false);
  });
});

describe('readJsonObject', () => {
  it('parses a regular JSON object body', async () => {
    const parsed = await readJsonObject(
      jsonPost(JSON.stringify({ username: 'alice' })),
    );
    expect(parsed).toEqual({ username: 'alice' });
  });

  it('rejects an oversized declared Content-Length with 413', async () => {
    const request = jsonPost(JSON.stringify({ value: 'x'.repeat(64) }), {
      'content-length': '999',
    });

    await expect(readJsonObject(request, 64)).rejects.toMatchObject({
      code: 'PAYLOAD_TOO_LARGE',
      status: 413,
    });
  });

  it('stops reading a streamed body (no Content-Length) once the limit is exceeded', async () => {
    let cancelled = false;
    const chunk = 'x'.repeat(1024);
    // Indefinite stream: the old arrayBuffer() implementation would keep
    // buffering until the client stopped sending.
    const body = streamBody(
      Array.from({ length: 1000 }, () => chunk),
      () => {
        cancelled = true;
      },
    );
    const request = jsonPost(body);

    await expect(readJsonObject(request, 4096)).rejects.toMatchObject({
      code: 'PAYLOAD_TOO_LARGE',
      status: 413,
    });
    await Promise.resolve();
    expect(cancelled).toBe(true);
  });

  it('accepts a body exactly at the limit and rejects one byte over', async () => {
    const payload = JSON.stringify({ value: 'x'.repeat(40) });
    const bytes = new TextEncoder().encode(payload).byteLength;

    await expect(
      readJsonObject(jsonPost(payload), bytes),
    ).resolves.toMatchObject({ value: 'x'.repeat(40) });

    await expect(
      readJsonObject(jsonPost(payload), bytes - 1),
    ).rejects.toMatchObject({ code: 'PAYLOAD_TOO_LARGE', status: 413 });
  });

  it('rejects empty or missing bodies and non-object JSON', async () => {
    await expect(readJsonObject(jsonPost(''))).rejects.toMatchObject({
      code: 'INVALID_INPUT',
      status: 400,
    });
    await expect(readJsonObject(jsonPost(null))).rejects.toMatchObject({
      code: 'INVALID_INPUT',
      status: 400,
    });
    await expect(readJsonObject(jsonPost('[1,2,3]'))).rejects.toMatchObject({
      code: 'INVALID_INPUT',
      status: 400,
    });
  });

  it('still requires application/json', async () => {
    const request = new Request('http://internal.local/api/auth/login', {
      body: '{}',
      headers: { 'content-type': 'text/plain' },
      method: 'POST',
    });
    await expect(readJsonObject(request)).rejects.toMatchObject({
      code: 'UNSUPPORTED_MEDIA_TYPE',
      status: 415,
    });
  });
});

describe('assertSameOrigin', () => {
  function request(
    origin: string | undefined,
    headers: Record<string, string> = {},
    url = 'http://internal.local/api/mixes',
  ) {
    const allHeaders: Record<string, string> = { ...headers };
    if (origin !== undefined) allHeaders.origin = origin;
    return new Request(url, { headers: allHeaders, method: 'POST' });
  }

  it('uses SITE_URL as the expected origin and ignores forwarded headers', () => {
    process.env.SITE_URL = 'https://rainzen.example.com';
    delete process.env.TRUST_PROXY;

    expect(() =>
      assertSameOrigin(request('https://rainzen.example.com')),
    ).not.toThrow();

    expectAppError(
      () =>
        assertSameOrigin(
          request('https://evil.example', {
            'x-forwarded-host': 'evil.example',
            'x-forwarded-proto': 'https',
          }),
        ),
      'FORBIDDEN_ORIGIN',
      403,
    );
  });

  it('ignores X-Forwarded-Host when TRUST_PROXY is disabled', () => {
    delete process.env.SITE_URL;
    delete process.env.TRUST_PROXY;

    expectAppError(
      () =>
        assertSameOrigin(
          request('https://evil.example', {
            'x-forwarded-host': 'evil.example',
            'x-forwarded-proto': 'https',
          }),
        ),
      'FORBIDDEN_ORIGIN',
      403,
    );
    expect(() =>
      assertSameOrigin(request('http://internal.local')),
    ).not.toThrow();
  });

  it('honours the last X-Forwarded-Host/Proto from a trusted proxy', () => {
    delete process.env.SITE_URL;
    process.env.TRUST_PROXY = 'true';

    expect(() =>
      assertSameOrigin(
        request('https://rainzen.example.com', {
          'x-forwarded-host': 'evil.example, rainzen.example.com',
          'x-forwarded-proto': 'http, https',
        }),
      ),
    ).not.toThrow();

    expectAppError(
      () =>
        assertSameOrigin(
          request('https://evil.example', {
            'x-forwarded-host': 'rainzen.example.com',
            'x-forwarded-proto': 'https',
          }),
        ),
      'FORBIDDEN_ORIGIN',
      403,
    );
  });

  it('keeps allowing requests without Origin but rejects Sec-Fetch-Site cross-site', () => {
    process.env.SITE_URL = 'https://rainzen.example.com';
    expect(() => assertSameOrigin(request(undefined))).not.toThrow();
    expectAppError(
      () =>
        assertSameOrigin(
          request(undefined, { 'sec-fetch-site': 'cross-site' }),
        ),
      'FORBIDDEN_ORIGIN',
      403,
    );
  });
});
