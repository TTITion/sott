import { useState } from 'react';
import YouTube from 'react-youtube';

import { useT } from '@/contexts/locale';
import { padNumber } from '@/helpers/number';

import styles from '../tools.module.css';

const videos = [
  { channel: 'Lofi Girl', id: 'X4VbdwhkE10', title: 'lofi hip hop radio' },
  { channel: 'Lofi Girl', id: '4xDzrJKXOOY', title: 'synthwave radio' },
  { channel: 'Lofi Girl', id: 'CwPCy1GLS38', title: 'sad lofi radio' },
  { channel: 'Lofi Girl', id: 'S_MOd40zlYU', title: 'dark ambient radio' },
  { channel: 'Lofi Girl', id: 'N0snMcR6aaA', title: 'relaxing piano radio' },
];

export function LofiTool() {
  const { t } = useT();
  const [isAccepted, setIsAccepted] = useState(false);

  if (!isAccepted) {
    return (
      <div className={styles.lofiNotice}>
        <p>{t('lofi.notice')}</p>
        <div className={styles.btnRow}>
          <button
            className={`${styles.btn} ${styles.btnPrimary}`}
            type="button"
            onClick={() => setIsAccepted(true)}
          >
            {t('common.continue')}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.lofiVideos}>
      {videos.map((video, index) => (
        <div className={styles.lofiVideo} key={video.id}>
          <h3>
            <span className="mono">{padNumber(index + 1, 2)}</span>{' '}
            <strong>{video.channel}</strong> / {video.title}
          </h3>
          <div className={styles.lofiFrame}>
            <YouTube
              className={styles.lofiIframe}
              iframeClassName={styles.lofiIframe}
              videoId={video.id}
            />
          </div>
        </div>
      ))}
    </div>
  );
}
