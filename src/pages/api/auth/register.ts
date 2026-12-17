import type { APIRoute } from 'astro';

import {
  assertRegisterAllowed,
  getClientIp,
  hashPassword,
  issueSession,
  validatePassword,
  validateUsername,
} from '@/lib/server/auth';
import { isRegistrationAllowed } from '@/lib/server/config';
import { createUser } from '@/lib/server/db';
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

    if (!isRegistrationAllowed()) {
      throw new AppError('REGISTRATION_CLOSED', 403);
    }

    assertRegisterAllowed(ip);

    const body = await readJsonObject(request);
    if (typeof body.username === 'string') {
      attemptedUsername = truncate(body.username.trim(), 64);
    }
    const username = validateUsername(body.username);
    const password = validatePassword(body.password);

    const passwordHash = await hashPassword(password);
    const user = createUser(username, passwordHash);

    const session = issueSession(user.id);
    setSessionCookie(cookies, session.token, session.maxAgeSeconds);

    logger.info('auth.register.success', {
      ip,
      userId: user.id,
      username: user.username,
    });

    return jsonResponse({ user }, 201);
  } catch (error) {
    const reason = error instanceof AppError ? error.code : 'INTERNAL';
    logger.warn('auth.register.failure', {
      ip,
      reason,
      username: attemptedUsername,
      ...(error instanceof AppError ? {} : { error: errorDetails(error) }),
    });
    return handleApiError(error);
  }
};
