import { BiShuffle } from 'react-icons/bi/index';

import { useSoundStore } from '@/stores/sound';

import { Item } from '../item';
import { useT } from '@/contexts/locale';

export function Shuffle() {
  const { t } = useT();
  const shuffle = useSoundStore(state => state.shuffle);
  const locked = useSoundStore(state => state.locked);

  return (
    <Item
      disabled={locked}
      icon={<BiShuffle />}
      label={t('menu.shuffle')}
      onClick={shuffle}
    />
  );
}
