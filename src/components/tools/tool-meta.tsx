import type { ReactNode } from 'react';
import { FaHeadphonesAlt } from 'react-icons/fa';
import { IoIosMusicalNote, IoMdFlower } from 'react-icons/io';
import { IoMoonSharp } from 'react-icons/io5';
import { LuRadioTower } from 'react-icons/lu';
import { MdNotes, MdOutlineTimer, MdTaskAlt } from 'react-icons/md';
import { TbWaveSine } from 'react-icons/tb';

import type { MessageKey } from '@/i18n';
import type { ToolId } from '@/lib/tools';

export interface ToolMeta {
  descKey: MessageKey;
  icon: ReactNode;
  nameKey: MessageKey;
}

/**
 * Card metadata for every tools-tab card. Names and glyphs mirror the former
 * main-menu entries (sleep timer, countdown, notepad, todo, breathing,
 * binaural, isochronic, lofi, radio).
 */
export const TOOL_META: Record<ToolId, ToolMeta> = {
  sleepTimer: {
    descKey: 'tools.descs.sleepTimer',
    icon: <IoMoonSharp />,
    nameKey: 'menu.sleepTimer',
  },
  countdown: {
    descKey: 'tools.descs.countdown',
    icon: <MdOutlineTimer />,
    nameKey: 'menu.countdown',
  },
  notepad: {
    descKey: 'tools.descs.notepad',
    icon: <MdNotes />,
    nameKey: 'menu.notepad',
  },
  todo: {
    descKey: 'tools.descs.todo',
    icon: <MdTaskAlt />,
    nameKey: 'menu.todo',
  },
  breathing: {
    descKey: 'tools.descs.breathing',
    icon: <IoMdFlower />,
    nameKey: 'menu.breathing',
  },
  binaural: {
    descKey: 'tools.descs.binaural',
    icon: <FaHeadphonesAlt />,
    nameKey: 'menu.binaural',
  },
  isochronic: {
    descKey: 'tools.descs.isochronic',
    icon: <TbWaveSine />,
    nameKey: 'menu.isochronic',
  },
  lofi: {
    descKey: 'tools.descs.lofi',
    icon: <IoIosMusicalNote />,
    nameKey: 'menu.lofi',
  },
  radio: {
    descKey: 'tools.descs.radio',
    icon: <LuRadioTower />,
    nameKey: 'menu.radio',
  },
};
