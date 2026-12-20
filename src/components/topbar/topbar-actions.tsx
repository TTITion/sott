import { AccountButton } from '@/components/account/account-button';
import { CloudSettingsSync } from '@/components/cloud/cloud-settings-sync';
import { SoundSearch } from '@/components/sound-search/sound-search';
import { StoreConsumer } from '@/components/store-consumer';
import { Menu } from '@/components/toolbar/menu';
import { LocaleProvider } from '@/contexts/locale';
import { SnackbarProvider } from '@/contexts/snackbar';
import type { Locale } from '@/i18n';

import { LivePills } from './live-pills';
import ThemeToggle from './theme-toggle';

import styles from './topbar-actions.module.css';

interface TopbarActionsProps {
  locale: Locale;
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
          <SoundSearch />
        </StoreConsumer>
      </SnackbarProvider>
    </LocaleProvider>
  );
}
