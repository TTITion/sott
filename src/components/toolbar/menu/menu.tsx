import { useState, useMemo, useCallback, useEffect } from 'react';
import { IoMenu, IoClose } from 'react-icons/io5';
import { DropdownMenu } from 'radix-ui';
import { useHotkeys } from 'react-hotkeys-hook';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';

import {
  ShuffleItem,
  ShareItem,
  AboutItem,
  SettingsItem,
  ThemeItem,
  ArtStyleItem,
  LanguageItem,
  PresetsItem,
  ShortcutsItem,
} from './items';
import { Divider } from './divider';
import { ShareLinkModal } from '@/components/modals/share-link';
import { PresetsModal } from '@/components/modals/presets';
import { ShortcutsModal } from '@/components/modals/shortcuts';
import { SettingsModal } from '@/components/modals/settings';
import { AboutModal } from '@/components/modals/about';

import { fade } from '@/lib/motion';
import { useSoundStore } from '@/stores/sound';
import type { ToolId } from '@/lib/tools';

import styles from './menu.module.css';
import { useCloseListener } from '@/hooks/use-close-listener';
import { closeModals } from '@/lib/modal';
import { toggleTheme } from '@/lib/theme';
import { dispatch, subscribe } from '@/lib/event';
import { OPEN_PRESETS, OPEN_TOOL } from '@/constants/events';
import { switchTab } from '@/lib/tabs';
import { useT } from '@/contexts/locale';

export function Menu() {
  const { t } = useT();
  const [isOpen, setIsOpen] = useState(false);

  const noSelected = useSoundStore(state => state.noSelected());

  const initial = useMemo(
    () => ({
      about: false,
      presets: false,
      settings: false,
      shareLink: false,
      shortcuts: false,
    }),
    [],
  );

  const [modals, setModals] = useState(initial);

  const close = useCallback((name: string) => {
    setModals(prev => ({ ...prev, [name]: false }));
  }, []);

  const closeAll = useCallback(() => {
    setModals(initial);
    setIsOpen(false);
  }, [initial]);

  const open = useCallback(
    (name: string) => {
      closeAll();
      setIsOpen(false);
      closeModals();
      setModals(prev => ({ ...prev, [name]: true }));
    },
    [closeAll],
  );

  /** Jumps to the tools tab and reveals/focuses the requested card. */
  const openTool = useCallback(
    (id: ToolId) => {
      closeAll();
      closeModals();
      switchTab('tools');
      dispatch(OPEN_TOOL, id);
    },
    [closeAll],
  );

  useHotkeys('shift+m', () => setIsOpen(prev => !prev));
  useHotkeys('shift+alt+p', () => open('presets'));
  useHotkeys('shift+h', () => open('shortcuts'));
  useHotkeys('shift+a', () => open('about'));
  useHotkeys('shift+g', () => open('settings'));
  useHotkeys('shift+d', toggleTheme);
  useHotkeys('shift+s', () => open('shareLink'), { enabled: !noSelected });
  useHotkeys('shift+alt+t', () => openTool('sleepTimer'));
  useHotkeys('shift+c', () => openTool('countdown'));
  useHotkeys('shift+n', () => openTool('notepad'));
  useHotkeys('shift+t', () => openTool('todo'));
  useHotkeys('shift+b', () => openTool('breathing'));

  useEffect(() => subscribe(OPEN_PRESETS, () => open('presets')), [open]);

  useCloseListener(closeAll);

  const reduceMotion = useReducedMotion();
  const variants = reduceMotion
    ? fade()
    : {
        hidden: { opacity: 0, scale: 0.96, y: 10 },
        show: { opacity: 1, scale: 1, y: 0 },
      };
  const transition = reduceMotion
    ? { duration: 0 }
    : { damping: 30, mass: 0.7, stiffness: 520, type: 'spring' as const };

  return (
    <>
      <div className={styles.wrapper}>
        <DropdownMenu.Root
          modal={false}
          open={isOpen}
          onOpenChange={o => setIsOpen(o)}
        >
          <DropdownMenu.Trigger asChild>
            <button
              aria-label={t('menu.menuAria')}
              className={styles.menuButton}
            >
              {isOpen ? <IoClose /> : <IoMenu />}
            </button>
          </DropdownMenu.Trigger>

          <AnimatePresence>
            {isOpen && (
              <DropdownMenu.Portal forceMount>
                <DropdownMenu.Content
                  align="end"
                  asChild
                  collisionPadding={10}
                  side="top"
                  sideOffset={12}
                >
                  <motion.div
                    animate="show"
                    className={styles.menu}
                    exit="hidden"
                    initial="hidden"
                    transition={transition}
                    variants={variants}
                  >
                    <LanguageItem />
                    <ThemeItem />
                    <ArtStyleItem />

                    <Divider />
                    <PresetsItem open={() => open('presets')} />
                    <ShuffleItem />
                    <ShareItem open={() => open('shareLink')} />

                    <Divider />
                    <SettingsItem open={() => open('settings')} />
                    <ShortcutsItem open={() => open('shortcuts')} />
                    <AboutItem open={() => open('about')} />
                  </motion.div>
                </DropdownMenu.Content>
              </DropdownMenu.Portal>
            )}
          </AnimatePresence>
        </DropdownMenu.Root>
      </div>

      <ShareLinkModal
        show={modals.shareLink}
        onClose={() => close('shareLink')}
      />
      <ShortcutsModal
        show={modals.shortcuts}
        onClose={() => close('shortcuts')}
      />
      <SettingsModal show={modals.settings} onClose={() => close('settings')} />
      <PresetsModal show={modals.presets} onClose={() => close('presets')} />
      <AboutModal show={modals.about} onClose={() => close('about')} />
    </>
  );
}
