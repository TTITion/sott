import type { APIRoute } from 'astro';

import { authenticate, getClientIp, issueSession } from '@/lib/server/auth';
import {
  assertSameOrigin,
  handleApiError,
  jsonResponse,
  readJsonObject,
} from '@/lib/server/http';
import { setSessionCookie } from '@/lib/server/session';

export const prerender = false;

export const POST: APIRoute = async ({ cookies, request }) => {
  try {
    assertSameOrigin(request);

    const body = await readJsonObject(request);
    const ip = getClientIp(request);
    const { user } = await authenticate(body.username, body.password, ip);

    const session = issueSession(user.id);
    setSessionCookie(cookies, session.token, session.maxAgeSeconds);

    return jsonResponse({ user });
  } catch (error) {
    return handleApiError(error);
  }
};
