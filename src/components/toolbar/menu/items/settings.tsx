import { IoSettingsSharp } from 'react-icons/io5/index';

import { Item } from '../item';
import { useT } from '@/contexts/locale';

interface SettingsProps {
  open: () => void;
}

export function Settings({ open }: SettingsProps) {
  const { t } = useT();
  return (
    <Item
      icon={<IoSettingsSharp />}
      label={t('menu.settings')}
      shortcut="Shift + G"
      onClick={open}
    />
  );
}
