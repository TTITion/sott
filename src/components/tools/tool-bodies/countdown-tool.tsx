import { useCallback, useEffect, useState, type FormEvent } from 'react';

import { useT } from '@/contexts/locale';
import { padNumber } from '@/helpers/number';
import { useSoundEffect } from '@/hooks/use-sound-effect';
import { useSettingsStore } from '@/stores/settings';

import styles from '../tools.module.css';

function formatTime(time: number): string {
  const hrs = Math.floor(time / 3600);
  const mins = Math.floor((time % 3600) / 60);
  const secs = time % 60;

  return `${padNumber(hrs)}:${padNumber(mins)}:${padNumber(secs)}`;
}

export function CountdownTool() {
  const { t } = useT();
  const [hours, setHours] = useState(0);
  const [minutes, setMinutes] = useState(0);
  const [seconds, setSeconds] = useState(0);
  const [timeLeft, setTimeLeft] = useState(0);
  const [initialTime, setInitialTime] = useState(0);
  const [isActive, setIsActive] = useState(false);
  const [isFormVisible, setIsFormVisible] = useState(true);
  const alarmVolume = useSettingsStore(state => state.alarmVolume);
  const alarm = useSoundEffect('/sounds/alarm.mp3', alarmVolume);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;

    if (isActive && timeLeft > 0) {
      timer = setTimeout(() => setTimeLeft(current => current - 1), 1000);
    } else if (timeLeft === 0 && isActive) {
      alarm.play();
      setIsActive(false);
      setIsFormVisible(true);
    }

    return () => clearTimeout(timer);
  }, [isActive, timeLeft, alarm]);

  const handleStart = useCallback(
    (event?: FormEvent<HTMLFormElement>) => {
      event?.preventDefault();
      const totalTime = hours * 3600 + minutes * 60 + seconds;
      if (totalTime <= 0) return;

      setTimeLeft(totalTime);
      setInitialTime(totalTime);
      setIsActive(true);
      setIsFormVisible(false);
    },
    [hours, minutes, seconds],
  );

  const handleBack = useCallback(() => {
    setIsActive(false);
    setIsFormVisible(true);
    setTimeLeft(0);
  }, []);

  const duration = hours * 3600 + minutes * 60 + seconds;
  const elapsedTime = initialTime - timeLeft;
  const progress = initialTime > 0 ? (elapsedTime / initialTime) * 100 : 0;

  if (isFormVisible) {
    return (
      <form className={styles.stack} onSubmit={handleStart}>
        <div className={styles.countFields}>
          <label className={styles.field}>
            <span>{t('common.hours')}</span>
            <input
              className={`${styles.input} ${styles.numberInput}`}
              id="countdown-hours"
              inputMode="numeric"
              min={0}
              name="hours"
              type="number"
              value={hours}
              onChange={event =>
                setHours(
                  Math.max(0, Number.parseInt(event.target.value, 10) || 0),
                )
              }
            />
          </label>
          <label className={styles.field}>
            <span>{t('common.minutes')}</span>
            <input
              className={`${styles.input} ${styles.numberInput}`}
              id="countdown-minutes"
              inputMode="numeric"
              max={59}
              min={0}
              name="minutes"
              type="number"
              value={minutes}
              onChange={event =>
                setMinutes(
                  Math.max(
                    0,
                    Math.min(59, Number.parseInt(event.target.value, 10) || 0),
                  ),
                )
              }
            />
          </label>
          <label className={styles.field}>
            <span>{t('common.seconds')}</span>
            <input
              className={`${styles.input} ${styles.numberInput}`}
              id="countdown-seconds"
              inputMode="numeric"
              max={59}
              min={0}
              name="seconds"
              type="number"
              value={seconds}
              onChange={event =>
                setSeconds(
                  Math.max(
                    0,
                    Math.min(59, Number.parseInt(event.target.value, 10) || 0),
                  ),
                )
              }
            />
          </label>
        </div>
        <div className={styles.btnRow}>
          <button
            className={`${styles.btn} ${styles.btnPrimary}`}
            disabled={duration === 0}
            type="submit"
          >
            {t('countdown.start')}
          </button>
        </div>
      </form>
    );
  }

  return (
    <div className={styles.stack}>
      <div className={styles.countDisplay}>
        <span className={styles.countStatus}>
          {isActive ? t('countdown.countingDown') : t('countdown.paused')}
        </span>
        <span className={styles.countTime} role="timer">
          {formatTime(timeLeft)}
        </span>
        <div
          aria-label={t('countdown.progressAria')}
          aria-valuemax={initialTime}
          aria-valuemin={0}
          aria-valuenow={elapsedTime}
          className={styles.countProgress}
          role="progressbar"
        >
          <div className={styles.countFill} style={{ width: `${progress}%` }} />
        </div>
        <span className={styles.countElapsed}>
          {t('countdown.elapsed', { time: formatTime(elapsedTime) })}
        </span>
      </div>
      <div className={styles.btnRow}>
        <button className={styles.btn} type="button" onClick={handleBack}>
          {t('countdown.changeTime')}
        </button>
        <button
          aria-pressed={isActive}
          className={`${styles.btn} ${styles.btnPrimary} ${isActive ? styles.btnActive : ''}`}
          type="button"
          onClick={() => setIsActive(active => !active)}
        >
          {isActive ? t('countdown.pause') : t('countdown.resume')}
        </button>
      </div>
    </div>
  );
}
