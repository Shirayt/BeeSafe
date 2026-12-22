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

const LINK =
  'tw:inline-flex tw:min-h-11 tw:items-center tw:rounded-[12px] tw:px-4 tw:font-medium tw:text-ink tw:no-underline tw:aria-[current=page]:bg-deep tw:aria-[current=page]:text-white';
const SELECT = 'tw:min-h-11 tw:rounded-[12px] tw:border-[1.5px] tw:border-line tw:bg-card tw:px-3';

/**
 * The top row of the teacher pages: the logo, the pages there are, the choice of class (on a class page, when she has
 * more than one) and of language, and who is signed in
 */
export function TeacherHeader() {
  const { t } = useTranslation();
  const lang = useContentLang();
  const session = useQuery(sessionQuery()).data;
  const classes = useQuery({ ...teacherClassesQuery(lang), placeholderData: keepPreviousData }).data?.classes;

  const homeMatch = useMatch('/teacher/classes/:classId');
  const studentsMatch = useMatch('/teacher/classes/:classId/students');
  const unitsMatch = useMatch('/teacher/classes/:classId/units');
  const dashboardMatch = useMatch('/teacher/dashboard');
  const shownId = (homeMatch ?? studentsMatch ?? unitsMatch)?.params.classId;
  /* The part of the address after the class, so a change of class stays on the same kind of page */
  const page = studentsMatch ? '/students' : unitsMatch ? '/units' : '';
  const shown = classes?.find(({ id }) => id === shownId);
  /* Where the class links lead: the class shown, else the one she opened last */
  const target = shown ?? (classes && pickClass(classes, readLastClass(session?.playerId ?? '')));
  const current = (on: unknown) => (on ? ({ 'aria-current': 'page' } as const) : {});

  return (
    <header className="tw:mx-auto tw:flex tw:w-full tw:max-w-[1280px] tw:flex-wrap tw:items-center tw:gap-x-7 tw:gap-y-3 tw:px-[clamp(16px,3vw,40px)] tw:py-3.5">
      <div className="tw:flex tw:items-center tw:gap-2 tw:font-heading tw:text-[24px] tw:font-semibold">
        <HexMark />
        <bdi>BeeSafe</bdi>
      </div>
      <nav className="tw:flex tw:flex-wrap tw:gap-1" aria-label={t('teacher.nav.label')}>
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
        <Link className="tw:inline-flex tw:min-h-11 tw:items-center tw:text-[15px]" to="/">
          {t('teacher.studentView')}
        </Link>
        {session && <bdi className="tw:font-semibold">{session.displayName}</bdi>}
        <HeaderAccountLink />
      </div>
    </header>
  );
}

/** The honey cell with a bee's stripes */
function HexMark() {
  const clipId = useId();
  const hexagon = 'M18 2 34 11v18L18 38 2 29V11z';
  return (
    <svg width="34" height="38" viewBox="0 0 36 40" aria-hidden="true">
      <clipPath id={clipId}>
        <path d={hexagon} />
      </clipPath>
      <path d={hexagon} className="tw:fill-yel" />
      <g clipPath={`url(#${clipId})`} className="tw:fill-deep">
        <rect x="0" y="14" width="36" height="4" />
        <rect x="0" y="23" width="36" height="4" />
      </g>
    </svg>
  );
}

function Field({ label, id, children }: { label: string; id: string; children: ReactNode }) {
  return (
    <div className="tw:flex tw:items-center tw:gap-2">
      <label htmlFor={id} className="tw:text-[15px] tw:text-soft">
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
        className={`${SELECT} tw:font-semibold`}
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
        className={`${SELECT} tw:font-medium`}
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
