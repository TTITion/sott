import { useEffect, useId } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { IoClose } from 'react-icons/io5';
import FocusTrap from 'focus-trap-react';

import { Portal } from '@/components/portal';
import { useT } from '@/contexts/locale';

import { fade, mix, slideY } from '@/lib/motion';
import { cn } from '@/helpers/styles';

import { ModalTitleIdContext } from './elements';
import styles from './modal.module.css';

interface ModalProps {
  children: React.ReactNode;
  closeOnEscape?: boolean;
  lockBody?: boolean;
  onClose: () => void;
  persist?: boolean;
  portalContainerRef?: React.Ref<HTMLDivElement>;
  show: boolean;
  wide?: boolean;
}

const TRANSITION_DURATION = 300;

// 引用计数滚动锁：防止嵌套弹窗（如 预设 → 登录）关闭其中一个时提前恢复背景滚动。
let bodyLockCount = 0;
let savedBodyOverflowY = '';

function acquireBodyLock() {
  if (bodyLockCount === 0) {
    savedBodyOverflowY = document.body.style.overflowY;
    document.body.style.overflowY = 'hidden';
  }
  bodyLockCount += 1;
}

function releaseBodyLock() {
  bodyLockCount = Math.max(0, bodyLockCount - 1);
  if (bodyLockCount === 0) {
    document.body.style.overflowY = savedBodyOverflowY;
  }
}

export function Modal({
  children,
  closeOnEscape = true,
  lockBody = true,
  onClose,
  persist = false,
  portalContainerRef,
  show,
  wide,
}: ModalProps) {
  const { t } = useT();
  const titleId = useId();
  const variants = {
    modal: mix(fade(), slideY(20)),
    overlay: fade(),
  };

  useEffect(() => {
    if (!show || !lockBody) return;

    acquireBodyLock();
    return releaseBodyLock;
  }, [show, lockBody]);

  useEffect(() => {
    function keyListener(e: KeyboardEvent) {
      if (show && closeOnEscape && e.key === 'Escape') {
        onClose();
      }
    }

    document.addEventListener('keydown', keyListener);

    return () => document.removeEventListener('keydown', keyListener);
  }, [closeOnEscape, onClose, show]);

  const animationProps = persist
    ? {
        animate: show ? 'show' : 'hidden',
      }
    : {
        animate: 'show',
        exit: 'hidden',
        initial: 'hidden',
      };

  const content = (
    <FocusTrap active={show}>
      <div>
        <motion.div
          {...animationProps}
          aria-hidden="true"
          className={styles.overlay}
          transition={{ duration: TRANSITION_DURATION / 1000 }}
          variants={variants.overlay}
          onClick={onClose}
        />
        <div className={styles.modal}>
          <motion.div
            {...animationProps}
            aria-labelledby={titleId}
            aria-modal="true"
            className={cn(styles.content, wide && styles.wide)}
            role="dialog"
            transition={{ duration: TRANSITION_DURATION / 1000 }}
            variants={variants.modal}
          >
            <button
              aria-label={t('common.close')}
              className={styles.close}
              type="button"
              onClick={onClose}
            >
              <IoClose aria-hidden="true" />
            </button>
            <ModalTitleIdContext.Provider value={titleId}>
              {children}
            </ModalTitleIdContext.Provider>
          </motion.div>
        </div>
        {portalContainerRef && <div ref={portalContainerRef} />}
      </div>
    </FocusTrap>
  );

  return (
    <Portal>
      {persist ? (
        <div style={{ display: show ? 'block' : 'none' }}>{content}</div>
      ) : (
        <AnimatePresence>{show && content}</AnimatePresence>
      )}
    </Portal>
  );
}
