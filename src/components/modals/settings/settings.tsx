import {
  Modal,
  ModalDescription,
  ModalHeader,
  ModalTitle,
} from '@/components/modal';
import { Slider } from '@/components/slider';
import { useT } from '@/contexts/locale';
import type { ArtStyle } from '@/lib/scene-images';
import { useSettingsStore } from '@/stores/settings';

import styles from './settings.module.css';

interface SettingsModalProps {
  onClose: () => void;
  show: boolean;
}

const ART_OPTIONS: ReadonlyArray<{
  id: ArtStyle;
  labelKey: 'settings.artStyleClay' | 'settings.artStyleManga';
}> = [
  { id: 'manga', labelKey: 'settings.artStyleManga' },
  { id: 'clay', labelKey: 'settings.artStyleClay' },
];

export function SettingsModal({ onClose, show }: SettingsModalProps) {
  const { t } = useT();
  const globalVolume = useSettingsStore(state => state.globalVolume);
  const alarmVolume = useSettingsStore(state => state.alarmVolume);
  const setGlobalVolume = useSettingsStore(state => state.setGlobalVolume);
  const setAlarmVolume = useSettingsStore(state => state.setAlarmVolume);
  const artStyle = useSettingsStore(state => state.artStyle);
  const setArtStyle = useSettingsStore(state => state.setArtStyle);

  return (
    <Modal show={show} onClose={onClose}>
      <ModalHeader>
        <div>
          <ModalTitle>{t('settings.title')}</ModalTitle>
          <ModalDescription>{t('settings.description')}</ModalDescription>
        </div>
      </ModalHeader>

      <div className={styles.settings}>
        <div className={styles.setting}>
          <div className={styles.settingHeader}>
            <div>
              <p className={styles.label}>{t('settings.artStyle')}</p>
              <p className={styles.description}>
                {t('settings.artStyleDescription')}
              </p>
            </div>
          </div>
          <div
            aria-label={t('settings.artStyle')}
            className={styles.artGrid}
            role="group"
          >
            {ART_OPTIONS.map(option => (
              <button
                aria-pressed={artStyle === option.id}
                className={styles.artOption}
                data-art-option={option.id}
                key={option.id}
                type="button"
                onClick={() => setArtStyle(option.id)}
              >
                <img
                  alt=""
                  className={styles.artThumb}
                  decoding="async"
                  height={90}
                  loading="lazy"
                  src={`/images/hero/${option.id}/default-960.webp`}
                  width={160}
                />
                <span className={styles.artName}>{t(option.labelKey)}</span>
              </button>
            ))}
          </div>
        </div>

        <VolumeSetting
          description={t('settings.soundVolumeDescription')}
          label={t('settings.soundVolume')}
          value={globalVolume}
          onChange={setGlobalVolume}
        />
        <VolumeSetting
          description={t('settings.alarmVolumeDescription')}
          label={t('settings.alarmVolume')}
          value={alarmVolume}
          onChange={setAlarmVolume}
        />
      </div>
    </Modal>
  );
}

interface VolumeSettingProps {
  description: string;
  label: string;
  onChange: (volume: number) => void;
  value: number;
}

function VolumeSetting({
  description,
  label,
  onChange,
  value,
}: VolumeSettingProps) {
  return (
    <div className={styles.setting}>
      <div className={styles.settingHeader}>
        <div>
          <p className={styles.label}>{label}</p>
          <p className={styles.description}>{description}</p>
        </div>
        <span className={styles.value}>{Math.round(value * 100)}%</span>
      </div>
      <Slider
        ariaLabel={label}
        max={100}
        min={0}
        value={value * 100}
        onChange={nextValue => onChange(nextValue / 100)}
      />
    </div>
  );
}
