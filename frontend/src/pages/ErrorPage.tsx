import { useTranslation } from 'react-i18next';
import { isRouteErrorResponse, useRouteError } from 'react-router';
import { isApiError } from '../api/http.ts';
import { usePageStyles } from '../hooks/use-page-styles.ts';
import { STUDENT_PAGE } from '../styles/sheets.ts';
import { NotFoundPage } from './NotFoundPage.tsx';

/** A 404 from the router or the API is the not-found page; anything else a page threw is this */
export function RouteErrorPage() {
  const error = useRouteError();
  if ((isRouteErrorResponse(error) && error.status === 404) || isApiError(error, 404))
    return <NotFoundPage />;
  return <ErrorPage />;
}

export function ErrorPage() {
  const { t } = useTranslation();
  usePageStyles(STUDENT_PAGE);
  return (
    <main className="box status-page" role="alert">
      <title>{t('app.error.pageTitle')}</title>
      <h1>{t('app.error.title')}</h1>
      <p>{t('app.error.text')}</p>
      <button
        type="button"
        className="btn"
        onClick={() => {
          window.location.reload();
        }}
      >
        {t('app.error.reload')}
      </button>
    </main>
  );
}
