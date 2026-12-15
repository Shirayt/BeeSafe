import { useTranslation } from 'react-i18next';
import { TEACHER_PAGE } from '../../styles/sheets.ts';
import { PlaceholderPage } from '../PlaceholderPage.tsx';

/** /teacher/feed: the educator feed. Ported in phase 7 */
export function EducatorFeedPage() {
  const { t } = useTranslation();
  return <PlaceholderPage title={t('educatorFeed.pageTitle')} sheets={TEACHER_PAGE} />;
}
