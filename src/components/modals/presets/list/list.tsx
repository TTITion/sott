import { FaPlay, FaRegTrashAlt } from 'react-icons/fa';

import { useT } from '@/contexts/locale';
import { usePresetStore } from '@/stores/preset';
import { useSoundStore } from '@/stores/sound';

import styles from './list.module.css';

interface ListProps {
  close: () => void;
}

export function List({ close }: ListProps) {
  const { t } = useT();
  const presets = usePresetStore(state => state.presets);
  const changeName = usePresetStore(state => state.changeName);
  const deletePreset = usePresetStore(state => state.deletePreset);
  const applyMix = useSoundStore(state => state.applyMix);
  const play = useSoundStore(state => state.play);
  const locked = useSoundStore(state => state.locked);

  return (
    <div className={styles.list}>
      <h3 className={styles.title}>
        {presets.length > 0
          ? t('presets.savedMixesCount', { count: presets.length })
          : t('presets.savedMixes')}
      </h3>

      {!presets.length && <p className={styles.empty}>{t('presets.empty')}</p>}

      {presets.map(preset => {
        const displayName = preset.label || t('presets.untitled');

        return (
          <div className={styles.preset} key={preset.id}>
            <input
              aria-label={t('presets.renameAria', { name: displayName })}
              id={`preset-name-${preset.id}`}
              maxLength={60}
              name="presetName"
              placeholder={t('presets.renamePlaceholder')}
              type="text"
              value={preset.label}
              onChange={e => changeName(preset.id, e.target.value)}
            />
            <button
              aria-label={t('presets.deleteAria', { name: displayName })}
              title={t('presets.deleteAria', { name: displayName })}
              type="button"
              onClick={() => deletePreset(preset.id)}
            >
              <FaRegTrashAlt />
            </button>
            <button
              aria-label={t('presets.playAria', { name: displayName })}
              className={styles.primary}
              disabled={locked}
              title={t('presets.playAria', { name: displayName })}
              type="button"
              onClick={() => {
                if (locked) return;
                applyMix(preset.snapshot, true);
                play();
                close();
              }}
            >
              <FaPlay />
            </button>
          </div>
        );
      })}
    </div>
  );
}
