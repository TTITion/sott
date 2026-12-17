import { IoShareSocialSharp } from 'react-icons/io5/index';

import { Item } from '../item';

import { useSoundStore } from '@/stores/sound';
import { useT } from '@/contexts/locale';

interface ShareProps {
  open: () => void;
}

export function Share({ open }: ShareProps) {
  const { t } = useT();
  const noSelected = useSoundStore(state => state.noSelected());

  return (
    <Item
      disabled={noSelected}
      icon={<IoShareSocialSharp />}
      label={t('menu.share')}
      shortcut="Shift + S"
      onClick={open}
    />
  );
}
