import { useEffect, useState } from 'react';

import { cn } from '@/helpers/styles';
import { useSceneImage } from '@/hooks/use-scene-content';
import type { SceneImage } from '@/lib/scene-images';

import styles from './hero-ambient.module.css';

const FADE_OUT_MS = 950;

interface AmbientFrame {
  current: SceneImage;
  previous: SceneImage | null;
}

/**
 * Artwork-coloured wash bleeding leftwards from the hero image. Shares the
 * active scene's artwork so the tint cross-fades together with the stage.
 */
export function HeroAmbient() {
  const image = useSceneImage();
  const [frame, setFrame] = useState<AmbientFrame>({
    current: image,
    previous: null,
  });

  useEffect(() => {
    setFrame(prev =>
      prev.current.src === image.src
        ? prev
        : { current: image, previous: prev.current },
    );
  }, [image]);

  useEffect(() => {
    if (!frame.previous) return;

    const timer = window.setTimeout(() => {
      setFrame(prev => ({ ...prev, previous: null }));
    }, FADE_OUT_MS);

    return () => window.clearTimeout(timer);
  }, [frame.previous]);

  return (
    <div aria-hidden="true" className={styles.ambient}>
      {frame.previous && (
        <div
          className={cn(styles.layer, styles.previous)}
          key={frame.previous.src}
        >
          <div
            className={styles.image}
            style={{ backgroundImage: `url("${frame.previous.src}")` }}
          />
        </div>
      )}
      <div className={cn(styles.layer, styles.current)} key={frame.current.src}>
        <div
          className={styles.image}
          style={{ backgroundImage: `url("${frame.current.src}")` }}
        />
      </div>
    </div>
  );
}
