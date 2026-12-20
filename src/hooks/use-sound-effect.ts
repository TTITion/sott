import { useCallback, useEffect, useMemo, useRef } from 'react';
import { Howl } from 'howler';

import { useSSR } from './use-ssr';

/**
 * A custom React hook to manage sound effects using Howler.js.
 *
 * The Howl instance is created lazily on the first play() call. Howler's HTML5
 * audio pool is only filled after the first user gesture (its unlock phase), so
 * constructing html5 Howls at mount time grabs a locked Audio object and logs
 * "HTML5 Audio pool exhausted" on every page load. Deferring creation until
 * playback also avoids fetching the effect file before it is ever needed.
 *
 * @param {string} src - The source URL of the sound file.
 * @param {number} [volume=1] - The initial volume of the sound, ranging from 0.0 to 1.0.
 * @returns {{ play: () => void, stop: () => void, pause: () => void }} An object containing control functions for the sound:
 *   - play: Function to play the sound.
 *   - stop: Function to stop the sound.
 *   - pause: Function to pause the sound.
 */
export function useSoundEffect(src: string, volume: number = 1) {
  const { isBrowser } = useSSR();
  const soundRef = useRef<Howl | null>(null);
  const volumeRef = useRef(volume);

  useEffect(() => {
    volumeRef.current = volume;
    if (soundRef.current) soundRef.current.volume(volume ?? 1);
  }, [volume]);

  useEffect(() => {
    return () => {
      try {
        soundRef.current?.unload();
      } catch {
        // Howler may already have torn the sound down (e.g. closed context).
      }
      soundRef.current = null;
    };
  }, [src]);

  const ensureSound = useCallback(() => {
    if (!isBrowser) return null;
    if (!soundRef.current) {
      soundRef.current = new Howl({
        html5: true,
        src,
        volume: volumeRef.current ?? 1,
      });
    }
    return soundRef.current;
  }, [isBrowser, src]);

  const play = useCallback(() => {
    const sound = ensureSound();
    if (!sound) return;
    sound.volume(volumeRef.current ?? 1);
    if (!sound.playing()) {
      sound.play();
    }
  }, [ensureSound]);

  const stop = useCallback(() => {
    soundRef.current?.stop();
  }, []);

  const pause = useCallback(() => {
    soundRef.current?.pause();
  }, []);

  const control = useMemo(() => ({ pause, play, stop }), [play, stop, pause]);

  return control;
}
