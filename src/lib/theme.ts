export const THEME_STORAGE_KEY = 'moodist-theme';

export type Theme = 'dark' | 'light' | 'system';

export const DEFAULT_THEME: Theme = 'dark';
export const themes: Theme[] = ['system', 'light', 'dark'];

/**
 * Browser/OS chrome color (address bar, installed-PWA status bar).
 * Matches the top edge of `.topbar` (its translucent gradient over the page
 * canvas) so the system status bar reads as a continuation of the page top.
 * Keep in sync with the pre-paint script in `src/layouts/layout.astro` and
 * `theme_color` in `astro.config.mjs`.
 */
export const THEME_COLORS = {
  dark: '#0b1017',
  light: '#fcfcfd',
} as const;

export function savedThemePreference(): Theme {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    return themes.includes(saved as Theme) ? (saved as Theme) : DEFAULT_THEME;
  } catch {
    return DEFAULT_THEME;
  }
}

export function resolveTheme(theme: Theme): Exclude<Theme, 'system'> {
  if (theme !== 'system') return theme;

  return window.matchMedia('(prefers-color-scheme: dark)').matches
    ? 'dark'
    : 'light';
}

export function applyTheme(theme: Theme) {
  const resolvedTheme = resolveTheme(theme);
  const root = document.documentElement;

  root.dataset.theme = resolvedTheme;
  root.style.colorScheme = resolvedTheme;

  const themeColor = document.querySelector<HTMLMetaElement>(
    'meta[name="theme-color"]',
  );
  themeColor?.setAttribute('content', THEME_COLORS[resolvedTheme]);
  document
    .querySelector<HTMLMetaElement>(
      'meta[name="apple-mobile-web-app-status-bar-style"]',
    )
    ?.setAttribute(
      'content',
      resolvedTheme === 'dark' ? 'black-translucent' : 'default',
    );

  window.dispatchEvent(new CustomEvent('themechange'));
}

export function toggleTheme() {
  const nextTheme =
    document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';

  try {
    localStorage.setItem(THEME_STORAGE_KEY, nextTheme);
  } catch {
    // 存储被禁用时仅切换当前会话主题。
  }
  applyTheme(nextTheme);
}
