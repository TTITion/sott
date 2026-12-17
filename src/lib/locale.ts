import { LOCALE_STORAGE_KEY, localePath, type Locale } from '@/i18n';

export function switchLocale(locale: Locale) {
  const target: Locale = locale === 'zh-CN' ? 'en' : 'zh-CN';

  try {
    localStorage.setItem(LOCALE_STORAGE_KEY, target);
  } catch {
    // Language switching still works without storage access.
  }

  const nextPath = localePath(target, window.location.pathname);
  window.location.assign(
    nextPath + window.location.search + window.location.hash,
  );
}
