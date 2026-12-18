import { Howler } from 'howler';

let tap: { analyser: AnalyserNode; source: GainNode } | null = null;

/**
 * Lazily taps Howler's master gain with an AnalyserNode so visualisers react
 * to the real audio being played (the sum of every active layer, after
 * per-sound and global volume). Returns null until Howler has created its
 * AudioContext (i.e. before the first playback attempt).
 */
export function getMixAnalyser(): AnalyserNode | null {
  const ctx = Howler.ctx as AudioContext | null | undefined;
  const master = Howler.masterGain as GainNode | null | undefined;

  if (!ctx || !master || typeof ctx.createAnalyser !== 'function') return null;

  if (tap && tap.source === master && tap.analyser.context === ctx) {
    return tap.analyser;
  }

  try {
    const analyser = ctx.createAnalyser();
    analyser.fftSize = 512;
    analyser.smoothingTimeConstant = 0.72;
    analyser.minDecibels = -88;
    analyser.maxDecibels = -22;
    master.connect(analyser);
    tap = { analyser, source: master };
    return analyser;
  } catch {
    return null;
  }
}
