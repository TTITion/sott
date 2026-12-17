import type { APIRoute } from 'astro';

import { getDb } from '@/lib/server/db';
import { handleApiError, jsonResponse } from '@/lib/server/http';

export const prerender = false;

export const GET: APIRoute = () => {
  try {
    getDb().prepare('SELECT 1').get();
    return jsonResponse({ ok: true });
  } catch (error) {
    return handleApiError(error);
  }
};
