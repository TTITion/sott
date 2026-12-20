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

export function IsochronicTool() {
  const { t } = useT();
  const [baseFrequency, setBaseFrequency] = useState<number>(440);
  const [beatFrequency, setBeatFrequency] = useState<number>(10);
  const [volume, setVolume] = useState<number>(0.5);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [selectedPreset, setSelectedPreset] = useState<string>('Custom');

  const audioContextRef = useRef<AudioContext | null>(null);
  const oscillatorRef = useRef<OscillatorNode | null>(null);
  const gainNodeRef = useRef<GainNode | null>(null);
  const beatGainRef = useRef<GainNode | null>(null);
  const modulatorRef = useRef<OscillatorNode | null>(null);

  const startSound = () => {
    if (isPlaying) return;

    const audioContext = new window.AudioContext();
    audioContextRef.current = audioContext;

    const gainNode = audioContext.createGain();
    gainNode.gain.value = volume;
    gainNodeRef.current = gainNode;

    const oscillator = audioContext.createOscillator();
    oscillator.frequency.value = baseFrequency;
    oscillator.type = 'sine';
    oscillatorRef.current = oscillator;

    const beatGain = audioContext.createGain();
    beatGain.gain.value = 0;
    beatGainRef.current = beatGain;

    const modulator = audioContext.createOscillator();
    modulator.frequency.value = beatFrequency;
    modulator.type = 'square';
    modulatorRef.current = modulator;

    const modulatorGain = audioContext.createGain();
    modulatorGain.gain.value = 0.5;

    modulator.connect(modulatorGain).connect(beatGain.gain);
    oscillator
      .connect(beatGain)
      .connect(gainNode)
      .connect(audioContext.destination);

    oscillator.start();
    modulator.start();
    setIsPlaying(true);
  };

  const stopSound = useCallback(() => {
    if (!isPlaying) return;

    oscillatorRef.current?.stop();
    modulatorRef.current?.stop();
    audioContextRef.current?.close();
    oscillatorRef.current = null;
    modulatorRef.current = null;
    beatGainRef.current = null;
    gainNodeRef.current = null;
    audioContextRef.current = null;

    setIsPlaying(false);
  }, [isPlaying]);

  useEffect(() => {
    if (gainNodeRef.current) gainNodeRef.current.gain.value = volume;
  }, [volume]);

  useEffect(() => {
    if (oscillatorRef.current)
      oscillatorRef.current.frequency.value = baseFrequency;
  }, [baseFrequency]);

  useEffect(() => {
    if (modulatorRef.current)
      modulatorRef.current.frequency.value = beatFrequency;
  }, [beatFrequency]);

  useEffect(() => {
    return () => {
      oscillatorRef.current?.stop();
      modulatorRef.current?.stop();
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
        <span>{t('isochronic.presetsLabel')}</span>
        <select
          className={styles.select}
          id="isochronic-preset"
          name="isochronicPreset"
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
            <span>{t('isochronic.baseFrequency')}</span>
            <input
              className={`${styles.input} ${styles.numberInput}`}
              id="isochronic-base"
              max="2000"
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
            <span>{t('isochronic.toneFrequency')}</span>
            <input
              className={`${styles.input} ${styles.numberInput}`}
              id="isochronic-tone"
              max="40"
              min="0.1"
              name="toneFrequency"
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
        <span>{t('isochronic.volume')}</span>
        <Slider
          ariaLabel={t('isochronic.volume')}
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
