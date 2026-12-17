import type { APIRoute } from 'astro';

import { authenticate, getClientIp, issueSession } from '@/lib/server/auth';
import {
  AppError,
  assertSameOrigin,
  handleApiError,
  jsonResponse,
  readJsonObject,
} from '@/lib/server/http';
import { setSessionCookie } from '@/lib/server/session';
import { errorDetails, logger, truncate } from '@/lib/server/logger';

export const prerender = false;

export const POST: APIRoute = async ({ cookies, request }) => {
  const ip = getClientIp(request);
  let attemptedUsername: string | undefined;

  try {
    assertSameOrigin(request);

    const body = await readJsonObject(request);
    if (typeof body.username === 'string') {
      attemptedUsername = truncate(body.username.trim(), 64);
    }
    const { user } = await authenticate(body.username, body.password, ip);

    const session = issueSession(user.id);
    setSessionCookie(cookies, session.token, session.maxAgeSeconds);

    logger.info('auth.login.success', {
      ip,
      userId: user.id,
      username: user.username,
    });

    return jsonResponse({ user });
  } catch (error) {
    const reason = error instanceof AppError ? error.code : 'INTERNAL';
    logger.warn('auth.login.failure', {
      ip,
      reason,
      username: attemptedUsername,
      ...(error instanceof AppError ? {} : { error: errorDetails(error) }),
    });
    return handleApiError(error);
  }
};
