import { useEffect, useState } from 'react';
import { Howler } from 'howler';

import { useT } from '@/contexts/locale';
import { cn } from '@/helpers/styles';
import { useIsPlaying } from '@/hooks/use-is-playing';
import { useMixIdentity } from '@/hooks/use-mix-identity';
import { useSettingsStore } from '@/stores/settings';
import { useSoundStore } from '@/stores/sound';

import styles from './live-pills.module.css';

/** Estimated output level value in dB (unit rendered separately), or "−∞". */
function estimateDb(
  isPlaying: boolean,
  layers: number,
  totalVolume: number,
  master: number,
): string {
  if (!isPlaying || layers === 0 || totalVolume <= 0 || master <= 0) {
    return '−∞';
  }

  const level = (totalVolume / layers) * master;

  if (level <= 0.01) return '−∞';

  const db = 20 * Math.log10(level) - 6;

  return `${db > 0 ? '+' : ''}${db.toFixed(1)}`;
}

function readSampleRateKhz(): string | null {
  const rate = Howler.ctx?.sampleRate;
  if (typeof rate !== 'number' || !Number.isFinite(rate) || rate <= 0) {
    return null;
  }
  const khz = rate / 1000;
  return Number.isInteger(khz) ? String(khz) : khz.toFixed(1);
}

/**
 * Topbar live readouts, styled to sit alongside the account / theme / menu
 * controls: playback state with sample rate and output level, then the active
 * scheme name with its audible layer count. Numerals use the page accent.
 */
export function LivePills() {
  const { t } = useT();
  const isPlaying = useIsPlaying();
  const sounds = useSoundStore(state => state.sounds);
  const volume = useSettingsStore(state => state.globalVolume);
  const identity = useMixIdentity();

  let layers = 0;
  let totalVolume = 0;

  for (const sound of Object.values(sounds)) {
    if (sound.isSelected && sound.volume > 0) {
      layers += 1;
      totalVolume += sound.volume;
    }
  }

  const live = isPlaying && volume > 0.001;
  const dbValue = estimateDb(isPlaying, layers, totalVolume, volume);
  const isNegInfinity = dbValue === '−∞';
  // 在客户端挂载后再读取 Howler.ctx.sampleRate，避免 SSR 与首帧水合不一致（React #418）。
  const [sampleRateKhz, setSampleRateKhz] = useState<string | null>(null);

  useEffect(() => {
    setSampleRateKhz(readSampleRateKhz());
  }, [isPlaying]);

  return (
    <div className={styles.live} data-state={live ? 'playing' : 'idle'}>
      <span className={cn(styles.pill, styles.statePill)}>
        <span
          aria-hidden="true"
          className={cn(styles.dot, live && styles.dotLive)}
        />
        <span>{live ? t('livePills.live') : t('livePills.standby')}</span>
        {sampleRateKhz && (
          <span className={styles.khz}>
            <span aria-hidden="true" className={styles.sep}>
              ·
            </span>
            <span>
              <span className={styles.num}>{sampleRateKhz}</span> kHz
            </span>
          </span>
        )}
        <span aria-hidden="true" className={styles.sep}>
          ·
        </span>
        <span className={styles.db}>
          {isNegInfinity ? '−∞' : <span className={styles.num}>{dbValue}</span>}{' '}
          dB
        </span>
      </span>

      <span className={cn(styles.pill, styles.mixPill)}>
        <span className={styles.mixText}>
          <span
            className={styles.mixName}
            data-mix-label={identity.kind}
            title={identity.fullLabel}
          >
            {identity.label}
          </span>
          <span aria-hidden="true" className={styles.sep}>
            ·
          </span>
          <span className={styles.layerCount}>
            <span className={styles.num}>{layers}</span>{' '}
            {layers === 1 ? t('livePills.layer') : t('livePills.layers')}
          </span>
        </span>
      </span>
    </div>
  );
}
