import { useRegisterSW } from 'virtual:pwa-register/react'; // eslint-disable-line

import {
  Modal,
  ModalActions,
  ModalButton,
  ModalDescription,
  ModalHeader,
  ModalTitle,
} from '@/components/modal';
import { useT } from '@/contexts/locale';

export function ReloadModal() {
  const { t } = useT();
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW();

  const close = () => {
    setNeedRefresh(false);
  };

  return (
    <Modal show={needRefresh} onClose={close}>
      <ModalHeader>
        <div>
          <ModalTitle>{t('reload.title')}</ModalTitle>
          <ModalDescription>{t('reload.description')}</ModalDescription>
        </div>
      </ModalHeader>

      <ModalActions>
        <ModalButton onClick={close}>{t('common.close')}</ModalButton>
        <ModalButton
          variant="primary"
          onClick={() => updateServiceWorker(true)}
        >
          {t('common.reload')}
        </ModalButton>
      </ModalActions>
    </Modal>
  );
}
