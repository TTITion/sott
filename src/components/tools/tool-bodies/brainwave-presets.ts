import type { MessageKey } from '@/i18n';

export interface BrainwavePreset {
  baseFrequency: number;
  beatFrequency: number;
  name: string;
}

export const BRAINWAVE_PRESETS: Array<BrainwavePreset> = [
  { baseFrequency: 100, beatFrequency: 2, name: 'Delta (Deep Sleep) 2 Hz' },
  { baseFrequency: 100, beatFrequency: 5, name: 'Theta (Meditation) 5 Hz' },
  { baseFrequency: 100, beatFrequency: 10, name: 'Alpha (Relaxation) 10 Hz' },
  { baseFrequency: 100, beatFrequency: 20, name: 'Beta (Focus) 20 Hz' },
  { baseFrequency: 100, beatFrequency: 40, name: 'Gamma (Cognition) 40 Hz' },
  { baseFrequency: 440, beatFrequency: 10, name: 'Custom' },
];

export const BRAINWAVE_PRESET_KEYS: Record<string, MessageKey> = {
  'Delta (Deep Sleep) 2 Hz': 'brainwavePresets.delta',
  'Theta (Meditation) 5 Hz': 'brainwavePresets.theta',
  'Alpha (Relaxation) 10 Hz': 'brainwavePresets.alpha',
  'Beta (Focus) 20 Hz': 'brainwavePresets.beta',
  'Gamma (Cognition) 40 Hz': 'brainwavePresets.gamma',
  Custom: 'brainwavePresets.custom',
};

export function clampFrequency(
  value: number,
  min: number,
  max: number,
  fallback: number,
): number {
  if (!Number.isFinite(value)) return fallback;
  return Math.min(max, Math.max(min, value));
}

export function computeBinauralFrequencies(
  baseFrequency: number,
  beatFrequency: number,
) {
  const safeBeat = clampFrequency(beatFrequency, 0.1, 40, 10);
  const minBase = Math.max(20, safeBeat / 2 + 1);
  const safeBase = clampFrequency(baseFrequency, minBase, 1500, 440);
  return {
    leftFrequency: safeBase - safeBeat / 2,
    rightFrequency: safeBase + safeBeat / 2,
  };
}
