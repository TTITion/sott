import { useEffect, useState } from 'react';

import { LocaleProvider } from '@/contexts/locale';
import type { Locale } from '@/i18n';

import { ReloadModal } from './reload-modal';

interface ReloadProps {
  locale?: Locale;
}

export function Reload({ locale = 'en' }: ReloadProps) {
  const [isBrowser, setIsBrowser] = useState(false);

  useEffect(() => setIsBrowser(true), []);

  return isBrowser ? (
    <LocaleProvider locale={locale}>
      <ReloadModal />
    </LocaleProvider>
  ) : null;
}
