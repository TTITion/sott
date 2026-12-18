import { useState, useMemo, useCallback, useEffect } from 'react';
import { IoMenu, IoClose } from 'react-icons/io5/index';
import { DropdownMenu } from 'radix-ui';
import { useHotkeys } from 'react-hotkeys-hook';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';

import {
  ShuffleItem,
  ShareItem,
  SourceItem,
  SettingsItem,
  ThemeItem,
  LanguageItem,
  PresetsItem,
  ShortcutsItem,
  SleepTimerItem,
  BreathingExerciseItem,
  FlowmodoroItem,
  NotepadItem,
  TodoItem,
  CountdownItem,
  BinauralItem,
  IsochronicItem,
  LofiItem,
  RadioItem,
} from './items';
import { Divider } from './divider';
import { ShareLinkModal } from '@/components/modals/share-link';
import { PresetsModal } from '@/components/modals/presets';
import { ShortcutsModal } from '@/components/modals/shortcuts';
import { SleepTimerModal } from '@/components/modals/sleep-timer';
import { SettingsModal } from '@/components/modals/settings';
import { BreathingExerciseModal } from '@/components/modals/breathing';
import { BinauralModal } from '@/components/modals/binaural';
import { IsochronicModal } from '@/components/modals/isochronic';
import { LofiModal } from '@/components/modals/lofi';
import { RadioModal } from '@/components/modals/radio';
import { Flowmodoro, Notepad, Todo, Countdown } from '@/components/toolbox';

import { fade } from '@/lib/motion';
import { useSoundStore } from '@/stores/sound';

import styles from './menu.module.css';
import { useCloseListener } from '@/hooks/use-close-listener';
import { closeModals } from '@/lib/modal';
import { toggleTheme } from '@/lib/theme';
import { subscribe } from '@/lib/event';
import { OPEN_PRESETS } from '@/constants/events';
import { useT } from '@/contexts/locale';

export function Menu() {
  const { t } = useT();
  const [isOpen, setIsOpen] = useState(false);
  const [radioPlaying, setRadioPlaying] = useState(false);

  const noSelected = useSoundStore(state => state.noSelected());

  const initial = useMemo(
    () => ({
      binaural: false,
      breathing: false,
      countdown: false,
      isochronic: false,
      lofi: false,
      radio: false,
      notepad: false,
      flowmodoro: false,
      presets: false,
      settings: false,
      shareLink: false,
      shortcuts: false,
      sleepTimer: false,
      todo: false,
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

  useHotkeys('shift+m', () => setIsOpen(prev => !prev));
  useHotkeys('shift+alt+p', () => open('presets'));
  useHotkeys('shift+h', () => open('shortcuts'));
  useHotkeys('shift+b', () => open('breathing'));
  useHotkeys('shift+n', () => open('notepad'));
  useHotkeys('shift+f', () => open('flowmodoro'));
  useHotkeys('shift+t', () => open('todo'));
  useHotkeys('shift+c', () => open('countdown'));
  useHotkeys('shift+g', () => open('settings'));
  useHotkeys('shift+d', toggleTheme);
  useHotkeys('shift+s', () => open('shareLink'), { enabled: !noSelected });
  useHotkeys('shift+alt+t', () => open('sleepTimer'));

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
                    <Divider />
                    <PresetsItem open={() => open('presets')} />
                    <ShareItem open={() => open('shareLink')} />
                    <ShuffleItem />
                    <SleepTimerItem open={() => open('sleepTimer')} />

                    <Divider />
                    <CountdownItem open={() => open('countdown')} />
                    <FlowmodoroItem open={() => open('flowmodoro')} />
                    <NotepadItem open={() => open('notepad')} />
                    <TodoItem open={() => open('todo')} />
                    <BreathingExerciseItem open={() => open('breathing')} />

                    <Divider />
                    <BinauralItem open={() => open('binaural')} />
                    <IsochronicItem open={() => open('isochronic')} />
                    <LofiItem open={() => open('lofi')} />
                    <RadioItem
                      active={radioPlaying}
                      open={() => open('radio')}
                    />

                    <Divider />
                    <SettingsItem open={() => open('settings')} />
                    <ThemeItem />
                    <Divider />
                    <ShortcutsItem open={() => open('shortcuts')} />
                    <SourceItem />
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
      <BreathingExerciseModal
        show={modals.breathing}
        onClose={() => close('breathing')}
      />
      <ShortcutsModal
        show={modals.shortcuts}
        onClose={() => close('shortcuts')}
      />
      <SettingsModal show={modals.settings} onClose={() => close('settings')} />
      <Flowmodoro
        open={() => open('flowmodoro')}
        show={modals.flowmodoro}
        onClose={() => close('flowmodoro')}
      />
      <Notepad show={modals.notepad} onClose={() => close('notepad')} />
      <Todo show={modals.todo} onClose={() => close('todo')} />
      <Countdown show={modals.countdown} onClose={() => close('countdown')} />
      <PresetsModal show={modals.presets} onClose={() => close('presets')} />
      <SleepTimerModal
        show={modals.sleepTimer}
        onClose={() => close('sleepTimer')}
      />
      <BinauralModal show={modals.binaural} onClose={() => close('binaural')} />
      <IsochronicModal
        show={modals.isochronic}
        onClose={() => close('isochronic')}
      />
      <LofiModal show={modals.lofi} onClose={() => close('lofi')} />
      <RadioModal
        show={modals.radio}
        onClose={() => close('radio')}
        onPlayingChange={setRadioPlaying}
      />
    </>
  );
}
