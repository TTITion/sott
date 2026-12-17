import type { APIRoute } from 'astro';

import { getClientIp, validateMixName } from '@/lib/server/auth';
import { deleteMix, getMix, updateMix } from '@/lib/server/db';
import {
  AppError,
  assertSameOrigin,
  handleApiError,
  jsonResponse,
  readJsonObject,
} from '@/lib/server/http';
import { logger } from '@/lib/server/logger';
import {
  encodeSnapshot,
  toApiMix,
  validateSnapshotInput,
} from '@/lib/server/mixes';
import { requireUser } from '@/lib/server/session';

export const prerender = false;

function getMixId(params: Record<string, string | undefined>): string {
  const id = params.id;
  if (!id || id.length > 64) throw new AppError('MIX_NOT_FOUND', 404);
  return id;
}

export const GET: APIRoute = ({ cookies, params }) => {
  try {
    const user = requireUser(cookies);
    const row = getMix(user.id, getMixId(params));
    if (!row) throw new AppError('MIX_NOT_FOUND', 404);
    return jsonResponse({ mix: toApiMix(row) });
  } catch (error) {
    return handleApiError(error);
  }
};

export const PATCH: APIRoute = async ({ cookies, params, request }) => {
  try {
    assertSameOrigin(request);
    const user = requireUser(cookies);
    const id = getMixId(params);

    const body = await readJsonObject(request);
    const allowedKeys = new Set(['name', 'snapshot']);
    const keys = Object.keys(body);

    if (
      keys.length === 0 ||
      keys.some(key => !allowedKeys.has(key)) ||
      !('name' in body || 'snapshot' in body)
    ) {
      throw new AppError('INVALID_INPUT', 400);
    }

    const name = 'name' in body ? validateMixName(body.name) : undefined;
    const snapshot =
      'snapshot' in body ? validateSnapshotInput(body.snapshot) : undefined;

    const row = updateMix({
      id,
      name,
      snapshot: snapshot ? encodeSnapshot(snapshot) : undefined,
      userId: user.id,
    });

    logger.info('mix.update', {
      ip: getClientIp(request),
      mixId: row.id,
      name: row.name,
      nameChanged: name !== undefined,
      snapshotChanged: snapshot !== undefined,
      userId: user.id,
    });

    return jsonResponse({ mix: toApiMix(row) });
  } catch (error) {
    return handleApiError(error);
  }
};

export const DELETE: APIRoute = ({ cookies, params, request }) => {
  try {
    assertSameOrigin(request);
    const user = requireUser(cookies);
    const id = getMixId(params);

    if (!deleteMix(user.id, id)) throw new AppError('MIX_NOT_FOUND', 404);

    logger.info('mix.delete', {
      ip: getClientIp(request),
      mixId: id,
      userId: user.id,
    });

    return new Response(null, {
      headers: { 'Cache-Control': 'no-store' },
      status: 204,
    });
  } catch (error) {
    return handleApiError(error);
  }
};
