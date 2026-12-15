import { useTranslation } from 'react-i18next';
import type { ClosetItem } from './items.ts';

/** What opens an item, in words ("opens at 40 XP"), as QB.reqText; '' for an item open from the start */
export function useUnlockText(): (item: ClosetItem) => string {
  const { t } = useTranslation();
  return ({ unlock }) => {
    if (unlock?.xp !== undefined) return t('queenb.unlock.xp', { xp: unlock.xp });
    if (unlock?.certificates !== undefined) return t('queenb.unlock.certificate');
    if (unlock?.streak !== undefined) return t('queenb.unlock.streak', { count: unlock.streak });
    return '';
  };
}
