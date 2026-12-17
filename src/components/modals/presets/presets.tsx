import { CloudMixes } from '@/components/cloud/cloud-mixes';
import { Modal, ModalHeader, ModalTitle } from '@/components/modal';
import { useT } from '@/contexts/locale';

import { List } from './list';
import { New } from './new';

import styles from './presets.module.css';

interface PresetsModalProps {
  onClose: () => void;
  show: boolean;
}

export function PresetsModal({ onClose, show }: PresetsModalProps) {
  const { t } = useT();

  return (
    <Modal show={show} onClose={onClose}>
      <ModalHeader>
        <ModalTitle>{t('presets.title')}</ModalTitle>
      </ModalHeader>

      <section aria-labelledby="local-mixes-title">
        <h3 className={styles.sectionTitle} id="local-mixes-title">
          {t('presets.localSection')}
        </h3>
        <New onSaved={onClose} />
        <div className={styles.divider} />
        <List close={onClose} />
      </section>

      <div className={styles.divider} />

      <CloudMixes close={onClose} />
    </Modal>
  );
}
