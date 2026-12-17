import { Modal, ModalHeader, ModalTitle } from '@/components/modal';

import { useT } from '@/contexts/locale';

import styles from './shortcuts.module.css';

interface ShortcutsModalProps {
  onClose: () => void;
  show: boolean;
}

export function ShortcutsModal({ onClose, show }: ShortcutsModalProps) {
  const { t } = useT();
  const shortcuts = [
    {
      keys: ['Ctrl/⌘', 'K'],
      label: t('shortcuts.searchSounds'),
    },
    {
      keys: ['Shift', 'H'],
      label: t('shortcuts.shortcutsList'),
    },
    {
      keys: ['Shift', 'Alt', 'P'],
      label: t('shortcuts.presets'),
    },
    {
      keys: ['Shift', 'S'],
      label: t('shortcuts.shareSounds'),
    },
    {
      keys: ['Shift', 'Alt', 'T'],
      label: t('shortcuts.sleepTimer'),
    },
    {
      keys: ['Shift', 'C'],
      label: t('shortcuts.countdownTimer'),
    },
    {
      keys: ['Shift', 'P'],
      label: t('shortcuts.pomodoro'),
    },
    {
      keys: ['Shift', 'N'],
      label: t('shortcuts.notepad'),
    },
    {
      keys: ['Shift', 'G'],
      label: t('shortcuts.settings'),
    },
    {
      keys: ['Shift', 'D'],
      label: t('shortcuts.toggleTheme'),
    },
    {
      keys: ['Shift', 'T'],
      label: t('shortcuts.todo'),
    },
    {
      keys: ['Shift', 'B'],
      label: t('shortcuts.breathing'),
    },
    {
      keys: ['Shift', 'Space'],
      label: t('shortcuts.togglePlay'),
    },
    {
      keys: ['Shift', 'R'],
      label: t('shortcuts.unselectAll'),
    },
  ];

  return (
    <Modal show={show} onClose={onClose}>
      <ModalHeader>
        <ModalTitle>{t('shortcuts.title')}</ModalTitle>
      </ModalHeader>
      <div className={styles.shortcuts}>
        {shortcuts.map(shortcut => (
          <Row
            key={shortcut.label}
            keys={shortcut.keys}
            label={shortcut.label}
          />
        ))}
      </div>
    </Modal>
  );
}

interface RowProps {
  keys: Array<string>;
  label: string;
}

function Row({ keys, label }: RowProps) {
  return (
    <div className={styles.row}>
      <p className={styles.label}>{label}</p>
      <div className={styles.divider} />
      <div className={styles.keys}>
        {keys.map(key => (
          <Key key={`${label}-${key}`}>{key}</Key>
        ))}
      </div>
    </div>
  );
}

interface KeyProps {
  children: React.ReactNode;
}

function Key({ children }: KeyProps) {
  return <div className={styles.key}>{children}</div>;
}
