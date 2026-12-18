import { useTranslation } from 'react-i18next';
import { tagLabelKey } from './posts.ts';

/** Names a post's tag in the interface's language; a tag the site does not know is shown as it is */
export function useTagLabel(): (tag: string) => string {
  const { t } = useTranslation();
  return (tag) => {
    const key = tagLabelKey(tag);
    return key ? t(key) : tag;
  };
}
