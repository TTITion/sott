import { createContext, useContext, type ReactNode } from 'react';

import {
  type Locale,
  type MessageKey,
  t as translateKey,
  translate,
} from '@/i18n';

const LocaleContext = createContext<Locale>('zh-CN');

interface LocaleProviderProps {
  children: ReactNode;
  locale: Locale;
}

export function LocaleProvider({ children, locale }: LocaleProviderProps) {
  return (
    <LocaleContext.Provider value={locale}>{children}</LocaleContext.Provider>
  );
}

export function useLocale(): Locale {
  return useContext(LocaleContext);
}

export function useT() {
  const locale = useLocale();

  return {
    locale,
    t: (key: MessageKey, vars?: Record<string, string | number>) =>
      translateKey(locale, key, vars),
    translate: (key: string, vars?: Record<string, string | number>) =>
      translate(locale, key, vars),
  };
}
