import { useCallback, useEffect, useRef, useState } from 'react';

import { Slider } from '@/components/slider';
import { useT } from '@/contexts/locale';

import {
  BRAINWAVE_PRESETS,
  BRAINWAVE_PRESET_KEYS,
  clampFrequency,
} from './brainwave-presets';
import styles from '../tools.module.css';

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
  const filterRef = useRef<BiquadFilterNode | null>(null);

  const startSound = () => {
    if (audioContextRef.current) return;

    const audioContext = new window.AudioContext();
    audioContextRef.current = audioContext;

    const gainNode = audioContext.createGain();
    gainNode.gain.value = Math.min(1, Math.max(0, volume));
    gainNodeRef.current = gainNode;

    const oscillator = audioContext.createOscillator();
    oscillator.frequency.value = clampFrequency(baseFrequency, 20, 2000, 440);
    oscillator.type = 'sine';
    oscillatorRef.current = oscillator;

    // 基准增益设为 0.5，配合 ±0.5 调制幅度使增益落在 [0, 1]，避免负增益相位反转。
    const beatGain = audioContext.createGain();
    beatGain.gain.value = 0.5;
    beatGainRef.current = beatGain;

    const modulator = audioContext.createOscillator();
    modulator.frequency.value = clampFrequency(beatFrequency, 0.1, 40, 10);
    modulator.type = 'square';
    modulatorRef.current = modulator;

    // 轻微低通滤波平滑方波跳变沿，消除可闻爆音（clicks）。
    const smoother = audioContext.createBiquadFilter();
    smoother.type = 'lowpass';
    smoother.frequency.value = Math.max(
      40,
      clampFrequency(beatFrequency, 0.1, 40, 10) * 6,
    );
    filterRef.current = smoother;

    const modulatorGain = audioContext.createGain();
    modulatorGain.gain.value = 0.5;

    modulator.connect(smoother).connect(modulatorGain).connect(beatGain.gain);
    oscillator
      .connect(beatGain)
      .connect(gainNode)
      .connect(audioContext.destination);

    oscillator.start();
    modulator.start();
    setIsPlaying(true);
  };

  const stopSound = useCallback(() => {
    if (!audioContextRef.current) return;

    oscillatorRef.current?.stop();
    modulatorRef.current?.stop();
    void audioContextRef.current.close().catch(() => {});
    oscillatorRef.current = null;
    modulatorRef.current = null;
    filterRef.current = null;
    beatGainRef.current = null;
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
    if (oscillatorRef.current) {
      oscillatorRef.current.frequency.value = clampFrequency(
        baseFrequency,
        20,
        2000,
        440,
      );
    }
  }, [baseFrequency]);

  useEffect(() => {
    const safeBeat = clampFrequency(beatFrequency, 0.1, 40, 10);
    if (modulatorRef.current) {
      modulatorRef.current.frequency.value = safeBeat;
    }
    if (filterRef.current) {
      filterRef.current.frequency.value = Math.max(40, safeBeat * 6);
    }
  }, [beatFrequency]);

  useEffect(() => {
    return () => {
      oscillatorRef.current?.stop();
      modulatorRef.current?.stop();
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
        <span>{t('isochronic.presetsLabel')}</span>
        <select
          className={styles.select}
          id="isochronic-preset"
          name="isochronicPreset"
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
                setBaseFrequency(
                  clampFrequency(
                    Number.parseFloat(event.target.value),
                    20,
                    2000,
                    440,
                  ),
                )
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
