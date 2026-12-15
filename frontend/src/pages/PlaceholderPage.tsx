import { useTranslation } from 'react-i18next';
import { usePageStyles } from '../hooks/use-page-styles.ts';

export interface PlaceholderPageProps {
  /** The page's <title>, already translated */
  title: string;
  sheets: readonly string[];
}

/** What a route shows until its page is ported (phase 7) */
export function PlaceholderPage({ title, sheets }: PlaceholderPageProps) {
  const { t } = useTranslation();
  usePageStyles(sheets);
  return (
    <main className="box">
      <title>{title}</title>
      <h1>{title}</h1>
      <p>{t('app.notPortedYet')}</p>
    </main>
  );
}
