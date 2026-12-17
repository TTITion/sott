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

export const prerender = false;

export const POST: APIRoute = async ({ cookies, request }) => {
  try {
    assertSameOrigin(request);

    if (!isRegistrationAllowed()) {
      throw new AppError('REGISTRATION_CLOSED', 403);
    }

    assertRegisterAllowed(getClientIp(request));

    const body = await readJsonObject(request);
    const username = validateUsername(body.username);
    const password = validatePassword(body.password);

    const passwordHash = await hashPassword(password);
    const user = createUser(username, passwordHash);

    const session = issueSession(user.id);
    setSessionCookie(cookies, session.token, session.maxAgeSeconds);

    return jsonResponse({ user }, 201);
  } catch (error) {
    return handleApiError(error);
  }
};
