import type { APIRoute } from 'astro';

import { getClientIp, revokeSession } from '@/lib/server/auth';
import { AppError, assertSameOrigin, handleApiError } from '@/lib/server/http';
import { logger } from '@/lib/server/logger';
import {
  clearSessionCookie,
  getOptionalUser,
  getSessionToken,
} from '@/lib/server/session';

export const prerender = false;

export const POST: APIRoute = async ({ cookies, request }) => {
  const ip = getClientIp(request);

  try {
    assertSameOrigin(request);
    const user = getOptionalUser(cookies);
    revokeSession(getSessionToken(cookies));
    clearSessionCookie(cookies);

    logger.info('auth.logout', {
      ip,
      userId: user?.id,
      username: user?.username,
    });

    return new Response(null, {
      headers: { 'Cache-Control': 'no-store' },
      status: 204,
    });
  } catch (error) {
    logger.warn('auth.logout.failure', {
      ip,
      reason: error instanceof AppError ? error.code : 'INTERNAL',
    });
    return handleApiError(error);
  }
};
