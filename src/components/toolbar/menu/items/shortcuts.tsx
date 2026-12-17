import { MdKeyboardCommandKey } from 'react-icons/md/index';

import { Item } from '../item';
import { useT } from '@/contexts/locale';

interface ShortcutsProps {
  open: () => void;
}

export function Shortcuts({ open }: ShortcutsProps) {
  const { t } = useT();
  return (
    <Item
      icon={<MdKeyboardCommandKey />}
      label={t('menu.shortcuts')}
      shortcut="Shift + H"
      onClick={open}
    />
  );
}
