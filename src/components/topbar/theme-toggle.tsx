import { useCallback, useEffect, useState } from 'react';
import { LuMoon, LuSun } from 'react-icons/lu';

import { useT } from '@/contexts/locale';
import { cn } from '@/helpers/styles';
import {
  applyTheme,
  resolveTheme,
  savedThemePreference,
  THEME_STORAGE_KEY,
} from '@/lib/theme';

import styles from './theme-toggle.module.css';

type ResolvedTheme = 'dark' | 'light';

export default function ThemeToggle() {
  const { t } = useT();
  const [theme, setTheme] = useState<ResolvedTheme>('dark');

  useEffect(() => {
    const sync = () => setTheme(resolveTheme(savedThemePreference()));

    sync();
    window.addEventListener('themechange', sync);

    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const handleSystemChange = () => {
      if (savedThemePreference() === 'system') {
        applyTheme('system');
        sync();
      }
    };
    media.addEventListener('change', handleSystemChange);

    return () => {
      window.removeEventListener('themechange', sync);
      media.removeEventListener('change', handleSystemChange);
    };
  }, []);

  const choose = useCallback((next: ResolvedTheme) => {
    try {
      localStorage.setItem(THEME_STORAGE_KEY, next);
    } catch {
      // 存储被禁用时仅更新内存与 DOM 主题。
    }
    applyTheme(next);
    setTheme(next);
  }, []);

  return (
    <div aria-label={t('nav.themeAria')} className={styles.toggle} role="group">
      <button
        aria-label={t('nav.themeLight')}
        aria-pressed={theme === 'light'}
        className={cn(styles.button, theme === 'light' && styles.active)}
        title={t('nav.themeLight')}
        type="button"
        onClick={() => choose('light')}
      >
        <LuSun aria-hidden="true" />
      </button>
      <button
        aria-label={t('nav.themeDark')}
        aria-pressed={theme === 'dark'}
        className={cn(styles.button, theme === 'dark' && styles.active)}
        title={t('nav.themeDark')}
        type="button"
        onClick={() => choose('dark')}
      >
        <LuMoon aria-hidden="true" />
      </button>
    </div>
  );
}
