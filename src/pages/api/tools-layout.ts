import type { APIRoute } from 'astro';

import { getToolLayout, saveToolLayout } from '@/lib/server/db';
import {
  AppError,
  assertSameOrigin,
  handleApiError,
  jsonResponse,
  readJsonObject,
} from '@/lib/server/http';
import { logger } from '@/lib/server/logger';
import { requireUser } from '@/lib/server/session';
import { sanitizeToolLayout } from '@/lib/tools';

export const prerender = false;

export const GET: APIRoute = ({ cookies }) => {
  try {
    const user = requireUser(cookies);
    const stored = getToolLayout(user.id);
    const layout = stored === null ? null : sanitizeToolLayout(stored);

    return jsonResponse({ layout });
  } catch (error) {
    return handleApiError(error);
  }
};

export const PUT: APIRoute = async ({ cookies, request }) => {
  try {
    assertSameOrigin(request);
    const user = requireUser(cookies);

    const body = await readJsonObject(request);
    const keys = Object.keys(body);
    if (keys.some(key => key !== 'layout') || !('layout' in body)) {
      throw new AppError('INVALID_INPUT', 400);
    }

    const layout = sanitizeToolLayout(body.layout);
    if (!layout) throw new AppError('INVALID_INPUT', 400);

    saveToolLayout(user.id, layout);
    logger.info('tools.layout.save', { count: layout.length, userId: user.id });

    return jsonResponse({ layout });
  } catch (error) {
    return handleApiError(error);
  }
};
