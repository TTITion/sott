import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { BiSearch } from 'react-icons/bi';

import { useT } from '@/contexts/locale';
import { sounds as catalog } from '@/data/sounds';
import { cn } from '@/helpers/styles';
import { categoryLabel, soundLabel } from '@/i18n';
import { ALL_SOUNDS } from '@/lib/scenes';

import styles from './track-palette.module.css';

const CATEGORY_IDS = catalog.categories.map(category => category.id);

interface SoundSelectedState {
  isSelected: boolean;
}

interface TrackPaletteProps {
  onClose: () => void;
  onToggle: (soundId: string) => void;
  soundsState: Record<string, SoundSelectedState | undefined>;
}

function CheckIcon() {
  return (
    <svg
      aria-hidden="true"
      fill="none"
      height="14"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="2"
      viewBox="0 0 24 24"
      width="14"
    >
      <path d="M5 12.5l4.5 4.5L19 7.5" />
    </svg>
  );
}

function PlusIcon() {
  return (
    <svg
      aria-hidden="true"
      fill="none"
      height="13"
      stroke="currentColor"
      strokeLinecap="round"
      strokeWidth="1.9"
      viewBox="0 0 24 24"
      width="13"
    >
      <path d="M12 5v14M5 12h14" />
    </svg>
  );
}

/**
 * Compact sound picker for the mixer: every catalog sound can be toggled in
 * or out of the track rack without leaving the mixer tab.
 */
export function TrackPalette({
  onClose,
  onToggle,
  soundsState,
}: TrackPaletteProps) {
  const { t, locale } = useT();
  const [category, setCategory] = useState('all');
  const [query, setQuery] = useState('');
  const panelRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };

    window.addEventListener('keydown', handleKey);
    const timer = window.setTimeout(() => inputRef.current?.focus(), 40);

    return () => {
      window.removeEventListener('keydown', handleKey);
      window.clearTimeout(timer);
    };
  }, [onClose]);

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

  if (typeof document === 'undefined') return null;

  return createPortal(
    <>
      <button
        aria-label={t('common.close')}
        className={styles.backdrop}
        tabIndex={-1}
        type="button"
        onClick={onClose}
      />
      <div
        aria-label={t('mixer.palette.title')}
        aria-modal="true"
        className={styles.dialog}
        ref={panelRef}
        role="dialog"
      >
        <div className={styles.head}>
          <div className={styles.headText}>
            <div className={styles.title}>{t('mixer.palette.title')}</div>
            <p className={styles.hint}>{t('mixer.palette.hint')}</p>
          </div>
          <button
            aria-label={t('common.close')}
            className={styles.close}
            type="button"
            onClick={onClose}
          >
            ×
          </button>
        </div>

        <div className={styles.controls}>
          <div className={styles.search}>
            <BiSearch aria-hidden="true" className={styles.searchIcon} />
            <input
              aria-label={t('mixer.palette.searchAria')}
              autoComplete="off"
              className={styles.input}
              id="palette-search"
              name="paletteQuery"
              placeholder={t('mixer.palette.searchPlaceholder', {
                count: total,
              })}
              ref={inputRef}
              type="search"
              value={query}
              onChange={event => setQuery(event.target.value)}
            />
          </div>
          <span className={cn(styles.count, 'mono')}>
            {t('mixer.palette.count', { shown: items.length, total })}
          </span>
        </div>

        <div
          aria-label={t('browse.categoriesAria')}
          className={styles.categories}
          role="group"
        >
          <button
            aria-pressed={category === 'all'}
            className={cn(styles.chip, category === 'all' && styles.chipActive)}
            type="button"
            onClick={() => setCategory('all')}
          >
            {t('mixer.palette.all')}
          </button>
          {CATEGORY_IDS.map(id => (
            <button
              aria-pressed={category === id}
              className={cn(styles.chip, category === id && styles.chipActive)}
              key={id}
              type="button"
              onClick={() => setCategory(id)}
            >
              {categoryLabel(locale, id)}
            </button>
          ))}
        </div>

        <div className={styles.list}>
          {items.length === 0 ? (
            <div className={styles.empty}>{t('mixer.palette.empty')}</div>
          ) : (
            items.map(sound => {
              const selected = Boolean(soundsState[sound.id]?.isSelected);

              return (
                <button
                  aria-pressed={selected}
                  className={cn(styles.item, selected && styles.itemActive)}
                  data-sound-id={sound.id}
                  key={sound.id}
                  type="button"
                  onClick={() => onToggle(sound.id)}
                >
                  <span aria-hidden="true" className={styles.itemIcon}>
                    {sound.icon}
                  </span>
                  <span className={styles.itemText}>
                    <span className={styles.itemTitle}>
                      {soundLabel(locale, sound.id, sound.label)}
                    </span>
                    <span className={styles.itemCat}>
                      {categoryLabel(locale, sound.categoryId)}
                    </span>
                  </span>
                  <span aria-hidden="true" className={styles.itemMark}>
                    {selected ? <CheckIcon /> : <PlusIcon />}
                  </span>
                </button>
              );
            })
          )}
        </div>
      </div>
    </>,
    document.body,
  );
}
