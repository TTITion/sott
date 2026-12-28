import { Suspense, lazy, useEffect, useState } from 'react';

import { AccountButton } from '@/components/account/account-button';
import { CloudSettingsSync } from '@/components/cloud/cloud-settings-sync';
import { StoreConsumer } from '@/components/store-consumer';
import { Menu } from '@/components/toolbar/menu';
import { OPEN_SOUND_SEARCH } from '@/constants/events';
import { LocaleProvider } from '@/contexts/locale';
import { SnackbarProvider } from '@/contexts/snackbar';
import type { Locale } from '@/i18n';
import { subscribe } from '@/lib/event';
import { closeModals } from '@/lib/modal';

import { LivePills } from './live-pills';
import ThemeToggle from './theme-toggle';

import styles from './topbar-actions.module.css';

const SoundSearch = lazy(() =>
  import('@/components/sound-search/sound-search').then(m => ({
    default: m.SoundSearch,
  })),
);

interface TopbarActionsProps {
  locale: Locale;
}

/**
 * 仅在首次触发搜索（Cmd/Ctrl+K 或 OPEN_SOUND_SEARCH）时懒加载 SoundSearch（含 cmdk）。
 */
function LazySoundSearch() {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    if (mounted) return;

    const trigger = () => {
      closeModals();
      setMounted(true);
    };

    const unsubscribe = subscribe(OPEN_SOUND_SEARCH, trigger);
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() === 'k' && (event.metaKey || event.ctrlKey)) {
        event.preventDefault();
        trigger();
      }
    };

    document.addEventListener('keydown', onKeyDown);
    return () => {
      unsubscribe();
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [mounted]);

  if (!mounted) return null;

  return (
    <Suspense fallback={null}>
      <SoundSearch initialOpen />
    </Suspense>
  );
}

/**
 * Right-hand topbar cluster: live readouts (playback + scheme), account,
 * light/dark toggle and the main menu — all sharing the same glass language.
 */
export function TopbarActions({ locale }: TopbarActionsProps) {
  return (
    <LocaleProvider locale={locale}>
      <SnackbarProvider>
        <StoreConsumer>
          <div className={styles.live} data-topbar-live>
            <LivePills />
          </div>
          <CloudSettingsSync />
          <div className={styles.actions} data-topbar-actions>
            <AccountButton />
            <ThemeToggle />
            <Menu />
          </div>
          <LazySoundSearch />
        </StoreConsumer>
      </SnackbarProvider>
    </LocaleProvider>
  );
}
