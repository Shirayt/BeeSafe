import { useQuery } from '@tanstack/react-query';
import { useLayoutEffect, useRef } from 'react';
import { Navigate, useLocation } from 'react-router';
import { useTranslation } from 'react-i18next';
import { homeFor } from '../../app/session-routes.ts';
import { sessionQuery } from '../../api/session.ts';
import { BeeSafeLogo } from '../../components/BeeSafeLogo.tsx';
import { LanguageTool, ThemeTool } from '../../components/HeaderTools.tsx';
import { QueenSays } from '../../components/QueenSays.tsx';
import { usePageStyles } from '../../hooks/use-page-styles.ts';
import { Sky } from '../../components/SkyDecor.tsx';
import entry from '../../styles/entry.css?inline';
import { SKY_PAGE, sheets } from '../../styles/sheets.ts';
import { LoginForm } from './LoginForm.tsx';
import login from './login.css?inline';

const SHEETS = [...SKY_PAGE, sheets.says, entry, login];

/**
 * /login: one card in the middle of the sky, the same on every screen. The logo, QueenB welcoming from her bubble,
 * then the form. A student signed in goes on: to QueenB's welcome while it is not done, else home
 */
export function LoginPage() {
  usePageStyles(SHEETS);
  const { t } = useTranslation();
  const session = useQuery(sessionQuery());
  const location = useLocation();
  const expiry = new URLSearchParams(location.search).get('expired');
  /* Sent here by the end of a session, or by signing out: the focus starts at the welcome, so a screen reader says
     where it is (and, after a session that ended, the note under it) */
  const arrived = expiry !== null || (location.state as { signedOut?: boolean } | null)?.signedOut === true;
  const cardRef = useRef<HTMLElement>(null);
  const formShown = session.data === null;
  useLayoutEffect(() => {
    if (arrived && formShown) cardRef.current?.querySelector('h1')?.focus();
  }, [arrived, formShown]);
  if (session.data) {
    return <Navigate to={session.data.addressForm === null ? '/welcome' : homeFor(session.data)} replace />;
  }
  return (
    <div className="entry login">
      <title>{t('login.title')}</title>
      <Sky />
      <div className="entry-top">
        <LanguageTool />
        <ThemeTool />
      </div>
      <main className="entry-main">
        <section ref={cardRef} className="entry-card login-card">
          <div className="entry-logo" aria-hidden="true">
            <BeeSafeLogo />
            {t('login.brand')}
          </div>
          <QueenSays look={{}} expression="joy">
            <h1 tabIndex={-1}>{t('login.welcome')}</h1>
            <p>{t('login.queen')}</p>
          </QueenSays>
          {session.isPending ? (
            <p role="status">{t('login.loading')}</p>
          ) : session.data === undefined ? (
            <>
              <p role="alert">{t('login.unavailable')}</p>
              <button className="btn wide" type="button" onClick={() => void session.refetch()}>
                {t('login.retry')}
              </button>
            </>
          ) : (
            <LoginForm expired={expiry !== null} duringGame={expiry === 'game'} />
          )}
        </section>
      </main>
    </div>
  );
}
