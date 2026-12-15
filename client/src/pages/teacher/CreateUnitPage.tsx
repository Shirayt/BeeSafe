import { useTranslation } from 'react-i18next';
import { TEACHER_PAGE } from '../../styles/sheets.ts';
import { PlaceholderPage } from '../PlaceholderPage.tsx';

/** /teacher/create-unit: making a unit. Ported in phase 7 */
export function CreateUnitPage() {
  const { t } = useTranslation();
  return <PlaceholderPage title={t('createUnit.pageTitle')} sheets={TEACHER_PAGE} />;
}
