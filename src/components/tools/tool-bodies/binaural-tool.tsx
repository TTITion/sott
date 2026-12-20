import { useCallback, useEffect, useRef, useState } from 'react';

import { Slider } from '@/components/slider';
import { useT } from '@/contexts/locale';
import type { MessageKey } from '@/i18n';

import styles from '../tools.module.css';

interface Preset {
  baseFrequency: number;
  beatFrequency: number;
  name: string;
}

const presets: Array<Preset> = [
  { baseFrequency: 100, beatFrequency: 2, name: 'Delta (Deep Sleep) 2 Hz' },
  { baseFrequency: 100, beatFrequency: 5, name: 'Theta (Meditation) 5 Hz' },
  { baseFrequency: 100, beatFrequency: 10, name: 'Alpha (Relaxation) 10 Hz' },
  { baseFrequency: 100, beatFrequency: 20, name: 'Beta (Focus) 20 Hz' },
  { baseFrequency: 100, beatFrequency: 40, name: 'Gamma (Cognition) 40 Hz' },
  { baseFrequency: 440, beatFrequency: 10, name: 'Custom' },
];

const PRESET_KEYS: Record<string, MessageKey> = {
  'Delta (Deep Sleep) 2 Hz': 'brainwavePresets.delta',
  'Theta (Meditation) 5 Hz': 'brainwavePresets.theta',
  'Alpha (Relaxation) 10 Hz': 'brainwavePresets.alpha',
  'Beta (Focus) 20 Hz': 'brainwavePresets.beta',
  'Gamma (Cognition) 40 Hz': 'brainwavePresets.gamma',
  Custom: 'brainwavePresets.custom',
};

function computeBinauralBeatOscillatorFrequencies(
  baseFrequency: number,
  beatFrequency: number,
) {
  return {
    leftFrequency: baseFrequency - beatFrequency / 2,
    rightFrequency: baseFrequency + beatFrequency / 2,
  };
}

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
    if (isPlaying) return;

    const audioContext = new window.AudioContext();
    audioContextRef.current = audioContext;

    const gainNode = audioContext.createGain();
    gainNode.gain.value = volume;
    gainNodeRef.current = gainNode;

    const leftOscillator = audioContext.createOscillator();
    const rightOscillator = audioContext.createOscillator();
    leftOscillatorRef.current = leftOscillator;
    rightOscillatorRef.current = rightOscillator;

    const { leftFrequency, rightFrequency } =
      computeBinauralBeatOscillatorFrequencies(baseFrequency, beatFrequency);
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
    if (!isPlaying) return;

    leftOscillatorRef.current?.stop();
    rightOscillatorRef.current?.stop();
    audioContextRef.current?.close();
    leftOscillatorRef.current = null;
    rightOscillatorRef.current = null;
    gainNodeRef.current = null;
    audioContextRef.current = null;

    setIsPlaying(false);
  }, [isPlaying]);

  useEffect(() => {
    if (gainNodeRef.current) gainNodeRef.current.gain.value = volume;
  }, [volume]);

  useEffect(() => {
    if (leftOscillatorRef.current && rightOscillatorRef.current) {
      const { leftFrequency, rightFrequency } =
        computeBinauralBeatOscillatorFrequencies(baseFrequency, beatFrequency);
      leftOscillatorRef.current.frequency.value = leftFrequency;
      rightOscillatorRef.current.frequency.value = rightFrequency;
    }
  }, [baseFrequency, beatFrequency]);

  useEffect(() => {
    return () => {
      leftOscillatorRef.current?.stop();
      rightOscillatorRef.current?.stop();
      audioContextRef.current?.close();
    };
  }, []);

  useEffect(() => {
    if (selectedPreset !== 'Custom') {
      const preset = presets.find(item => item.name === selectedPreset);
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
          {presets.map(preset => (
            <option key={preset.name} value={preset.name}>
              {t(PRESET_KEYS[preset.name])}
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
                setBaseFrequency(Number.parseFloat(event.target.value || '0'))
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
                setBeatFrequency(Number.parseFloat(event.target.value || '0'))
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
