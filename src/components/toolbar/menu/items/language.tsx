import { IoLanguage } from 'react-icons/io5/index';

import { useT } from '@/contexts/locale';
import { switchLocale } from '@/lib/locale';

import { Item } from '../item';

export function Language() {
  const { locale, t } = useT();
  const label =
    locale === 'zh-CN'
      ? t('language.switchToEnglish')
      : t('language.switchToChinese');

  return (
    <Item
      icon={<IoLanguage />}
      label={label}
      onClick={() => switchLocale(locale)}
    />
  );
}
