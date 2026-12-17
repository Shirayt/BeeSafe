import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { usePageStyles } from '../hooks/use-page-styles.ts';
import { STUDENT_PAGE } from '../styles/sheets.ts';

/** An address with no page, a stage that does not exist, or a unit that does not */
export function NotFoundPage() {
  const { t } = useTranslation();
  usePageStyles(STUDENT_PAGE);
  return (
    <main className="box status-page">
      <title>{t('app.notFound.pageTitle')}</title>
      <h1>{t('app.notFound.title')}</h1>
      <p>{t('app.notFound.text')}</p>
      <Link className="btn" to="/">
        {t('common.backToMap')}
      </Link>
    </main>
  );
}
