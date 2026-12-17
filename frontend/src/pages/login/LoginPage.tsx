import { useQuery } from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';
import { I18nextProvider, useTranslation } from 'react-i18next';
import { sessionQuery } from '../../api/session.ts';
import { BeeSafeLogo } from '../../components/BeeSafeLogo.tsx';
import { usePageStyles } from '../../hooks/use-page-styles.ts';
import { loginI18n, loginLanguages } from '../../i18n/login/languages.ts';
import { STUDENT_PAGE } from '../../styles/sheets.ts';
import { Account } from './Account.tsx';
import { LoginForm } from './LoginForm.tsx';
import login from './login.css?inline';

const SHEETS = [...STUDENT_PAGE, login];

function LoginScreen() {
  const { t, i18n } = useTranslation();
  const session = useQuery(sessionQuery());
  const panelRef = useRef<HTMLElement>(null);
  const signedIn = session.data === undefined ? undefined : session.data !== null;
  const previousRef = useRef(signedIn);
  // A 401 after a known session means expiry. Only intentional logout clears this history.
  const [hadSession, setHadSession] = useState(false);
  if (signedIn && !hadSession) setHadSession(true);
  useEffect(() => {
    if (previousRef.current !== undefined && signedIn !== undefined && previousRef.current !== signedIn) {
      panelRef.current?.querySelector('h1')?.focus();
    }
    previousRef.current = signedIn;
  }, [signedIn]);
  return (
    <main className="login" lang={i18n.language} dir={i18n.dir()}>
      <title>{t('login.title')}</title>
      <select
        aria-label={t('login.language')}
        value={i18n.language}
        onChange={(event) => void i18n.changeLanguage(event.target.value)}
      >
        {loginLanguages.map((lang) => (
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
              user={session.data}
              onLogout={() => {
                setHadSession(false);
              }}
            />
          ) : (
            <LoginForm expired={hadSession} />
          )}
        </section>
      </div>
    </main>
  );
}

export function LoginPage() {
  usePageStyles(SHEETS);
  const { i18n } = useTranslation();
  const [language] = useState(() => loginI18n(i18n.language));
  return (
    <I18nextProvider i18n={language}>
      <LoginScreen />
    </I18nextProvider>
  );
}
