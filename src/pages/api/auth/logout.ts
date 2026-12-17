import type { APIRoute } from 'astro';

import { revokeSession } from '@/lib/server/auth';
import { assertSameOrigin, handleApiError } from '@/lib/server/http';
import { clearSessionCookie, getSessionToken } from '@/lib/server/session';

export const prerender = false;

export const POST: APIRoute = async ({ cookies, request }) => {
  try {
    assertSameOrigin(request);
    revokeSession(getSessionToken(cookies));
    clearSessionCookie(cookies);

    return new Response(null, {
      headers: { 'Cache-Control': 'no-store' },
      status: 204,
    });
  } catch (error) {
    return handleApiError(error);
  }
};
