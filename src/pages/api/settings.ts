import type { APIRoute } from 'astro';

import { getUserSettings, saveUserSettings } from '@/lib/server/db';
import {
  AppError,
  assertSameOrigin,
  handleApiError,
  jsonResponse,
  readJsonObject,
} from '@/lib/server/http';
import { logger } from '@/lib/server/logger';
import { requireUser } from '@/lib/server/session';
import { sanitizeSyncedSettings } from '@/lib/settings-sync';

export const prerender = false;

export const GET: APIRoute = ({ cookies }) => {
  try {
    const user = requireUser(cookies);
    const raw = getUserSettings(user.id);
    let settings = null;

    if (raw) {
      try {
        settings = sanitizeSyncedSettings(JSON.parse(raw));
      } catch {
        settings = null;
      }
    }

    return jsonResponse({ settings });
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
    if (keys.length !== 1 || keys[0] !== 'settings') {
      throw new AppError('INVALID_INPUT', 400);
    }

    const settings = sanitizeSyncedSettings(body.settings);
    if (!settings) throw new AppError('INVALID_INPUT', 400);

    saveUserSettings(user.id, JSON.stringify(settings));
    logger.info('settings.save', {
      artStyle: settings.artStyle,
      theme: settings.theme,
      userId: user.id,
    });

    return jsonResponse({ settings });
  } catch (error) {
    return handleApiError(error);
  }
};
