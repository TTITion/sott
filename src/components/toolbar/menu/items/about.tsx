import { LuInfo } from 'react-icons/lu';

import { useT } from '@/contexts/locale';
import { Item } from '../item';

interface AboutProps {
  open: () => void;
}

export function About({ open }: AboutProps) {
  const { t } = useT();

  return (
    <Item
      icon={<LuInfo />}
      label={t('menu.about')}
      shortcut="Shift + A"
      onClick={open}
    />
  );
}
