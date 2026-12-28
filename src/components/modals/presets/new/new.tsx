import { useMemo, useRef, useState, type SubmitEvent } from 'react';

import { useT } from '@/contexts/locale';
import { useSnackbar } from '@/contexts/snackbar';
import { cn } from '@/helpers/styles';
import { snapshotFromSoundState } from '@/lib/mix';
import { usePresetStore } from '@/stores/preset';
import { useSoundStore } from '@/stores/sound';

import styles from './new.module.css';

export function New({ onSaved }: { onSaved?: () => void }) {
  const { t } = useT();
  const [name, setName] = useState('');
  const isSubmitting = useRef(false);

  const sounds = useSoundStore(state => state.sounds);
  const noSelected = useMemo(
    () => Object.values(sounds).every(sound => !sound.isSelected),
    [sounds],
  );
  const addPreset = usePresetStore(state => state.addPreset);
  const showSnackbar = useSnackbar();

  const handleSubmit = (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();

    const label = name.trim();
    if (!label || noSelected || isSubmitting.current) return;
    isSubmitting.current = true;

    addPreset(label, snapshotFromSoundState(sounds));
    showSnackbar(t('presets.saved'));

    setName('');
    onSaved?.();
  };

  return (
    <div className={styles.new}>
      <h3 className={styles.title}>{t('presets.saveCurrent')}</h3>

      <form
        className={cn(styles.form, noSelected && styles.disabled)}
        onSubmit={handleSubmit}
      >
        <input
          aria-label={t('presets.namePlaceholder')}
          disabled={noSelected}
          id="new-preset-name"
          maxLength={60}
          name="presetName"
          placeholder={t('presets.namePlaceholder')}
          required
          type="text"
          value={name}
          onChange={e => {
            isSubmitting.current = false;
            setName(e.target.value);
          }}
        />
        <button disabled={noSelected} type="submit">
          {t('presets.save')}
        </button>
      </form>

      {noSelected && (
        <p className={styles.noSelected}>{t('presets.noSelection')}</p>
      )}
    </div>
  );
}
