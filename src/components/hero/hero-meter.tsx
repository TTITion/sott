import { useEffect, useRef } from 'react';

import { useIsPlaying } from '@/hooks/use-is-playing';
import { getMixAnalyser } from '@/lib/audio-analyser';
import { useSettingsStore } from '@/stores/settings';

import styles from './hero-meter.module.css';

const DOT_COUNT = 21;
const CENTER = Math.floor(DOT_COUNT / 2);
const DOT_R = 1.85;
const MIN_GAP = 2.6;
const MIN_WIDTH = DOT_COUNT * DOT_R * 2 + (DOT_COUNT - 1) * MIN_GAP;
const MAX_AMP = 10.5;
/** Spring-return gravity pulls every dot cleanly back to the centre line. */
const SPRING = -0.115;
const DAMPING = 0.88;
const SETTLE_EPS = 0.08;

interface DotColors {
  accent: string;
  amber: string;
}

function readColors(el: HTMLElement): DotColors {
  const style = getComputedStyle(el);

  return {
    accent: style.getPropertyValue('--color-accent').trim() || '#38bdf8',
    amber: style.getPropertyValue('--color-amber').trim() || '#f5b041',
  };
}

/**
 * Dot-matrix spectrum slot inside the hero play capsule: 21 dots sit on the
 * centre line (the middle one amber and slightly larger), and while audio is
 * audible each dot hops up or down like a raindrop whenever its frequency
 * band rises, then springs back to the centre. Colours follow the active
 * theme tokens so Obsidian and Alabaster each keep their own accent pair.
 */
