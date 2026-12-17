import { useState, useEffect } from 'react';

import {
  Modal,
  ModalActions,
  ModalButton,
  ModalDescription,
  ModalHeader,
  ModalTitle,
} from '@/components/modal';
import { useT } from '@/contexts/locale';
import { useSnackbar } from '@/contexts/snackbar';
import { sounds } from '@/data/sounds';
import { useCloseListener } from '@/hooks/use-close-listener';
import { soundLabel } from '@/i18n';
import { type MixSnapshot, parseShare } from '@/lib/mix';
import { useSoundStore } from '@/stores/sound';

import styles from './shared.module.css';

export function SharedModal() {
  const { t, locale } = useT();
  const applyMix = useSoundStore(state => state.applyMix);
  const showSnackbar = useSnackbar();

  const [isOpen, setIsOpen] = useState(false);
  const [sharedSounds, setSharedSounds] = useState<
    Array<{ id: string; label: string }>
  >([]);
  const [sharedSnapshot, setSharedSnapshot] = useState<MixSnapshot | null>(
    null,
  );

  useEffect(() => {
    const url = new URL(window.location.href);
    const share = url.searchParams.get('share');

    if (!share) return;

    const fallbackLabels: Record<string, string> = {};
    for (const category of sounds.categories) {
      for (const sound of category.sounds) {
        fallbackLabels[sound.id] = sound.label;
      }
    }

    const result = parseShare(share);

    if (result.ok) {
      const entries = Object.keys(result.snapshot.sounds).map(id => ({
        id,
        label: soundLabel(locale, id, fallbackLabels[id] || id),
      }));

      if (entries.length > 0) {
        setSharedSounds(entries);
        setSharedSnapshot(result.snapshot);
        setIsOpen(true);
      }
    }

    // Remove the share parameter without disturbing other query parameters.
    url.searchParams.delete('share');
    history.pushState({}, '', `${url.pathname}${url.search}${url.hash}`);
  }, [locale]);

  const handleOverride = () => {
    if (!sharedSnapshot) return;
    applyMix(sharedSnapshot);
    setIsOpen(false);
    showSnackbar(t('shared.done'));
  };

  useCloseListener(() => setIsOpen(false));

  return (
    <Modal show={isOpen} onClose={() => setIsOpen(false)}>
      <ModalHeader>
        <div>
          <ModalTitle>{t('shared.title')}</ModalTitle>
          <ModalDescription>{t('shared.description')}</ModalDescription>
        </div>
      </ModalHeader>
      <div className={styles.sounds}>
        {sharedSounds.map(sound => (
          <div className={styles.sound} key={sound.id}>
            {sound.label}
          </div>
        ))}
      </div>
      <ModalActions>
        <ModalButton onClick={() => setIsOpen(false)}>
          {t('common.cancel')}
        </ModalButton>
        <ModalButton variant="primary" onClick={handleOverride}>
          {t('common.override')}
        </ModalButton>
      </ModalActions>
    </Modal>
  );
}
