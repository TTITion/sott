import { useMemo } from 'react';

import { useT } from '@/contexts/locale';
import {
  identifyMix,
  mixMatchesSnapshot,
  truncateHudLabel,
  type MixKind,
} from '@/lib/mix-identity';
import {
  type ClassicSceneId,
  presetById,
  type PresetId,
  sceneById,
} from '@/lib/scenes';
import { useCloudMixesStore } from '@/stores/cloud-mixes';
import { usePresetStore } from '@/stores/preset';
import { useSoundStore } from '@/stores/sound';

export interface MixIdentityView {
  /** Full, untruncated scheme name (used as a tooltip). */
  fullLabel: string;
  kind: MixKind;
  /** Display label capped at 10 Chinese characters wide. */
  label: string;
  presetId: PresetId | null;
  sceneId: ClassicSceneId | null;
}

/**
 * Name of the scheme currently loaded, following the selected mix:
 * built-in preset → classic scene → user-saved mix name → custom mix → empty.
 */
export function useMixIdentity(): MixIdentityView {
  const { t } = useT();
  const sounds = useSoundStore(state => state.sounds);
  const presets = usePresetStore(state => state.presets);
  const cloudMixes = useCloudMixesStore(state => state.items);

  return useMemo<MixIdentityView>(() => {
    const info = identifyMix(sounds);
    const preset = info.presetId ? presetById(info.presetId) : undefined;
    const scene = info.sceneId ? sceneById(info.sceneId) : undefined;
    let kind = info.kind;
    let fullLabel: string;

    if (preset) {
      fullLabel = t(preset.nameKey);
    } else if (scene) {
      fullLabel = t(scene.nameKey);
    } else if (info.kind === 'empty') {
      fullLabel = t('dock.emptyTitle');
    } else {
      const savedName =
        presets
          .find(
            item =>
              item.label.trim().length > 0 &&
              mixMatchesSnapshot(sounds, item.snapshot),
          )
          ?.label.trim() ??
        cloudMixes
          .find(
            item =>
              item.name.trim().length > 0 &&
              mixMatchesSnapshot(sounds, item.snapshot),
          )
          ?.name.trim();

      if (savedName) {
        kind = 'saved';
        fullLabel = savedName;
      } else {
        kind = 'custom';
        fullLabel = t('mixer.customTitle');
      }
    }

    return {
      fullLabel,
      kind,
      label: truncateHudLabel(fullLabel),
      presetId: info.presetId,
      sceneId: info.sceneId,
    };
  }, [cloudMixes, presets, sounds, t]);
}
