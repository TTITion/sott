import { LuExternalLink, LuGithub } from 'react-icons/lu';

import {
  Modal,
  ModalDescription,
  ModalHeader,
  ModalTitle,
} from '@/components/modal';
import { useT } from '@/contexts/locale';
import { APP_VERSION, REPO_URL, SITE_NAME } from '@/lib/site';
import { count } from '@/lib/sounds';

import styles from './about.module.css';

interface AboutModalProps {
  onClose: () => void;
  show: boolean;
}

export function AboutModal({ onClose, show }: AboutModalProps) {
  const { t } = useT();

  return (
    <Modal show={show} onClose={onClose}>
      <ModalHeader>
        <div>
          <ModalTitle>{t('aboutModal.title')}</ModalTitle>
          <ModalDescription>{t('aboutModal.tagline')}</ModalDescription>
        </div>
      </ModalHeader>

      <p className={styles.intro}>{t('aboutModal.intro')}</p>

      <dl className={styles.meta}>
        <div className={styles.metaRow}>
          <dt>{t('aboutModal.versionLabel')}</dt>
          <dd className="mono">v{APP_VERSION}</dd>
        </div>
        <div className={styles.metaRow}>
          <dt>{t('aboutModal.soundsLabel')}</dt>
          <dd className="mono">{count()}</dd>
        </div>
        <div className={styles.metaRow}>
          <dt>{t('aboutModal.statusLabel')}</dt>
          <dd>{t('aboutModal.statusValue')}</dd>
        </div>
      </dl>

      <a
        className={styles.repo}
        href={REPO_URL}
        rel="noopener noreferrer"
        target="_blank"
      >
        <span className={styles.repoIcon}>
          <LuGithub aria-hidden="true" />
        </span>
        <span className={styles.repoText}>
          <span className={styles.repoLabel}>{t('aboutModal.repoLabel')}</span>
          <span className={styles.repoUrl}>{REPO_URL}</span>
        </span>
        <LuExternalLink aria-hidden="true" className={styles.repoArrow} />
      </a>

      <p className={styles.credit}>
        {t('aboutModal.credit', { name: SITE_NAME })}
      </p>
    </Modal>
  );
}
