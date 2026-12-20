import { useEffect, useRef, useState } from 'react';

import { applyLocalePreference, savedLocale } from '@/lib/locale';
import {
  applyTheme,
  savedThemePreference,
  THEME_STORAGE_KEY,
  type Theme,
} from '@/lib/theme';
import {
  sanitizeSyncedSettings,
  type SyncedSettings,
} from '@/lib/settings-sync';
import { apiRequest } from '@/stores/api';
import { useAuthStore } from '@/stores/auth';
import { useSettingsStore } from '@/stores/settings';

const PUSH_DEBOUNCE_MS = 500;
const THEME_CHANGE_EVENT = 'themechange';

/**
 * Mirrors all user settings (sound/alarm volume, hero art style and colour
 * theme) to the signed-in account. Logged-in visitors load the cloud copy on
 * sign-in and debounce-save every change; guests keep everything locally.
 */
export function CloudSettingsSync() {
  const user = useAuthStore(state => state.user);
  const globalVolume = useSettingsStore(state => state.globalVolume);
  const alarmVolume = useSettingsStore(state => state.alarmVolume);
  const artStyle = useSettingsStore(state => state.artStyle);
  const [theme, setTheme] = useState<Theme>('dark');
  const lastSyncedRef = useRef<string | null>(null);

  useEffect(() => {
    const syncTheme = () => setTheme(savedThemePreference());
    syncTheme();
    window.addEventListener(THEME_CHANGE_EVENT, syncTheme);
    return () => window.removeEventListener(THEME_CHANGE_EVENT, syncTheme);
  }, []);

  // Load the account copy on sign-in (or upload the local copy when the
  // account has none yet).
  useEffect(() => {
    lastSyncedRef.current = null;
    if (!user) return;

    let cancelled = false;

    const sync = async () => {
      try {
        const response = await apiRequest<{ settings: unknown }>(
          '/api/settings',
        );
        if (cancelled) return;

        const remote = sanitizeSyncedSettings(response.settings);
        if (remote) {
          lastSyncedRef.current = JSON.stringify(remote);
          applySyncedSettings(remote);
          return;
        }

        const store = useSettingsStore.getState();
        const local: SyncedSettings = {
          alarmVolume: store.alarmVolume,
          artStyle: store.artStyle,
          globalVolume: store.globalVolume,
          language: savedLocale(),
          theme: savedThemePreference(),
        };
        await apiRequest('/api/settings', {
          body: { settings: local },
          method: 'PUT',
        });
        if (cancelled) return;
        lastSyncedRef.current = JSON.stringify(local);
      } catch {
        // Offline or unavailable: keep using the local settings.
      }
    };

    void sync();

    return () => {
      cancelled = true;
    };
  }, [user]);

  // Debounce-save local changes made while signed in.
  useEffect(() => {
    if (!user || lastSyncedRef.current === null) return;

    const snapshot = JSON.stringify({
      alarmVolume,
      artStyle,
      globalVolume,
      language: savedLocale(),
      theme,
    });
    if (snapshot === lastSyncedRef.current) return;

    const timer = window.setTimeout(() => {
      apiRequest('/api/settings', {
        body: { settings: JSON.parse(snapshot) },
        method: 'PUT',
      })
        .then(() => {
          lastSyncedRef.current = snapshot;
        })
        .catch(() => {
          // Transient error: keep the local value; the next change retries.
        });
    }, PUSH_DEBOUNCE_MS);

    return () => window.clearTimeout(timer);
  }, [alarmVolume, artStyle, globalVolume, theme, user]);

  return null;
}

function applySyncedSettings(settings: SyncedSettings) {
  const store = useSettingsStore.getState();
  store.setGlobalVolume(settings.globalVolume);
  store.setAlarmVolume(settings.alarmVolume);
  store.setArtStyle(settings.artStyle);

  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, settings.theme);
  } catch {
    // Ignore storage errors; applyTheme still updates the document.
  }
  applyTheme(settings.theme);

  // Language goes last: switching it may navigate to the locale route and
  // unload this page (the other settings are already persisted above).
  applyLocalePreference(settings.language);
}
