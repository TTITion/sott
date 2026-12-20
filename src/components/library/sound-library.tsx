import { useCallback, useEffect, useMemo, useState } from 'react';
import { BiSearch } from 'react-icons/bi';

import { Container } from '@/components/container';
import { LocaleProvider, useT } from '@/contexts/locale';
import { SnackbarProvider, useSnackbar } from '@/contexts/snackbar';
import { sounds as catalog } from '@/data/sounds';
import { cn } from '@/helpers/styles';
import { useAudibleCount } from '@/hooks/use-is-playing';
import { type Locale, categoryLabel, soundLabel } from '@/i18n';
import { ALL_SOUNDS, SOUND_ORDER } from '@/lib/scenes';
import { useSoundStore } from '@/stores/sound';

import styles from './sound-library.module.css';

const CATEGORY_IDS = catalog.categories.map(category => category.id);

function SoundLibraryInner() {
  const { t, locale } = useT();
  const showSnackbar = useSnackbar();
  const soundsState = useSoundStore(state => state.sounds);
  const audibleCount = useAudibleCount();
  const isEmpty = audibleCount === 0;

  const [category, setCategory] = useState<string>('all');
  const [query, setQuery] = useState('');
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setReady(true);
  }, []);

  const total = ALL_SOUNDS.length;

  const items = useMemo(() => {
    const normalized = query.trim().toLowerCase();

    return ALL_SOUNDS.filter(sound => {
      if (category !== 'all' && sound.categoryId !== category) return false;
      if (!normalized) return true;

      const label = soundLabel(locale, sound.id, sound.label).toLowerCase();
      const categoryTitle = categoryLabel(
        locale,
        sound.categoryId,
      ).toLowerCase();

      return (
        label.includes(normalized) ||
        sound.label.toLowerCase().includes(normalized) ||
        categoryTitle.includes(normalized) ||
        sound.id.includes(normalized)
      );
    });
  }, [category, locale, query]);

  const toggleSound = useCallback(
    (soundId: string) => {
      const store = useSoundStore.getState();

      if (store.locked) return;

      const name = soundLabel(locale, soundId, soundId);
      const state = store.sounds[soundId];

      if (state?.isSelected) {
        store.unselect(soundId);
        showSnackbar(t('library.unselectToast', { name }), 2000);
        return;
      }

      if (!state || state.volume < 0.55) store.setVolume(soundId, 0.55);
      store.select(soundId);
      store.play();

      showSnackbar(t('library.loadToast', { name }), 2000);
    },
    [locale, showSnackbar, t],
  );

  const clearAll = useCallback(() => {
    const store = useSoundStore.getState();

    if (store.locked) return;

    // Same behaviour as the mixer's clear button: unselectAll replaces the
    // sounds map immutably and turns playback off, so every surface resets.
    store.unselectAll();
    showSnackbar(t('mixer.toastClear'));
  }, [showSnackbar, t]);

  if (!ready) return <Container className={styles.panel}>{null}</Container>;

  return (
    <Container className={styles.panel}>
      <div className={styles.top}>
        <div className={styles.head}>
          <h2 className={styles.title}>
            <span className={styles.titleText}>{t('library.title')}</span>
            <span className={cn(styles.count, 'mono')}>
              <span className={styles.countValue}>{items.length}</span>
              <span className={styles.countSlash}>/</span>
              <span className={styles.countValue}>{total}</span>
            </span>
          </h2>
          <p className={styles.subtitle}>{t('library.subtitle')}</p>
        </div>

        <div className={styles.controls}>
          <div
            aria-label={t('browse.categoriesAria')}
            className={styles.categories}
            role="group"
          >
            <button
              aria-pressed={category === 'all'}
              className={cn(
                styles.chip,
                category === 'all' && styles.chipActive,
              )}
              type="button"
              onClick={() => setCategory('all')}
            >
              {t('library.all')}
            </button>
            {CATEGORY_IDS.map(id => (
              <button
                aria-pressed={category === id}
                className={cn(
                  styles.chip,
                  category === id && styles.chipActive,
                )}
                key={id}
                type="button"
                onClick={() => setCategory(id)}
              >
                {categoryLabel(locale, id)}
              </button>
            ))}
          </div>

          <div className={styles.selection}>
            <span className={styles.selectedCount}>
              {t('library.selectedCount', { count: audibleCount })}
            </span>
            <button
              aria-label={t('mixer.clearAria')}
              className={styles.clearBtn}
              data-library-clear="true"
              disabled={isEmpty}
              type="button"
              onClick={clearAll}
            >
              <svg
                aria-hidden="true"
                fill="none"
                height="14"
                stroke="currentColor"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="1.9"
                viewBox="0 0 24 24"
                width="14"
              >
                <path d="M4 7h16" />
                <path d="M9 7V5h6v2" />
                <path d="M6.5 7l.9 12h9.2l.9-12" />
                <path d="M10 11v5M14 11v5" />
              </svg>
              <span>{t('mixer.clear')}</span>
            </button>
          </div>

          <div className={styles.search}>
            <BiSearch aria-hidden="true" className={styles.searchIcon} />
            <input
              aria-label={t('library.searchAria')}
              autoComplete="off"
              className={styles.input}
              id="library-search"
              name="libraryQuery"
              placeholder={t('library.searchPlaceholder', { count: total })}
              type="search"
              value={query}
              onChange={event => setQuery(event.target.value)}
            />
          </div>
        </div>
      </div>

      <div className={styles.grid}>
        {items.length === 0 ? (
          <div className={styles.empty}>{t('library.empty')}</div>
        ) : (
          items.map(sound => {
            const selected = Boolean(soundsState[sound.id]?.isSelected);
            const number = String(
              (SOUND_ORDER.get(sound.id) ?? 0) + 1,
            ).padStart(2, '0');

            return (
              <button
                aria-pressed={selected}
                className={cn(styles.item, selected && styles.itemActive)}
                key={sound.id}
                type="button"
                onClick={() => toggleSound(sound.id)}
              >
                <span className={styles.itemText}>
                  <span className={styles.itemTitle}>
                    {soundLabel(locale, sound.id, sound.label)}
                  </span>
                  <span className={styles.itemCat}>
                    {categoryLabel(locale, sound.categoryId)}
                  </span>
                </span>
                <span className={cn(styles.badge, 'mono')}>#{number}</span>
              </button>
            );
          })
        )}
      </div>
    </Container>
  );
}

interface SoundLibraryProps {
  locale?: Locale;
}

export function SoundLibrary({ locale = 'zh-CN' }: SoundLibraryProps) {
  return (
    <LocaleProvider locale={locale}>
      <SnackbarProvider>
        <SoundLibraryInner />
      </SnackbarProvider>
    </LocaleProvider>
  );
}
