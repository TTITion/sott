import { useEffect, useState } from 'react';
import { LuLaptop, LuMoon, LuSun } from 'react-icons/lu/index';

import { useT } from '@/contexts/locale';
import { Item } from '../item';

import {
  applyTheme,
  DEFAULT_THEME,
  savedThemePreference,
  THEME_STORAGE_KEY,
  type Theme as ThemePreference,
} from '@/lib/theme';

const icons = {
  dark: <LuMoon />,
  light: <LuSun />,
  system: <LuLaptop />,
};

export function Theme() {
  const { t } = useT();
  const [theme, setTheme] = useState<ThemePreference>(DEFAULT_THEME);

  useEffect(() => {
    const preference = savedThemePreference();

    setTheme(preference);
    applyTheme(preference);

    const syncTheme = () => setTheme(savedThemePreference());

    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const handleSystemThemeChange = () => {
      if (localStorage.getItem(THEME_STORAGE_KEY) === 'system') {
        applyTheme('system');
      }
    };

    media.addEventListener('change', handleSystemThemeChange);
    window.addEventListener('themechange', syncTheme);
    return () => {
      media.removeEventListener('change', handleSystemThemeChange);
      window.removeEventListener('themechange', syncTheme);
    };
  }, []);

  function selectTheme(nextTheme: ThemePreference) {
    setTheme(nextTheme);
    localStorage.setItem(THEME_STORAGE_KEY, nextTheme);
    applyTheme(nextTheme);
  }

  return (
    <>
      <Item
        active={theme === 'system'}
        icon={icons.system}
        label={t('menu.themeSystem')}
        onClick={() => selectTheme('system')}
      />
      <Item
        active={theme === 'light'}
        icon={icons.light}
        label={t('menu.themeLight')}
        onClick={() => selectTheme('light')}
      />
      <Item
        active={theme === 'dark'}
        icon={icons.dark}
        label={t('menu.themeDark')}
        onClick={() => selectTheme('dark')}
      />
    </>
  );
}
