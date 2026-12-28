import { Suspense, lazy, useState } from 'react';

import { useT } from '@/contexts/locale';
import { padNumber } from '@/helpers/number';

import styles from '../tools.module.css';

const YouTube = lazy(() => import('react-youtube'));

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
  const [activeId, setActiveId] = useState<string | null>(null);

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
      {videos.map((video, index) => {
        const active = activeId === video.id;
        return (
          <div className={styles.lofiVideo} key={video.id}>
            <h3>
              <span className="mono">{padNumber(index + 1, 2)}</span>{' '}
              <strong>{video.channel}</strong> / {video.title}
            </h3>
            <div className={styles.lofiFrame}>
              {active ? (
                <Suspense fallback={null}>
                  <YouTube
                    className={styles.lofiIframe}
                    iframeClassName={styles.lofiIframe}
                    opts={{
                      host: 'https://www.youtube-nocookie.com',
                      playerVars: { autoplay: 1 },
                    }}
                    videoId={video.id}
                  />
                </Suspense>
              ) : (
                <button
                  aria-label={`${t('common.play')} ${video.channel} / ${video.title}`}
                  className={`${styles.btn} ${styles.btnPrimary}`}
                  style={{
                    height: '100%',
                    width: '100%',
                    borderRadius: '10px',
                  }}
                  type="button"
                  onClick={() => setActiveId(video.id)}
                >
                  {t('common.play')} · {video.title}
                </button>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
