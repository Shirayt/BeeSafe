import type { TeacherClassView } from '@beesafe/shared';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useId, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, NavLink, useMatch, useNavigate } from 'react-router';
import { teacherClassesQuery } from '../api/class-assignments.ts';
import { sessionQuery } from '../api/session.ts';
import { useContentLang } from '../i18n/content-lang.ts';
import { DEFAULT_LANG, PSEUDO_LANG, TEACHER_LANGS } from '../i18n/languages.ts';
import { keepTeacherLang, pickClass, readLastClass } from '../lib/teacher-preferences.ts';
import { HeaderAccountLink } from './HeaderAccountLink.tsx';
import { HeaderLogo } from './HeaderLogo.tsx';
import { ThemeTool } from './HeaderTools.tsx';

/* The pages: the header's tools (theme.css, .header-tool) without their frame, the page shown in honey */
const LINK = 'header-tool tw:text-base! tw:aria-[current=page]:[--tool-pop:var(--honey-deep)]';

/**
 * The top row of the teacher pages, in the student pages' header (theme.css, .site-header) and the sky's colours
 * (styles/sky-scope.css): the logo, the pages there are, the choice of class (on a class page, when she has more than
 * one) and of language, the look, and who is signed in
 */
export function TeacherHeader() {
  const { t } = useTranslation();
  const lang = useContentLang();
  const session = useQuery(sessionQuery()).data;
  const classes = useQuery({ ...teacherClassesQuery(lang), placeholderData: keepPreviousData }).data?.classes;

  const homeMatch = useMatch('/teacher/classes/:classId');
  const studentsMatch = useMatch('/teacher/classes/:classId/students');
  const unitsMatch = useMatch('/teacher/classes/:classId/units');
  /* A lesson's pages, the new one too */
  const lessonMatch = useMatch('/teacher/classes/:classId/lessons/:lessonId');
  const dashboardMatch = useMatch('/teacher/dashboard');
  const shownId = (homeMatch ?? studentsMatch ?? unitsMatch ?? lessonMatch)?.params.classId;
  /* The part of the address after the class, so a change of class stays on the same kind of page */
  /* A lesson belongs to its class, so from one the other class's units are shown */
  const page = studentsMatch ? '/students' : unitsMatch || lessonMatch ? '/units' : '';
  const shown = classes?.find(({ id }) => id === shownId);
  /* Where the class links lead: the class shown, else the one she opened last */
  const target = shown ?? (classes && pickClass(classes, readLastClass(session?.playerId ?? '')));
  const current = (on: unknown) => (on ? ({ 'aria-current': 'page' } as const) : {});

  return (
    <header className="site-header">
      <HeaderLogo />
      <nav
        className="tw:flex tw:flex-wrap tw:gap-1 tw:[--tool-bg:transparent] tw:[--tool-line:transparent] tw:[--tool-pop:transparent]"
        aria-label={t('teacher.nav.label')}
      >
        <Link
          className={LINK}
          to={target ? `/teacher/classes/${encodeURIComponent(target.id)}` : '/teacher/dashboard'}
          {...current(homeMatch ?? dashboardMatch)}
        >
          {t('teacherShell.nav.home')}
        </Link>
        {target && (
          <Link
            className={LINK}
            to={`/teacher/classes/${encodeURIComponent(target.id)}/students`}
            {...current(studentsMatch)}
          >
            {t('teacherStudents.nav')}
          </Link>
        )}
        {target && (
          <Link
            className={LINK}
            to={`/teacher/classes/${encodeURIComponent(target.id)}/units`}
            {...current(unitsMatch)}
          >
            {t('teacherShell.nav.units')}
          </Link>
        )}
        {/* NavLink sets aria-current="page" on the link of the page shown */}
        <NavLink className={LINK} to="/teacher/create-unit">
          {t('teacher.nav.createUnit')}
        </NavLink>
      </nav>
      <div className="tw:ms-auto tw:flex tw:flex-wrap tw:items-center tw:gap-x-4 tw:gap-y-2">
        {shown && classes && classes.length > 1 && (
          <ClassSwitcher classes={classes} shownId={shown.id} page={page} />
        )}
        <LanguageSelect playerId={session?.playerId ?? ''} />
        <ThemeTool />
        <Link className="header-tool" to="/">
          {t('teacher.studentView')}
        </Link>
        {session && <bdi className="tw:font-semibold">{session.displayName}</bdi>}
        <HeaderAccountLink tool />
      </div>
    </header>
  );
}

function Field({ label, id, children }: { label: string; id: string; children: ReactNode }) {
  return (
    <div className="tw:flex tw:items-center tw:gap-2">
      <label htmlFor={id} className="tw:sr-only">
        {label}
      </label>
      {children}
    </div>
  );
}

function ClassSwitcher({
  classes,
  shownId,
  page,
}: {
  classes: readonly TeacherClassView[];
  shownId: string;
  /** What follows the class in the address: nothing, '/units' or '/students' */
  page: string;
}) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const id = useId();
  /* The year only tells apart two classes of the same name */
  const label = ({ name, academicYear }: TeacherClassView) =>
    academicYear && classes.filter((other) => other.name === name).length > 1
      ? `${name} · ${academicYear}`
      : name;
  return (
    <Field label={t('teacherShell.classLabel')} id={id}>
      <select
        id={id}
        className="header-tool"
        value={shownId}
        onChange={(event) => {
          const next = encodeURIComponent(event.target.value);
          void navigate(`/teacher/classes/${next}${page}`);
        }}
      >
        {classes.map((classroom) => (
          <option key={classroom.id} value={classroom.id}>
            {label(classroom)}
          </option>
        ))}
      </select>
    </Field>
  );
}

/** Changes the teacher pages only, and is kept for this teacher */
function LanguageSelect({ playerId }: { playerId: string }) {
  const { t, i18n } = useTranslation();
  const id = useId();
  const lang = i18n.resolvedLanguage ?? DEFAULT_LANG;
  return (
    <Field label={t('teacherShell.language')} id={id}>
      <select
        id={id}
        className="header-tool"
        value={lang}
        onChange={(event) => {
          const next = event.target.value;
          keepTeacherLang(playerId, next);
          void i18n.changeLanguage(next);
        }}
      >
        {TEACHER_LANGS.map((option) => (
          <option key={option} value={option} lang={option}>
            {t(`teacherShell.lang.${option}`)}
          </option>
        ))}
        {/* The test language is chosen only by ?lang=, and shows here so the box says what is shown */}
        {lang === PSEUDO_LANG && <option value={PSEUDO_LANG}>{PSEUDO_LANG}</option>}
      </select>
    </Field>
  );
}
