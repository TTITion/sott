import { LocaleProvider } from '@/contexts/locale';
import { useSceneContent } from '@/hooks/use-scene-content';
import type { Locale } from '@/i18n';

import styles from './hero-intro.module.css';

function HeroIntroInner() {
  const { copy, contentKey, sceneKey } = useSceneContent();

  return (
    <div className={styles.intro} data-scene-key={sceneKey}>
      <div className={styles.titleRow}>
        <h1 className={styles.title} key={contentKey}>
          <span className={styles.line}>{copy.titleLine1}</span>
          <span className={`${styles.line} ${styles.lineShift}`}>
            {copy.titleLine2}
          </span>
        </h1>
      </div>

      {copy.description && (
        <p className={styles.desc} key={`desc-${contentKey}`}>
          {copy.description}
        </p>
      )}
    </div>
  );
}

interface HeroIntroProps {
  locale?: Locale;
}

/** Hero title + optional intro paragraph; both follow the active scene's copy registry. */
export function HeroIntro({ locale = 'zh-CN' }: HeroIntroProps) {
  return (
    <LocaleProvider locale={locale}>
      <HeroIntroInner />
    </LocaleProvider>
  );
}
