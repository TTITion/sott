import { useMemo } from 'react';

import { useT } from '@/contexts/locale';
import { useMixIdentity } from '@/hooks/use-mix-identity';
import { resolveHeroScene } from '@/lib/scene-content';
import type { SceneImage } from '@/lib/scene-images';
import { useSoundStore } from '@/stores/sound';

/** Artwork for the active mix (shared with the ambient wash). */
export function useSceneImage(): SceneImage {
  const identity = useMixIdentity();
  const chosenPreset = useSoundStore(state => state.chosenPreset);

  return useMemo(
    () =>
      resolveHeroScene({
        chosenPreset,
        kind: identity.kind,
        presetId: identity.presetId,
        sceneId: identity.sceneId,
      }).image,
    [chosenPreset, identity.kind, identity.presetId, identity.sceneId],
  );
}

export interface SceneContentView {
  /** Resolved, already translated copy for the active mix. */
  copy: {
    /** `null` when the active variant shows a title only. */
    description: string | null;
    imageAlt: string;
    titleLine1: string;
    titleLine2: string;
  };
  /** Changes only when the visible copy changes, so fallbacks don't re-animate. */
  contentKey: string;
  image: SceneImage;
  /** Identity of the active mix: preset id, scene id, variant or custom. */
  sceneKey: string;
}

/**
 * Single source of truth linking the active mix to its hero artwork and text.
 * Registry data lives in `lib/scene-images.ts` (art) and `lib/scene-content.ts`
 * (copy).
 */
export function useSceneContent(): SceneContentView {
  const { t } = useT();
  const identity = useMixIdentity();
  const chosenPreset = useSoundStore(state => state.chosenPreset);

  const scene = useMemo(
    () =>
      resolveHeroScene({
        chosenPreset,
        kind: identity.kind,
        presetId: identity.presetId,
        sceneId: identity.sceneId,
      }),
    [chosenPreset, identity.kind, identity.presetId, identity.sceneId],
  );

  const titleLine1 = t(scene.copy.titleLine1Key);
  const titleLine2 = t(scene.copy.titleLine2Key);
  const description = scene.copy.descriptionKey
    ? t(scene.copy.descriptionKey)
    : null;
  const imageAlt = t(scene.copy.imageAltKey);

  return {
    contentKey: `${titleLine1}\u0000${titleLine2}\u0000${description ?? ''}`,
    copy: { description, imageAlt, titleLine1, titleLine2 },
    image: scene.image,
    sceneKey: scene.variantKey === 'default' ? 'default' : scene.variantKey,
  };
}
