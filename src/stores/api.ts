export class ApiError extends Error {
  code: string;
  status: number;

  constructor(code: string, status: number) {
    super(code);
    this.name = 'ApiError';
    this.code = code;
    this.status = status;
  }
}

interface ApiRequestOptions {
  body?: unknown;
  method?: 'DELETE' | 'GET' | 'PATCH' | 'POST' | 'PUT';

  signal?: AbortSignal;
}

export async function apiRequest<T>(
  url: string,
  options: ApiRequestOptions = {},
): Promise<T> {
  const { body, method = 'GET', signal } = options;

  let response: Response;
  try {
    response = await fetch(url, {
      body: body === undefined ? undefined : JSON.stringify(body),
      credentials: 'same-origin',
      headers:
        body === undefined ? undefined : { 'Content-Type': 'application/json' },
      method,
      signal,
    });
  } catch (error) {
    if (signal?.aborted) throw error;
    throw new ApiError('NETWORK', 0);
  }

  if (response.status === 204) return undefined as T;

  let data: unknown = null;
  try {
    data = await response.json();
  } catch {
    // Non-JSON error responses are mapped to a generic error below.
  }

  if (!response.ok) {
    const code =
      data &&
      typeof data === 'object' &&
      'error' in data &&
      typeof (data as { error?: unknown }).error === 'string'
        ? (data as { error: string }).error
        : 'INTERNAL';
    throw new ApiError(code, response.status);
  }

  return data as T;
}

export function getErrorCode(error: unknown): string {
  if (error instanceof ApiError) return error.code;
  return 'INTERNAL';
}
