import {
  isLocale,
  LOCALE_COOKIE_KEY,
  LOCALE_STORAGE_KEY,
  localeFromPath,
  localePath,
  type Locale,
} from '@/i18n';
import { savedThemePreference } from '@/lib/theme';
import { apiRequest } from '@/stores/api';
import { useAuthStore } from '@/stores/auth';
import { useSettingsStore } from '@/stores/settings';

/** Reads the saved language preference (localStorage → cookie → default). */
export function savedLocale(): Locale {
  if (typeof window === 'undefined') return 'zh-CN';

  try {
    const saved = localStorage.getItem(LOCALE_STORAGE_KEY);
    if (isLocale(saved)) return saved;
  } catch {
    // Storage may be unavailable; fall through to the cookie.
  }

  try {
    const match = document.cookie.match(
      new RegExp(`(?:^|; )${LOCALE_COOKIE_KEY}=([^;]+)`),
    );
    const value = match?.[1] ? decodeURIComponent(match[1]) : null;
    if (isLocale(value)) return value;
  } catch {
    // Ignore cookie access errors.
  }

  return 'zh-CN';
}

/** Persists the language preference in localStorage and a first-party cookie. */
export function persistLocale(locale: Locale) {
  try {
    localStorage.setItem(LOCALE_STORAGE_KEY, locale);
    // biome-ignore lint/suspicious/noDocumentCookie: persists the manual language choice alongside localStorage
    document.cookie = `${LOCALE_COOKIE_KEY}=${encodeURIComponent(locale)}; path=/; max-age=31536000; samesite=lax`;
  } catch {
    // Language switching still works without storage access.
  }
}

function navigateToLocale(locale: Locale) {
  const nextPath = localePath(locale, window.location.pathname);
  window.location.assign(
    nextPath + window.location.search + window.location.hash,
  );
}

/**
 * Applies a language preference from cloud settings: persists it and, when it
 * differs from the language of the current page, navigates to the matching
 * locale route. Returns true when a navigation was triggered.
 */
export function applyLocalePreference(locale: Locale): boolean {
  if (typeof window === 'undefined') return false;

  persistLocale(locale);

  if (localeFromPath(window.location.pathname) === locale) return false;

  navigateToLocale(locale);
  return true;
}

/**
 * Pushes the target language together with the current local settings so a
 * signed-in language switch is not reverted by the cloud copy on reload.
 */
async function pushLanguageToAccount(locale: Locale) {
  if (typeof window === 'undefined') return;
  if (!useAuthStore.getState().user) return;

  const store = useSettingsStore.getState();

  try {
    await apiRequest('/api/settings', {
      body: {
        settings: {
          alarmVolume: store.alarmVolume,
          artStyle: store.artStyle,
          globalVolume: store.globalVolume,
          language: locale,
          theme: savedThemePreference(),
        },
      },
      method: 'PUT',
    });
  } catch {
    // Offline: keep the local language choice; the next sync retries.
  }
}

export async function switchLocale(locale: Locale) {
  const target: Locale = locale === 'zh-CN' ? 'en' : 'zh-CN';

  persistLocale(target);
  await pushLanguageToAccount(target);
  navigateToLocale(target);
}
