import {
  Suspense,
  lazy,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from 'react';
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

const ShareLinkModal = lazy(() =>
  import('@/components/modals/share-link').then(m => ({
    default: m.ShareLinkModal,
  })),
);
const PresetsModal = lazy(() =>
  import('@/components/modals/presets').then(m => ({
    default: m.PresetsModal,
  })),
);
const ShortcutsModal = lazy(() =>
  import('@/components/modals/shortcuts').then(m => ({
    default: m.ShortcutsModal,
  })),
);
const SettingsModal = lazy(() =>
  import('@/components/modals/settings').then(m => ({
    default: m.SettingsModal,
  })),
);
const AboutModal = lazy(() =>
  import('@/components/modals/about').then(m => ({ default: m.AboutModal })),
);

export function Menu() {
  const { t } = useT();
  const [isOpen, setIsOpen] = useState(false);

  const noSelected = useSoundStore(state =>
    Object.values(state.sounds).every(sound => !sound.isSelected),
  );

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
              type="button"
            >
              {isOpen ? (
                <IoClose aria-hidden="true" />
              ) : (
                <IoMenu aria-hidden="true" />
              )}
            </button>
          </DropdownMenu.Trigger>

          <AnimatePresence>
            {isOpen && (
              <DropdownMenu.Portal forceMount>
                <DropdownMenu.Content
                  align="end"
                  asChild
                  collisionPadding={10}
                  side="bottom"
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

      <Suspense fallback={null}>
        {modals.shareLink && (
          <ShareLinkModal
            show={modals.shareLink}
            onClose={() => close('shareLink')}
          />
        )}
        {modals.shortcuts && (
          <ShortcutsModal
            show={modals.shortcuts}
            onClose={() => close('shortcuts')}
          />
        )}
        {modals.settings && (
          <SettingsModal
            show={modals.settings}
            onClose={() => close('settings')}
          />
        )}
        {modals.presets && (
          <PresetsModal
            show={modals.presets}
            onClose={() => close('presets')}
          />
        )}
        {modals.about && (
          <AboutModal show={modals.about} onClose={() => close('about')} />
        )}
      </Suspense>
    </>
  );
}
