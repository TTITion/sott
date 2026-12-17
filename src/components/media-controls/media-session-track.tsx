import { useCallback, useEffect, useRef } from 'react';

import { BrowserDetect } from '@/helpers/browser-detect';

import { useSoundStore } from '@/stores/sound';

import { useSSR } from '@/hooks/use-ssr';
import { useDarkTheme } from '@/hooks/use-dark-theme';
import { useT } from '@/contexts/locale';

export function MediaSessionTrack() {
  const { t } = useT();
  const { isBrowser } = useSSR();
  const isDarkTheme = useDarkTheme();
  const isPlaying = useSoundStore(state => state.isPlaying);
  const play = useSoundStore(state => state.play);
  const pause = useSoundStore(state => state.pause);
  const masterAudioSoundRef = useRef<HTMLAudioElement>(null);
  const artworkURL = isDarkTheme ? '/logo-dark.png' : '/logo-light.png';

  useEffect(() => {
    if (!isBrowser || !isPlaying) return;

    navigator.mediaSession.metadata = new MediaMetadata({
      artist: t('media.artist'),
      title: t('media.title'),
      artwork: [
        {
          sizes: '200x200',
          src: artworkURL,
          type: 'image/png',
        },
      ],
    });
  }, [artworkURL, isBrowser, isDarkTheme, isPlaying, t]);

  const startMasterAudio = useCallback(async () => {
    if (!masterAudioSoundRef.current) return;
    if (!masterAudioSoundRef.current.paused) return;

    try {
      await masterAudioSoundRef.current.play();

      navigator.mediaSession.playbackState = 'playing';
      navigator.mediaSession.setActionHandler('play', play);
      navigator.mediaSession.setActionHandler('pause', pause);
    } catch {
      // Do nothing
    }
  }, [pause, play]);

  const stopMasterAudio = useCallback(() => {
    if (!masterAudioSoundRef.current) return;
    /**
     * Otherwise in Safari we cannot play the audio again
     * through the media session controls
     */
    if (BrowserDetect.isSafari()) {
      masterAudioSoundRef.current.load();
    } else {
      masterAudioSoundRef.current.pause();
    }
    navigator.mediaSession.playbackState = 'paused';
  }, []);

  useEffect(() => {
    if (!masterAudioSoundRef.current) return;

    if (isPlaying) {
      startMasterAudio();
    } else {
      stopMasterAudio();
    }
  }, [isPlaying, startMasterAudio, stopMasterAudio]);

  useEffect(() => {
    const masterAudioSound = masterAudioSoundRef.current;

    return () => {
      masterAudioSound?.pause();

      navigator.mediaSession.setActionHandler('play', null);
      navigator.mediaSession.setActionHandler('pause', null);
      navigator.mediaSession.playbackState = 'none';
    };
  }, []);

  return (
    <audio
      id="media-session-track"
      loop
      ref={masterAudioSoundRef}
      src="/sounds/silence.wav"
    />
  );
}
