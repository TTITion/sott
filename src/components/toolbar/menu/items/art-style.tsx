import { LuBox, LuPalette } from 'react-icons/lu';

import { useT } from '@/contexts/locale';
import { useSettingsStore } from '@/stores/settings';

import { Item } from '../item';

export function ArtStyle() {
  const { t } = useT();
  const artStyle = useSettingsStore(state => state.artStyle);
  const setArtStyle = useSettingsStore(state => state.setArtStyle);

  return (
    <>
      <Item
        active={artStyle === 'manga'}
        icon={<LuPalette />}
        label={t('menu.artStyleManga')}
        onClick={() => setArtStyle('manga')}
      />
      <Item
        active={artStyle === 'clay'}
        icon={<LuBox />}
        label={t('menu.artStyleClay')}
        onClick={() => setArtStyle('clay')}
      />
    </>
  );
}
