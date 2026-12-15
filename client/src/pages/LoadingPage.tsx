import { useTranslation } from 'react-i18next';

/** While the first page loads its code or its data */
export function LoadingPage() {
  const { t } = useTranslation();
  return (
    <p role="status" aria-live="polite">
      {t('app.loading')}
    </p>
  );
}
