import { useEffect, useMemo } from 'react';
import { Howler } from 'howler';

import { FADE_OUT } from '@/constants/events';
import { useSound } from '@/hooks/use-sound';
import { subscribe } from '@/lib/event';
import { ALL_SOUNDS, SOUND_BY_ID } from '@/lib/scenes';
import { useSettingsStore } from '@/stores/settings';
import { useSoundStore } from '@/stores/sound';

/**
 * One invisible voice per selected sound. Voices are only mounted while their
 * sound is selected, so Howl instances and decoded PCM buffers are created
 * lazily on first play and released again (see useSound cleanup) once the
 * layer is switched off.
 */
function EngineVoice({ id, src }: { id: string; src: string }) {
  const isPlaying = useSoundStore(state => state.isPlaying);
  const isSelected = useSoundStore(state => state.sounds[id].isSelected);
  const isOscillating = useSoundStore(state => state.sounds[id].isOscillating);
  const volume = useSoundStore(state => state.sounds[id].volume);
  const locked = useSoundStore(state => state.locked);
  const globalVolume = useSettingsStore(state => state.globalVolume);

  const sound = useSound(src, {
    active: isSelected && isPlaying,
    loop: true,
    oscillate: isOscillating,
    volume: volume * globalVolume,
  });

  useEffect(() => {
    if (locked) return;

    if (isSelected && isPlaying) sound?.play();
    else sound?.pause();
  }, [isSelected, sound, isPlaying, locked]);

  return null;
}

export function AudioEngine() {
  // Primitive selector keeps the parent from re-rendering on every slider tick
  // while still mounting/unmounting voices whenever the selection changes.
  const selectedKey = useSoundStore(state =>
    ALL_SOUNDS.filter(sound => state.sounds[sound.id]?.isSelected)
      .map(sound => sound.id)
      .join('|'),
  );

  const selectedIds = useMemo(
    () => (selectedKey ? selectedKey.split('|') : []),
    [selectedKey],
  );

  useEffect(() => {
    const onChange = () => {
      const { ctx } = Howler;

      if (ctx && !document.hidden) {
        setTimeout(() => {
          ctx.resume();
        }, 100);
      }
    };

    document.addEventListener('visibilitychange', onChange, false);

    return () => document.removeEventListener('visibilitychange', onChange);
  }, []);

  useEffect(() => {
    const unsubscribe = subscribe(FADE_OUT, (event: { duration: number }) => {
      const store = useSoundStore.getState();

      store.lock();

      setTimeout(() => {
        const current = useSoundStore.getState();
        current.pause();
        current.unlock();
      }, event.duration);
    });

    return unsubscribe;
  }, []);

  return (
    <>
      {selectedIds.map(id => {
        const sound = SOUND_BY_ID.get(id);
        return sound ? (
          <EngineVoice id={sound.id} key={sound.id} src={sound.src} />
        ) : null;
      })}
    </>
  );
}
