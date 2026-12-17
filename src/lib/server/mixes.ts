import { type MixSnapshot, parseSnapshot, serializeSnapshot } from '@/lib/mix';

import type { MixRecord } from './db';
import { AppError } from './http';

export interface ApiMix {
  createdAt: string;
  id: string;
  name: string;
  snapshot: MixSnapshot;
  updatedAt: string;
}

export function toApiMix(row: MixRecord): ApiMix {
  let snapshot: unknown;
  try {
    snapshot = JSON.parse(row.snapshot);
  } catch (error) {
    throw new AppError('INTERNAL', 500, { cause: error });
  }

  const parsed = parseSnapshot(snapshot);
  if (!parsed.ok) {
    throw new AppError('INTERNAL', 500);
  }

  return {
    createdAt: row.createdAt,
    id: row.id,
    name: row.name,
    snapshot: parsed.snapshot,
    updatedAt: row.updatedAt,
  };
}

export function validateSnapshotInput(input: unknown): MixSnapshot {
  const result = parseSnapshot(input);
  if (!result.ok) {
    if (result.error === 'PAYLOAD_TOO_LARGE') {
      throw new AppError('PAYLOAD_TOO_LARGE', 413);
    }
    throw new AppError('INVALID_SNAPSHOT', 400);
  }
  return result.snapshot;
}

export function encodeSnapshot(snapshot: MixSnapshot): string {
  return serializeSnapshot(snapshot);
}
