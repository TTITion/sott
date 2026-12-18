import { useEffect, useState } from 'react';

import { LocaleProvider } from '@/contexts/locale';
import { cn } from '@/helpers/styles';
import { useSceneContent } from '@/hooks/use-scene-content';
import type { Locale } from '@/i18n';
import type { SceneImage } from '@/lib/scene-images';

import styles from './hero-stage.module.css';

const SIZES = '(max-width: 960px) 92vw, 640px';
const FADE_OUT_MS = 950;

interface StageFrame {
  current: SceneImage;
  previous: SceneImage | null;
}

function HeroStageInner() {
  const { image, copy } = useSceneContent();
  const [frame, setFrame] = useState<StageFrame>({
    current: image,
    previous: null,
  });

  // Cross-fade whenever the active scheme points at different artwork. With
  // the default art registered for every scene this is a no-op until
  // dedicated scene images are added to `scene-images.ts`.
  useEffect(() => {
    setFrame(prev =>
      prev.current.src === image.src
        ? prev
        : { current: image, previous: prev.current },
    );
  }, [image]);

  // Drop the outgoing layer once its fade has finished.
  useEffect(() => {
    if (!frame.previous) return;

    const timer = window.setTimeout(() => {
      setFrame(prev => ({ ...prev, previous: null }));
    }, FADE_OUT_MS);

    return () => window.clearTimeout(timer);
  }, [frame.previous]);

  return (
    <div className={styles.monitor}>
      {frame.previous && (
        <picture
          className={cn(styles.layer, styles.previous)}
          key={frame.previous.src}
        >
          <source
            sizes={SIZES}
            srcSet={frame.previous.srcSet}
            type="image/webp"
          />
          <img
            alt=""
            decoding="async"
            height={frame.previous.height}
            src={frame.previous.src}
            width={frame.previous.width}
          />
        </picture>
      )}

      <picture
        className={cn(styles.layer, styles.current)}
        key={frame.current.src}
      >
        <source sizes={SIZES} srcSet={frame.current.srcSet} type="image/webp" />
        <img
          alt={copy.imageAlt}
          decoding="async"
          fetchPriority="high"
          height={frame.current.height}
          src={frame.current.src}
          width={frame.current.width}
        />
      </picture>
    </div>
  );
}

interface HeroStageProps {
  locale?: Locale;
}

export function HeroStage({ locale = 'zh-CN' }: HeroStageProps) {
  return (
    <LocaleProvider locale={locale}>
      <HeroStageInner />
    </LocaleProvider>
  );
}
