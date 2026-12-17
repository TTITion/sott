import crypto from 'node:crypto';
import type { APIRoute } from 'astro';

import { validateMixName } from '@/lib/server/auth';
import { createMix, listMixes } from '@/lib/server/db';
import {
  AppError,
  assertSameOrigin,
  handleApiError,
  jsonResponse,
  readJsonObject,
} from '@/lib/server/http';
import {
  encodeSnapshot,
  toApiMix,
  validateSnapshotInput,
} from '@/lib/server/mixes';
import { requireUser } from '@/lib/server/session';

export const prerender = false;

export const GET: APIRoute = ({ cookies }) => {
  try {
    const user = requireUser(cookies);
    const mixes = listMixes(user.id)
      .map(row => {
        try {
          return toApiMix(row);
        } catch (error) {
          console.error(`[api] Skipping unreadable mix ${row.id}:`, error);
          return null;
        }
      })
      .filter((mix): mix is NonNullable<typeof mix> => mix !== null);

    return jsonResponse({ mixes });
  } catch (error) {
    return handleApiError(error);
  }
};

export const POST: APIRoute = async ({ cookies, request }) => {
  try {
    assertSameOrigin(request);
    const user = requireUser(cookies);

    const body = await readJsonObject(request);
    const allowedKeys = new Set(['name', 'snapshot']);
    if (
      Object.keys(body).some(key => !allowedKeys.has(key)) ||
      !('name' in body) ||
      !('snapshot' in body)
    ) {
      throw new AppError('INVALID_INPUT', 400);
    }

    const name = validateMixName(body.name);
    const snapshot = validateSnapshotInput(body.snapshot);

    const row = createMix({
      id: crypto.randomUUID(),
      name,
      snapshot: encodeSnapshot(snapshot),
      userId: user.id,
    });

    return jsonResponse({ mix: toApiMix(row) }, 201);
  } catch (error) {
    return handleApiError(error);
  }
};
