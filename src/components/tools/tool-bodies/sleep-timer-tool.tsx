import { useState, type FormEvent } from 'react';

import { useT } from '@/contexts/locale';
import { padNumber } from '@/helpers/number';
import { useSleepTimerStore } from '@/stores/sleep-timer';

import styles from '../tools.module.css';

function formatDuration(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(safe / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  const seconds = safe % 60;

  return `${padNumber(hours)}:${padNumber(minutes)}:${padNumber(seconds)}`;
}

export function SleepTimerTool() {
  const { t } = useT();
  const active = useSleepTimerStore(state => state.active);
  const remaining = useSleepTimerStore(state => state.remaining);
  const minutes = useSleepTimerStore(state => state.minutes);
  const start = useSleepTimerStore(state => state.start);
  const clear = useSleepTimerStore(state => state.clear);

  const [hours, setHours] = useState('0');
  const [mins, setMins] = useState('10');

  const totalMinutes =
    (Number.parseInt(hours, 10) || 0) * 60 + (Number.parseInt(mins, 10) || 0);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (totalMinutes <= 0) return;
    start(totalMinutes);
  };

  if (active) {
    return (
      <div className={styles.stack}>
        <div className={styles.timerDisplay}>
          <span className={styles.timerReverse}>
            {t('sleepTimer.minutesShort', { count: minutes })}
          </span>
          <span
            aria-label={t('dock.timerAria')}
            className={styles.timerMain}
            role="timer"
          >
            {formatDuration(remaining)}
          </span>
        </div>
        <div className={styles.btnRow}>
          <button className={styles.btn} type="button" onClick={() => clear()}>
            {t('sleepTimer.reset')}
          </button>
          <span className={styles.stepper}>{t('sleepTimer.autoFadeHint')}</span>
        </div>
      </div>
    );
  }

  return (
    <form className={styles.stack} onSubmit={handleSubmit}>
      <div className={styles.timerInputs}>
        <label className={styles.field}>
          <span>{t('common.hours')}</span>
          <input
            className={`${styles.input} ${styles.numberInput}`}
            id="sleep-timer-hours"
            max={23}
            min={0}
            name="hours"
            type="number"
            value={hours}
            onChange={event => setHours(event.target.value)}
          />
        </label>
        <label className={styles.field}>
          <span>{t('common.minutes')}</span>
          <input
            className={`${styles.input} ${styles.numberInput}`}
            id="sleep-timer-minutes"
            max={59}
            min={0}
            name="minutes"
            type="number"
            value={mins}
            onChange={event => setMins(event.target.value)}
          />
        </label>
      </div>
      <div className={styles.btnRow}>
        <button
          className={`${styles.btn} ${styles.btnPrimary}`}
          disabled={totalMinutes <= 0}
          type="submit"
        >
          {t('sleepTimer.start')}
        </button>
      </div>
    </form>
  );
}
