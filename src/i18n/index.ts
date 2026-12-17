import { en } from './en';
import { zhCN } from './zh-CN';

export type Locale = 'en' | 'zh-CN';
export const LOCALES: ReadonlyArray<Locale> = ['en', 'zh-CN'];
export const DEFAULT_LOCALE: Locale = 'en';

type DeepString<T> = {
  [K in keyof T]: T[K] extends string ? string : DeepString<T[K]>;
};

type DotKeys<T, P extends string = ''> = {
  [K in keyof T & string]: T[K] extends string
    ? `${P}${K}`
    : DotKeys<T[K], `${P}${K}.`>;
}[keyof T & string];

export type MessageKey = DotKeys<typeof en>;

export const messages: Record<Locale, DeepString<typeof en>> = {
  en,
  'zh-CN': zhCN,
};

export const LOCALE_STORAGE_KEY = 'stillgrove-language';
export const LOCALE_COOKIE_KEY = 'stillgrove_locale';
export const LOCALES_WITH_LABELS: Record<Locale, string> = {
  en: 'English',
  'zh-CN': '简体中文',
};

export function isLocale(value: unknown): value is Locale {
  return value === 'en' || value === 'zh-CN';
}

export function localeFromPath(pathname: string): Locale {
  return /^\/zh(\/|$)/.test(pathname) ? 'zh-CN' : 'en';
}

export function localePath(locale: Locale, pathname = '/'): string {
  const stripped = pathname.replace(/^\/zh(?=\/|$)/, '') || '/';
  const normalized = stripped.startsWith('/') ? stripped : `/${stripped}`;

  if (locale === 'zh-CN') {
    return normalized === '/' ? '/zh' : `/zh${normalized}`;
  }

  return normalized;
}

export function htmlLang(locale: Locale): string {
  return locale === 'zh-CN' ? 'zh-CN' : 'en';
}

function lookup(source: unknown, key: string): unknown {
  return key.split('.').reduce<unknown>((current, part) => {
    if (current && typeof current === 'object') {
      return (current as Record<string, unknown>)[part];
    }
    return undefined;
  }, source);
}

export function interpolate(
  template: string,
  vars?: Record<string, string | number>,
): string {
  if (!vars) return template;

  return template.replace(/\{(\w+)\}/g, (match, name: string) => {
    const value = vars[name];
    return value === undefined ? match : String(value);
  });
}

/**
 * Translates a key dynamically (sound names, API error codes, etc.) and falls
 * back to English before returning the key itself.
 */
export function translate(
  locale: Locale,
  key: string,
  vars?: Record<string, string | number>,
): string {
  const primary = lookup(messages[locale], key);
  if (typeof primary === 'string') return interpolate(primary, vars);

  const fallback = lookup(messages[DEFAULT_LOCALE], key);
  if (typeof fallback === 'string') return interpolate(fallback, vars);

  if (import.meta.env.DEV) {
    console.warn(`[i18n] Missing message: ${key}`);
  }

  return key;
}

export function t(
  locale: Locale,
  key: MessageKey,
  vars?: Record<string, string | number>,
): string {
  return translate(locale, key, vars);
}

export function categoryLabel(locale: Locale, categoryId: string): string {
  return translate(locale, `categories.${categoryId}`);
}

export function soundLabel(
  locale: Locale,
  soundId: string,
  fallback = '',
): string {
  const value = translate(locale, `sounds.${soundId}`);
  return value === `sounds.${soundId}` ? fallback || soundId : value;
}

export function errorMessage(locale: Locale, code: string): string {
  return translate(locale, `errors.${code}`);
}

export function localizePath(locale: Locale, path: string): string {
  if (locale === 'en') return path;
  if (path === '/') return '/zh';
  return `/zh${path.startsWith('/') ? path : `/${path}`}`;
}

export { en, zhCN };
