import { useMemo } from 'react';

import { useT } from '@/contexts/locale';
import { useMixIdentity } from '@/hooks/use-mix-identity';
import { resolveSceneCopy } from '@/lib/scene-content';
import { resolveSceneImage, type SceneImage } from '@/lib/scene-images';

/** Artwork for the active mix (preset → classic scene → default veranda). */
export function useSceneImage(): SceneImage {
  const { presetId, sceneId } = useMixIdentity();

  return useMemo(
    () => resolveSceneImage(presetId, sceneId),
    [presetId, sceneId],
  );
}

export interface SceneContentView {
  /** Resolved, already translated copy for the active mix. */
  copy: {
    description: string;
    imageAlt: string;
    titleLine1: string;
    titleLine2: string;
  };
  /** Changes only when the visible copy changes, so fallbacks don't re-animate. */
  contentKey: string;
  image: SceneImage;
  /** Identity of the active mix: preset id, scene id, or 'custom' / 'empty'. */
  sceneKey: string;
}

/**
 * Single source of truth linking the active mix to its hero artwork and text.
 * Registry data lives in `lib/scene-images.ts` (art) and `lib/scene-content.ts`
 * (copy); everything falls back to the default RainZen veranda scene.
 */
export function useSceneContent(): SceneContentView {
  const { t } = useT();
  const { presetId, sceneId, kind } = useMixIdentity();
  const image = useMemo(
    () => resolveSceneImage(presetId, sceneId),
    [presetId, sceneId],
  );
  const copyKeys = useMemo(
    () => resolveSceneCopy(presetId, sceneId),
    [presetId, sceneId],
  );

  const titleLine1 = t(copyKeys.titleLine1Key);
  const titleLine2 = t(copyKeys.titleLine2Key);
  const description = t(copyKeys.descriptionKey);
  const imageAlt = t(copyKeys.imageAltKey);

  return {
    contentKey: `${titleLine1}\u0000${titleLine2}\u0000${description}`,
    copy: { description, imageAlt, titleLine1, titleLine2 },
    image,
    sceneKey: presetId ?? sceneId ?? kind,
  };
}
