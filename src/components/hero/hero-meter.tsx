import { useEffect, useRef } from 'react';

import { useIsPlaying } from '@/hooks/use-is-playing';
import { getMixAnalyser } from '@/lib/audio-analyser';
import { useSettingsStore } from '@/stores/settings';

import styles from './hero-meter.module.css';

const BARS = 31;
const F_MIN = 55;
const F_MAX = 6500;
/** Per-bar gain added towards treble so ambient loops (bass-heavy, fast
 *  roll-off) still animate the full width instead of only the left bars. */
const BAND_BOOST = 2.4;
const BAND_BOOST_CURVE = 1.35;
const BAND_GAIN = 0.58;
const PAD_X = 10;

/**
 * Compact spectrum capsule embedded in the hero play button. Reads the real
 * mix through Howler's master gain while playing (sky-blue bars only — no
 * roaming gold band) and falls back to a calm wave while idle or before the
 * analyser has data.
 */
export function HeroMeter() {
  const isPlaying = useIsPlaying();
  const volume = useSettingsStore(state => state.globalVolume);
  const live = isPlaying && volume > 0.001;

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const wrapRef = useRef<HTMLSpanElement>(null);
  const redrawRef = useRef<(() => void) | null>(null);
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
    let lastTime = 0;
    let phase = 1.1;
    let freqData: Uint8Array<ArrayBuffer> | null = null;
    const heights = new Float32Array(BARS);
    const targets = new Float32Array(BARS);

    const draw = (now: number) => {
      const rect = wrap.getBoundingClientRect();
      const width = rect.width;
      const height = rect.height;
      if (width <= 0 || height <= 0) return;

      const dt = lastTime
        ? Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000))
        : 1 / 60;
      lastTime = now;

      const dpr = Math.min(window.devicePixelRatio || 1, 3);
      const pixelWidth = Math.max(1, Math.round(width * dpr));
      const pixelHeight = Math.max(1, Math.round(height * dpr));
      if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
        canvas.width = pixelWidth;
        canvas.height = pixelHeight;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      const { isPlaying: playingFlag, volume: vol } = stateRef.current;
      const playing = playingFlag && vol > 0.001;

      // Sample the real mix only while audio is audible.
      let useReal = false;

      if (playing) {
        const analyser = getMixAnalyser();
        if (analyser) {
          if (freqData?.length !== analyser.frequencyBinCount) {
            freqData = new Uint8Array(
              new ArrayBuffer(analyser.frequencyBinCount),
            );
          }
          analyser.getByteFrequencyData(freqData);

          const bins = freqData.length;
          const nyquist = analyser.context.sampleRate / 2;
          let energySum = 0;

          for (let i = 0; i < BARS; i++) {
            // Constant-relative-bandwidth (log) bars across 55 Hz – 6.5 kHz.
            const f0 = F_MIN * (F_MAX / F_MIN) ** (i / BARS);
            const f1 = F_MIN * (F_MAX / F_MIN) ** ((i + 1) / BARS);
            let lo = Math.floor((f0 / nyquist) * bins);
            let hi = Math.ceil((f1 / nyquist) * bins);
            lo = Math.max(1, Math.min(bins - 1, lo));
            hi = Math.max(lo + 1, Math.min(bins, hi));

            let sum = 0;
            let peak = 0;
            for (let b = lo; b < hi; b++) {
              const value = freqData[b];
              sum += value;
              if (value > peak) peak = value;
            }
            const avg = sum / (hi - lo) / 255;
            const band = 0.6 * (peak / 255) + 0.4 * avg;
            energySum += band;

            const boost = 1 + BAND_BOOST * (i / BARS) ** BAND_BOOST_CURVE;
            targets[i] = Math.min(1, (band * boost * BAND_GAIN) ** 1.05);
          }

          useReal = energySum / BARS > 0.004;
        }
      }

      for (let i = 0; i < BARS; i++) {
        let target: number;

        if (useReal) {
          target = targets[i];
        } else {
          const wave =
            Math.sin(phase * 2.0 + i * 0.58) * 0.5 +
            Math.cos(phase * 1.31 - i * 0.34) * 0.32 +
            0.18;
          const bell = Math.sin(((i + 0.5) / BARS) * Math.PI);
          target = playing
            ? Math.min(1, (0.3 + Math.abs(wave) * 0.7) * (0.55 + bell * 0.45))
            : Math.min(
                1,
                (0.16 + Math.abs(wave) * 0.42) * (0.45 + bell * 0.55),
              );
        }

        if (reduced) {
          heights[i] = target;
        } else {
          const rate = target > heights[i] ? 26 : 7;
          heights[i] += (target - heights[i]) * (1 - Math.exp(-dt * rate));
        }
      }

      if (!reduced) phase += dt * (playing ? 2.6 : 0.8);

      const innerWidth = width - PAD_X * 2;
      const slot = innerWidth / BARS;
      const barWidth = Math.max(1.6, slot * 0.58);
      const maxHeight = height - 8;
      const midY = height / 2;

      // Faint centre guide behind the bars.
      ctx.fillStyle = playing
        ? 'rgba(125, 211, 252, 0.16)'
        : 'rgba(148, 163, 184, 0.12)';
      ctx.fillRect(PAD_X, midY - 0.5, innerWidth, 1);

      const gradient = ctx.createLinearGradient(
        0,
        midY - maxHeight / 2,
        0,
        midY + maxHeight / 2,
      );

      if (playing) {
        gradient.addColorStop(0, '#ffffff');
        gradient.addColorStop(0.38, '#a5e9ff');
        gradient.addColorStop(0.72, '#4cc9f5');
        gradient.addColorStop(1, '#0ea5e9');
      } else {
        gradient.addColorStop(0, 'rgba(165, 233, 255, 0.66)');
        gradient.addColorStop(1, 'rgba(14, 165, 233, 0.3)');
      }

      ctx.fillStyle = gradient;
      ctx.shadowColor = playing
        ? 'rgba(56, 189, 248, 0.78)'
        : 'rgba(56, 189, 248, 0.26)';
      ctx.shadowBlur = playing ? 7 : 3;

      for (let i = 0; i < BARS; i++) {
        const x = PAD_X + i * slot + (slot - barWidth) / 2;
        const barHeight = Math.max(4, heights[i] * maxHeight);
        const y = midY - barHeight / 2;

        ctx.beginPath();
        if (typeof ctx.roundRect === 'function') {
          ctx.roundRect(x, y, barWidth, barHeight, 999);
        } else {
          ctx.rect(x, y, barWidth, barHeight);
        }
        ctx.fill();
      }

      // Crisp glassy highlight down the core of each bar.
      ctx.shadowBlur = 0;
      ctx.fillStyle = playing
        ? 'rgba(255, 255, 255, 0.42)'
        : 'rgba(224, 242, 254, 0.2)';

      for (let i = 0; i < BARS; i++) {
        const x = PAD_X + i * slot + slot / 2;
        const barHeight = Math.max(4, heights[i] * maxHeight);
        const y = midY - barHeight / 2;
        const coreWidth = Math.max(0.7, barWidth * 0.3);
        const coreHeight = Math.max(1.5, barHeight - 3.4);

        ctx.beginPath();
        if (typeof ctx.roundRect === 'function') {
          ctx.roundRect(x - coreWidth / 2, y + 1.6, coreWidth, coreHeight, 999);
        } else {
          ctx.rect(x - coreWidth / 2, y + 1.6, coreWidth, coreHeight);
        }
        ctx.fill();
      }

      // Bright peak dot at the top tip of every bar.
      ctx.fillStyle = playing ? '#ffffff' : 'rgba(186, 230, 253, 0.6)';

      for (let i = 0; i < BARS; i++) {
        const x = PAD_X + i * slot + slot / 2;
        const barHeight = Math.max(4, heights[i] * maxHeight);
        const y = midY - barHeight / 2;

        ctx.beginPath();
        ctx.arc(x, y + 1.2, Math.max(0.85, barWidth * 0.32), 0, Math.PI * 2);
        ctx.fill();
      }
    };

    const loop = (now: number) => {
      if (visible) draw(now);
      frame = window.requestAnimationFrame(loop);
    };

    const render = () => {
      window.cancelAnimationFrame(frame);
      lastTime = 0;
      draw(performance.now());
      if (!reduced) frame = window.requestAnimationFrame(loop);
    };

    redrawRef.current = () => {
      if (reduced) render();
    };

    const resizeObserver = new ResizeObserver(() => draw(performance.now()));
    resizeObserver.observe(wrap);

    const intersectionObserver = new IntersectionObserver(entries => {
      visible = entries.some(entry => entry.isIntersecting);
    });
    intersectionObserver.observe(wrap);

    const handleReducedChange = () => {
      reduced = motionQuery.matches;
      render();
    };
    motionQuery.addEventListener('change', handleReducedChange);

    render();

    return () => {
      redrawRef.current = null;
      window.cancelAnimationFrame(frame);
      resizeObserver.disconnect();
      intersectionObserver.disconnect();
      motionQuery.removeEventListener('change', handleReducedChange);
    };
  }, []);

  useEffect(() => {
    redrawRef.current?.();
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
