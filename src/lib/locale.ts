import {
  LOCALE_COOKIE_KEY,
  LOCALE_STORAGE_KEY,
  localePath,
  type Locale,
} from '@/i18n';

export function switchLocale(locale: Locale) {
  const target: Locale = locale === 'zh-CN' ? 'en' : 'zh-CN';

  try {
    localStorage.setItem(LOCALE_STORAGE_KEY, target);
    // biome-ignore lint/suspicious/noDocumentCookie: persists the manual language choice alongside localStorage
    document.cookie = `${LOCALE_COOKIE_KEY}=${encodeURIComponent(target)}; path=/; max-age=31536000; samesite=lax`;
  } catch {
    // Language switching still works without storage access.
  }

  const nextPath = localePath(target, window.location.pathname);
  window.location.assign(
    nextPath + window.location.search + window.location.hash,
  );
}
