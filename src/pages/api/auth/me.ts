import type { APIRoute } from 'astro';

import { AppError, handleApiError, jsonResponse } from '@/lib/server/http';
import { getOptionalUser } from '@/lib/server/session';

export const prerender = false;

export const GET: APIRoute = ({ cookies }) => {
  try {
    const user = getOptionalUser(cookies);
    if (!user) throw new AppError('UNAUTHENTICATED', 401);
    return jsonResponse({ user });
  } catch (error) {
    return handleApiError(error);
  }
};
