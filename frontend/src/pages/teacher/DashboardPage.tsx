import { useTranslation } from 'react-i18next';
import { TEACHER_PAGE } from '../../styles/sheets.ts';
import { PlaceholderPage } from '../PlaceholderPage.tsx';

/** /teacher/dashboard: the teacher's lesson. Ported in phase 7 */
export function DashboardPage() {
  const { t } = useTranslation();
  return <PlaceholderPage title={t('dashboard.pageTitle')} sheets={TEACHER_PAGE} />;
}
