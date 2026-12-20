import { useEffect, useMemo, useState } from 'react';
import { IoCheckmark, IoCopyOutline } from 'react-icons/io5';

import {
  Modal,
  ModalDescription,
  ModalHeader,
  ModalTitle,
} from '@/components/modal';
import { useT } from '@/contexts/locale';
import { useCopy } from '@/hooks/use-copy';
import { encodeShare, snapshotFromSoundState } from '@/lib/mix';
import { useSoundStore } from '@/stores/sound';

import styles from './share-link.module.css';

interface ShareLinkModalProps {
  onClose: () => void;
  show: boolean;
}

export function ShareLinkModal({ onClose, show }: ShareLinkModalProps) {
  const { t } = useT();
  const [baseUrl, setBaseUrl] = useState('');
  const sounds = useSoundStore(state => state.sounds);
  const { copy, copying } = useCopy();

  useEffect(() => {
    setBaseUrl(`${window.location.origin}${window.location.pathname}`);
  }, []);

  const payload = useMemo(
    () => encodeShare(snapshotFromSoundState(sounds)),
    [sounds],
  );

  const url = baseUrl ? `${baseUrl}?share=${payload}` : '';

  return (
    <Modal show={show} onClose={onClose}>
      <ModalHeader>
        <div>
          <ModalTitle>{t('share.title')}</ModalTitle>
          <ModalDescription>{t('share.description')}</ModalDescription>
        </div>
      </ModalHeader>
      <div className={styles.inputWrapper}>
        <input
          aria-label={t('share.copyAria')}
          id="share-url"
          name="shareUrl"
          readOnly
          type="text"
          value={url}
        />
        <button
          aria-label={copying ? t('share.copiedAria') : t('share.copyAria')}
          disabled={!url}
          title={copying ? t('share.copiedAria') : t('share.copyAria')}
          type="button"
          onClick={() => copy(url)}
        >
          {copying ? <IoCheckmark /> : <IoCopyOutline />}
        </button>
      </div>
    </Modal>
  );
}