export function HeroMeter() {
  const isPlaying = useIsPlaying();
  const volume = useSettingsStore(state => state.globalVolume);
  const live = isPlaying && volume > 0.001;

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const wrapRef = useRef<HTMLSpanElement>(null);
  const syncRef = useRef<(() => void) | null>(null);
  const stateRef = useRef({ isPlaying, volume });
  stateRef.current = { isPlaying, volume };

  useEffect(() => {
    const canvas = canvasRef.current;
    const wrap = wrapRef.current;
    if (!canvas || !wrap) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    let reduced = motionQuery.matches;
    let visible = true;
    let frame = 0;
    let width = 0;
    let height = 0;
    let colors = readColors(wrap);

    const pos = new Float32Array(DOT_COUNT);
    const vel = new Float32Array(DOT_COUNT);
    const dirSign = new Int8Array(DOT_COUNT);
    const prevBin = new Float32Array(DOT_COUNT);
    const cooldown = new Float32Array(DOT_COUNT);
    for (let i = 0; i < DOT_COUNT; i++) {
      dirSign[i] = i % 2 === 0 ? -1 : 1;
    }

    let freqData: Uint8Array<ArrayBuffer> | null = null;

    const resetDots = () => {
      pos.fill(0);
      vel.fill(0);
      prevBin.fill(0);
      cooldown.fill(0);
    };

    const measure = () => {
      width = canvas.clientWidth;
      height = canvas.clientHeight;
    };

    const paint = () => {
      if (width <= 0 || height <= 0) return;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const pixelWidth = Math.max(1, Math.round(width * dpr));
      const pixelHeight = Math.max(1, Math.round(height * dpr));
      if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
        canvas.width = pixelWidth;
        canvas.height = pixelHeight;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      const midY = height / 2;
      // Fit all 21 dots to the slot without clipping: below MIN_WIDTH the dot
      // radius shrinks proportionally, and the gap always expands to fill the
      // measured width so idle and playing states share one fixed layout.
      const fit = Math.min(1, width / MIN_WIDTH);
      const dotR = DOT_R * fit;
      const gap = Math.max(
        MIN_GAP * fit,
        Math.min(5.4, (width - DOT_COUNT * dotR * 2) / (DOT_COUNT - 1)),
      );
      const totalW = DOT_COUNT * dotR * 2 + (DOT_COUNT - 1) * gap;
      const startX = (width - totalW) / 2 + dotR;

      ctx.globalAlpha = 1;

      for (let i = 0; i < DOT_COUNT; i++) {
        const isCenter = i === CENTER;
        const cx = startX + i * (dotR * 2 + gap);
        const cy = midY + (reduced ? 0 : pos[i]);
        const r = isCenter ? dotR + 0.5 * fit : dotR;

        ctx.fillStyle = isCenter ? colors.amber : colors.accent;
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    /** Advances the spring physics; returns true while any dot still moves. */
    const step = (playing: boolean, analyser: AnalyserNode | null): boolean => {
      if (reduced) {
        resetDots();
        return false;
      }

      if (playing && analyser) {
        if (!freqData || freqData.length !== analyser.frequencyBinCount) {
          freqData = new Uint8Array(
            new ArrayBuffer(analyser.frequencyBinCount),
          );
        }
        analyser.getByteFrequencyData(freqData);
        const bins = freqData.length;

        for (let i = 0; i < DOT_COUNT; i++) {
          const dist = Math.abs(i - CENTER) / CENTER;
          const envelope = 0.48 + 0.52 * Math.cos(dist * Math.PI * 0.46);
          const bin = Math.min(bins - 1, 1 + Math.floor(dist * 34));
          const raw = freqData[bin] / 255;
          const delta = Math.max(0, raw - prevBin[i]);
          prevBin[i] = raw * 0.85 + prevBin[i] * 0.15;

          if (cooldown[i] > 0) cooldown[i] -= 1;

          // Crisp impulse only when a dot passes back near the centre line.
          if (
            Math.abs(pos[i]) <= 0.4 &&
            Math.abs(vel[i]) < 0.45 &&
            cooldown[i] <= 0
          ) {
            const energy = raw * envelope;
            if (delta > 0.014 || Math.random() < 0.045 + energy * 0.095) {
              const impulse = Math.min(1, energy * 1.1 + delta * 3.0);
              vel[i] = dirSign[i] * Math.max(1.0, impulse * 2.35);
              // Flip hop direction occasionally for an organic raindrop rhythm.
              if (Math.random() < 0.35) dirSign[i] *= -1;
              cooldown[i] = 4 + Math.random() * 10;
            }
          }
        }
      } else {
        prevBin.fill(0);
        cooldown.fill(0);
      }

      let moving = false;

      for (let i = 0; i < DOT_COUNT; i++) {
        if (playing) {
          vel[i] = (vel[i] + SPRING * pos[i]) * DAMPING;
          pos[i] += vel[i];
          if (Math.abs(pos[i]) > MAX_AMP) {
            pos[i] = Math.sign(pos[i]) * MAX_AMP;
            vel[i] *= -0.25;
          }
          moving = true;
        } else {
          // Calm immediate settle onto the horizontal axis when paused.
          pos[i] *= 0.8;
          vel[i] *= 0.7;
          if (Math.abs(pos[i]) < SETTLE_EPS) {
            pos[i] = 0;
            vel[i] = 0;
          } else {
            moving = true;
          }
        }
      }

      return moving;
    };

    const schedule = () => {
      if (frame || !visible || reduced) return;
      frame = window.requestAnimationFrame(tick);
    };

    const tick = () => {
      frame = 0;
      if (!visible || reduced) return;

      const { isPlaying: playingFlag, volume: vol } = stateRef.current;
      const playing = playingFlag && vol > 0.001;
      const analyser = playing ? getMixAnalyser() : null;
      const moving = step(playing, analyser);
      paint();

      if (playing || moving) schedule();
    };

    const sync = () => {
      colors = readColors(wrap);

      if (reduced) {
        resetDots();
        paint();
        return;
      }

      if (!visible) return;

      paint();
      schedule();
    };

    syncRef.current = sync;

    const resizeObserver = new ResizeObserver(() => {
      measure();
      paint();
    });
    measure();
    resizeObserver.observe(canvas);

    const intersectionObserver = new IntersectionObserver(entries => {
      visible = entries.some(entry => entry.isIntersecting);
      if (visible) sync();
    });
    intersectionObserver.observe(wrap);

    const handleReducedChange = () => {
      reduced = motionQuery.matches;
      if (reduced) {
        if (frame) {
          window.cancelAnimationFrame(frame);
          frame = 0;
        }
        resetDots();
        paint();
      } else {
        sync();
      }
    };
    motionQuery.addEventListener('change', handleReducedChange);

    const handleThemeChange = () => {
      colors = readColors(wrap);
      paint();
    };
    window.addEventListener('themechange', handleThemeChange);

    paint();
    schedule();

    return () => {
      syncRef.current = null;
      if (frame) window.cancelAnimationFrame(frame);
      resizeObserver.disconnect();
      intersectionObserver.disconnect();
      motionQuery.removeEventListener('change', handleReducedChange);
      window.removeEventListener('themechange', handleThemeChange);
    };
  }, []);

  useEffect(() => {
    syncRef.current?.();
  }, [isPlaying, volume]);

  return (
    <span
      aria-hidden="true"
      className={styles.meter}
      data-meter-state={live ? 'playing' : 'idle'}
      ref={wrapRef}
    >
      <canvas className={styles.canvas} ref={canvasRef} />
    </span>
  );
}
