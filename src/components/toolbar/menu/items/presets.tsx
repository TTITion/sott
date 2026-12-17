import { RiPlayListFill } from 'react-icons/ri/index';

import { Item } from '../item';
import { useT } from '@/contexts/locale';

interface PresetsProps {
  open: () => void;
}

export function Presets({ open }: PresetsProps) {
  const { t } = useT();
  return (
    <Item
      icon={<RiPlayListFill />}
      label={t('menu.presets')}
      shortcut="Shift + Alt + P"
      onClick={open}
    />
  );
}
