import { type CSSProperties, useEffect, useRef, useState } from 'react';

import { LocaleProvider } from '@/contexts/locale';
import { cn } from '@/helpers/styles';
import { useSceneContent } from '@/hooks/use-scene-content';
import type { Locale } from '@/i18n';
import {
  ART_STYLE_EVENT,
  type ArtStyle,
  type SceneImage,
  sceneArtStyleVars,
} from '@/lib/scene-images';

import styles from './hero-stage.module.css';

const FADE_OUT_MS = 950;
const STYLE_FADE_MS = 560;

interface StageFrame {
  current: SceneImage;
  previous: SceneImage | null;
}

function currentArtStyle(): ArtStyle {
  return document.documentElement.dataset.artStyle === 'clay'
    ? 'clay'
    : 'manga';
}

function HeroStageInner() {
  const { image, copy } = useSceneContent();
  const [frame, setFrame] = useState<StageFrame>({
    current: image,
    previous: null,
  });
  // Layer fade-out of the outgoing skin + a revision key that remounts the
  // active layer so the incoming skin fades in (both skins share the scene's
  // CSS variables, so the fade-out layer reuses the already cached image).
  const [stylePrevious, setStylePrevious] = useState<ArtStyle | null>(null);
  const [styleRev, setStyleRev] = useState(0);
  const styleRef = useRef<ArtStyle | null>(null);
  const styleTimer = useRef<number | null>(null);

  // Cross-fade whenever the active scheme points at different artwork.
  useEffect(() => {
    setFrame(prev =>
      prev.current.key === image.key
        ? prev
        : { current: image, previous: prev.current },
    );
  }, [image]);

  // Drop the outgoing scene layer once its fade has finished.
  useEffect(() => {
    if (!frame.previous) return;

    const timer = window.setTimeout(() => {
      setFrame(prev => ({ ...prev, previous: null }));
    }, FADE_OUT_MS);

    return () => window.clearTimeout(timer);
  }, [frame.previous]);

  // Skin switch: keep the outgoing skin above for a short cross-fade.
  useEffect(() => {
    styleRef.current = currentArtStyle();

    const onStyleChange = () => {
      const next = currentArtStyle();
      const previous = styleRef.current;
      styleRef.current = next;
      if (!previous || previous === next) return;

      if (styleTimer.current !== null) {
        window.clearTimeout(styleTimer.current);
      }
      setStylePrevious(previous);
      setStyleRev(rev => rev + 1);
      styleTimer.current = window.setTimeout(() => {
        setStylePrevious(null);
        styleTimer.current = null;
      }, STYLE_FADE_MS);
    };

    window.addEventListener(ART_STYLE_EVENT, onStyleChange);
    return () => {
      window.removeEventListener(ART_STYLE_EVENT, onStyleChange);
      if (styleTimer.current !== null) {
        window.clearTimeout(styleTimer.current);
        styleTimer.current = null;
      }
    };
  }, []);

  return (
    <div aria-label={copy.imageAlt} className={styles.monitor} role="img">
      {frame.previous && (
        <div
          className={cn(styles.layer, styles.previous)}
          data-art-key={frame.previous.key}
          key={`${frame.previous.key}-prev`}
          style={sceneArtStyleVars(frame.previous) as CSSProperties}
        />
      )}

      {stylePrevious && (
        <div
          className={cn(
            styles.layer,
            styles.stylePrevious,
            stylePrevious === 'clay' ? styles.forceClay : styles.forceManga,
          )}
          data-art-key={frame.current.key}
          key={`${frame.current.key}-style-${stylePrevious}`}
          style={sceneArtStyleVars(frame.current) as CSSProperties}
        />
      )}

      <div
        className={cn(styles.layer, styles.current)}
        data-art-key={frame.current.key}
        key={`${frame.current.key}-${styleRev}`}
        style={sceneArtStyleVars(frame.current) as CSSProperties}
      />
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
