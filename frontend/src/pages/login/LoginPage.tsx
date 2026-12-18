import { useQuery } from '@tanstack/react-query';
import { useLayoutEffect, useRef, useState } from 'react';
import { Navigate, useLocation } from 'react-router';
import { I18nextProvider, useTranslation } from 'react-i18next';
import { homeFor } from '../../app/session-routes.ts';
import { sessionQuery } from '../../api/session.ts';
import { BeeSafeLogo } from '../../components/BeeSafeLogo.tsx';
import { usePageStyles } from '../../hooks/use-page-styles.ts';
import { keepLang, matchLang } from '../../i18n/choose-lang.ts';
import { createLoginI18n } from '../../i18n/i18n.ts';
import { LOGIN_LANGS } from '../../i18n/languages.ts';
import { STUDENT_PAGE } from '../../styles/sheets.ts';
import { Account } from './Account.tsx';
import { LoginForm } from './LoginForm.tsx';
import login from './login.css?inline';

const SHEETS = [...STUDENT_PAGE, login];

function LoginScreen({ onLanguage }: { onLanguage: (lang: string) => void }) {
  const { t, i18n } = useTranslation();
  const session = useQuery(sessionQuery());
  const location = useLocation();
  const accountPage = location.pathname === '/account';
  const expiry = new URLSearchParams(location.search).get('expired');
  const panelRef = useRef<HTMLElement>(null);
  const signedIn = session.data === undefined ? undefined : session.data !== null;
  const previousRef = useRef(signedIn);
  // A 401 after a known session means expiry. Only intentional logout clears this history.
  const [hadSession, setHadSession] = useState(false);
  if (signedIn && !hadSession) setHadSession(true);
  useLayoutEffect(() => {
    if (previousRef.current !== undefined && signedIn !== undefined && previousRef.current !== signedIn) {
      panelRef.current?.querySelector('h1')?.focus();
    }
    previousRef.current = signedIn;
  }, [signedIn]);
  if (accountPage && session.data === null) return <Navigate to="/login" replace />;
  if (!accountPage && session.data && session.data.addressForm !== null)
    return <Navigate to={homeFor(session.data)} replace />;
  return (
    <main className="login" lang={i18n.language} dir={i18n.dir()}>
      <title>{t('login.title')}</title>
      <select
        aria-label={t('login.language')}
        value={i18n.language}
        onChange={(event) => {
          onLanguage(event.target.value);
        }}
      >
        {LOGIN_LANGS.map((lang) => (
          <option key={lang} lang={lang} value={lang}>
            {t(`login.${lang}`)}
          </option>
        ))}
      </select>
      <div className="login-panel tw:shadow-lift">
        <div aria-hidden="true" className="login-brand tw:font-heading tw:font-bold">
          <BeeSafeLogo />
          {t('login.brand')}
        </div>
        <section ref={panelRef} className="tw:self-center tw:p-6 tw:md:p-12">
          {session.isPending ? (
            <p role="status">{t('login.loading')}</p>
          ) : session.data === undefined ? (
            <>
              <p role="alert">{t('login.unavailable')}</p>
              <button className="btn tw:w-full" type="button" onClick={() => void session.refetch()}>
                {t('login.retry')}
              </button>
            </>
          ) : session.data ? (
            <Account
              key={session.data.playerId}
              user={session.data}
              onLogout={() => {
                setHadSession(false);
              }}
            />
          ) : (
            <LoginForm expired={hadSession || expiry !== null} duringGame={expiry === 'game'} />
          )}
        </section>
      </div>
    </main>
  );
}

export function LoginPage() {
  usePageStyles(SHEETS);
  const { i18n: site } = useTranslation();
  const [language] = useState(() => createLoginI18n(site.language));
  /* A language the whole site has (Hebrew, Arabic) changes the site too, and is kept for the next visits, so the
     choice stays after logging in. English has only the login texts, so it changes only this page, as before */
  const choose = (lang: string) => {
    void language.changeLanguage(lang);
    if (matchLang(lang) !== lang) return;
    keepLang(lang);
    void site.changeLanguage(lang);
  };
  return (
    <I18nextProvider i18n={language}>
      <LoginScreen onLanguage={choose} />
    </I18nextProvider>
  );
}
