import { useCallback, useEffect, useRef, useState } from 'react';

import { Slider } from '@/components/slider';
import { useT } from '@/contexts/locale';

import {
  BRAINWAVE_PRESETS,
  BRAINWAVE_PRESET_KEYS,
  clampFrequency,
  computeBinauralFrequencies,
} from './brainwave-presets';
import styles from '../tools.module.css';

export function BinauralTool() {
  const { t } = useT();
  const [baseFrequency, setBaseFrequency] = useState<number>(440);
  const [beatFrequency, setBeatFrequency] = useState<number>(10);
  const [volume, setVolume] = useState<number>(0.5);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [selectedPreset, setSelectedPreset] = useState<string>('Custom');

  const audioContextRef = useRef<AudioContext | null>(null);
  const leftOscillatorRef = useRef<OscillatorNode | null>(null);
  const rightOscillatorRef = useRef<OscillatorNode | null>(null);
  const gainNodeRef = useRef<GainNode | null>(null);

  const startSound = () => {
    // 使用 ref 防止快速双击在 React 状态提交前重复创建 AudioContext。
    if (audioContextRef.current) return;

    const audioContext = new window.AudioContext();
    audioContextRef.current = audioContext;

    const gainNode = audioContext.createGain();
    gainNode.gain.value = Math.min(1, Math.max(0, volume));
    gainNodeRef.current = gainNode;

    const leftOscillator = audioContext.createOscillator();
    const rightOscillator = audioContext.createOscillator();
    leftOscillatorRef.current = leftOscillator;
    rightOscillatorRef.current = rightOscillator;

    const { leftFrequency, rightFrequency } = computeBinauralFrequencies(
      baseFrequency,
      beatFrequency,
    );
    leftOscillator.frequency.value = leftFrequency;
    rightOscillator.frequency.value = rightFrequency;

    const leftPanner = audioContext.createStereoPanner();
    leftPanner.pan.value = -1;
    const rightPanner = audioContext.createStereoPanner();
    rightPanner.pan.value = 1;

    leftOscillator.connect(leftPanner).connect(gainNode);
    rightOscillator.connect(rightPanner).connect(gainNode);
    gainNode.connect(audioContext.destination);

    leftOscillator.start();
    rightOscillator.start();
    setIsPlaying(true);
  };

  const stopSound = useCallback(() => {
    if (!audioContextRef.current) return;

    leftOscillatorRef.current?.stop();
    rightOscillatorRef.current?.stop();
    void audioContextRef.current.close().catch(() => {});
    leftOscillatorRef.current = null;
    rightOscillatorRef.current = null;
    gainNodeRef.current = null;
    audioContextRef.current = null;

    setIsPlaying(false);
  }, []);

  useEffect(() => {
    if (gainNodeRef.current) {
      gainNodeRef.current.gain.value = Math.min(1, Math.max(0, volume));
    }
  }, [volume]);

  useEffect(() => {
    if (leftOscillatorRef.current && rightOscillatorRef.current) {
      const { leftFrequency, rightFrequency } = computeBinauralFrequencies(
        baseFrequency,
        beatFrequency,
      );
      leftOscillatorRef.current.frequency.value = leftFrequency;
      rightOscillatorRef.current.frequency.value = rightFrequency;
    }
  }, [baseFrequency, beatFrequency]);

  useEffect(() => {
    return () => {
      leftOscillatorRef.current?.stop();
      rightOscillatorRef.current?.stop();
      void audioContextRef.current?.close().catch(() => {});
    };
  }, []);

  useEffect(() => {
    if (selectedPreset !== 'Custom') {
      const preset = BRAINWAVE_PRESETS.find(
        item => item.name === selectedPreset,
      );
      if (preset) {
        setBaseFrequency(preset.baseFrequency);
        setBeatFrequency(preset.beatFrequency);
      }
    }
  }, [selectedPreset]);

  const handlePresetChange = (event: React.ChangeEvent<HTMLSelectElement>) => {
    setSelectedPreset(event.target.value);
  };

  return (
    <div className={styles.stack}>
      <label className={styles.field}>
        <span>{t('binaural.presetsLabel')}</span>
        <select
          className={styles.select}
          id="binaural-preset"
          name="binauralPreset"
          value={selectedPreset}
          onChange={handlePresetChange}
        >
          {BRAINWAVE_PRESETS.map(preset => (
            <option key={preset.name} value={preset.name}>
              {t(BRAINWAVE_PRESET_KEYS[preset.name])}
            </option>
          ))}
        </select>
      </label>

      {selectedPreset === 'Custom' && (
        <div className={styles.countFields}>
          <label className={styles.field}>
            <span>{t('binaural.baseFrequency')}</span>
            <input
              className={`${styles.input} ${styles.numberInput}`}
              id="binaural-base"
              max="1500"
              min="20"
              name="baseFrequency"
              step="0.1"
              type="number"
              value={baseFrequency}
              onChange={event =>
                setBaseFrequency(
                  clampFrequency(
                    Number.parseFloat(event.target.value),
                    20,
                    1500,
                    440,
                  ),
                )
              }
            />
          </label>
          <label className={styles.field}>
            <span>{t('binaural.beatFrequency')}</span>
            <input
              className={`${styles.input} ${styles.numberInput}`}
              id="binaural-beat"
              max="40"
              min="0.1"
              name="beatFrequency"
              step="0.1"
              type="number"
              value={beatFrequency}
              onChange={event =>
                setBeatFrequency(
                  clampFrequency(
                    Number.parseFloat(event.target.value),
                    0.1,
                    40,
                    10,
                  ),
                )
              }
            />
          </label>
        </div>
      )}

      <div className={styles.field}>
        <span>{t('binaural.volume')}</span>
        <Slider
          ariaLabel={t('binaural.volume')}
          max={1}
          min={0}
          step={0.01}
          value={volume}
          onChange={value => setVolume(value)}
        />
      </div>

      <div className={styles.btnRow}>
        <button
          aria-pressed={isPlaying}
          className={`${styles.btn} ${styles.btnPrimary} ${styles.btnFull} ${isPlaying ? styles.btnActive : ''}`}
          disabled={isPlaying}
          type="button"
          onClick={startSound}
        >
          {t('common.start')}
        </button>
        <button
          className={`${styles.btn} ${styles.btnFull}`}
          disabled={!isPlaying}
          type="button"
          onClick={stopSound}
        >
          {t('common.stop')}
        </button>
      </div>
    </div>
  );
}
