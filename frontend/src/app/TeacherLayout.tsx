import { useQuery } from '@tanstack/react-query';
import { Suspense, useLayoutEffect, useState } from 'react';
import { I18nextProvider, useTranslation } from 'react-i18next';
import { Outlet } from 'react-router';
import { sessionQuery } from '../api/session.ts';
import { contentLangOf } from '../i18n/content-lang.ts';
import { createTeacherI18n } from '../i18n/i18n.ts';
import { DEFAULT_LANG } from '../i18n/languages.ts';
import { teacherLangFor } from '../i18n/teacher-lang.ts';
import { LoadingPage } from '../pages/LoadingPage.tsx';

/**
 * Around every teacher page: the texts in the language the teacher chose, and the page in its direction. <html>
 * follows while these pages are shown, for what sits outside them (the toast), and gets the site's language back
 * when they go
 */
export function TeacherLayout() {
  const { i18n: site } = useTranslation();
  /* RootLayout shows the page only when someone is signed in */
  const { data: session } = useQuery(sessionQuery());
  const [i18n] = useState(() =>
    createTeacherI18n(teacherLangFor(session?.playerId ?? '', contentLangOf(site))),
  );
  return (
    <I18nextProvider i18n={i18n}>
      <TeacherDocument />
    </I18nextProvider>
  );
}

function TeacherDocument() {
  const { i18n } = useTranslation();
  const lang = i18n.resolvedLanguage ?? DEFAULT_LANG;
  const dir = i18n.dir(lang);
  useLayoutEffect(() => {
    const root = document.documentElement;
    const before = { lang: root.lang, dir: root.dir };
    root.lang = lang;
    root.dir = dir;
    return () => {
      root.lang = before.lang;
      root.dir = before.dir;
    };
  }, [lang, dir]);
  /* teacher-app: the sky's colours and the honey buttons on every teacher page (styles/sky-scope.css) */
  return (
    <div className="teacher-app" lang={lang} dir={dir}>
      {/* A change of language loads content again: the wait shows here, inside the teacher pages */}
      <Suspense fallback={<LoadingPage />}>
        <Outlet />
      </Suspense>
    </div>
  );
}
