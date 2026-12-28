import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type SubmitEvent,
} from 'react';

import { useT } from '@/contexts/locale';
import { padNumber } from '@/helpers/number';
import { useSoundEffect } from '@/hooks/use-sound-effect';
import { useSettingsStore } from '@/stores/settings';

import styles from '../tools.module.css';

function formatTime(time: number): string {
  const safe = Math.max(0, Math.ceil(time));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;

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
  const endAtRef = useRef<number | null>(null);
  const alarmVolume = useSettingsStore(state => state.alarmVolume);
  const alarm = useSoundEffect('/sounds/alarm.mp3', alarmVolume);

  // 基于绝对时间戳 endAt 计算剩余秒数，避免后台标签页 setTimeout 节流导致计时漂移。
  useEffect(() => {
    if (!isActive) {
      endAtRef.current = null;
      return;
    }

    if (endAtRef.current === null) {
      setTimeLeft(current => {
        endAtRef.current = Date.now() + current * 1000;
        return current;
      });
    }

    const tick = () => {
      if (endAtRef.current === null) return;
      const remaining = Math.max(
        0,
        Math.ceil((endAtRef.current - Date.now()) / 1000),
      );
      setTimeLeft(remaining);
      if (remaining === 0) {
        endAtRef.current = null;
        alarm.play();
        setIsActive(false);
        setIsFormVisible(true);
      }
    };

    const timer = setInterval(tick, 250);
    return () => clearInterval(timer);
  }, [isActive, alarm]);

  const handleStart = useCallback(
    (event?: SubmitEvent<HTMLFormElement>) => {
      event?.preventDefault();
      const safeHours = Math.min(99, Math.max(0, hours));
      const safeMinutes = Math.min(59, Math.max(0, minutes));
      const safeSeconds = Math.min(59, Math.max(0, seconds));
      const totalTime = safeHours * 3600 + safeMinutes * 60 + safeSeconds;
      if (totalTime <= 0) return;

      endAtRef.current = Date.now() + totalTime * 1000;
      setTimeLeft(totalTime);
      setInitialTime(totalTime);
      setIsActive(true);
      setIsFormVisible(false);
    },
    [hours, minutes, seconds],
  );

  const handleBack = useCallback(() => {
    endAtRef.current = null;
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
              max={99}
              min={0}
              name="hours"
              type="number"
              value={hours}
              onChange={event =>
                setHours(
                  Math.max(
                    0,
                    Math.min(99, Number.parseInt(event.target.value, 10) || 0),
                  ),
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
