import {
  type MixSnapshot,
  legacyVolumesToSnapshot,
  parseSnapshot,
} from './mix';

export interface Preset {
  id: string;
  label: string;
  snapshot: MixSnapshot;
}

function makePresetId(): string {
  return typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export function migratePresetState(
  persistedState: unknown,
  version: number,
): { presets: Array<Preset>; [key: string]: unknown } {
  const persisted = (persistedState ?? {}) as Record<string, unknown> & {
    presets?: Array<Record<string, unknown>>;
  };
  const rawPresets = Array.isArray(persisted.presets) ? persisted.presets : [];

  if (version >= 2) {
    return { ...persisted, presets: rawPresets as unknown as Array<Preset> };
  }

  const presets: Array<Preset> = [];

  for (const raw of rawPresets) {
    if (!raw || typeof raw !== 'object') continue;

    const rawLabel = typeof raw.label === 'string' ? raw.label.trim() : '';
    const label = Array.from(rawLabel).slice(0, 60).join('') || 'Untitled';
    const id = typeof raw.id === 'string' && raw.id ? raw.id : makePresetId();

    let snapshot: MixSnapshot | null = null;

    if ('snapshot' in raw) {
      const parsed = parseSnapshot(raw.snapshot);
      if (parsed.ok) snapshot = parsed.snapshot;
    } else if (raw.sounds && typeof raw.sounds === 'object') {
      // Version 0/1 stored `sounds` as Record<soundId, volume>.
      snapshot = legacyVolumesToSnapshot(raw.sounds as Record<string, unknown>);
    }

    if (!snapshot) continue;
    presets.push({ id, label, snapshot });
  }

  return { ...persisted, presets };
}
