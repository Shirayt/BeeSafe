import { STAGE_COUNT } from '@beesafe/shared';
import { useSuspenseQuery } from '@tanstack/react-query';
import { useCallback, useMemo, useReducer, useRef, useState } from 'react';
import { Trans, useTranslation } from 'react-i18next';
import { unitQuery } from '../../api/units.ts';
import { TeacherHeader } from '../../components/TeacherHeader.tsx';
import { useToast } from '../../components/toast-context.ts';
import { useContent } from '../../content/content.ts';
import { useUnitContent } from '../../content/unit-content.ts';
import { usePageStyles } from '../../hooks/use-page-styles.ts';
import { useFormat } from '../../i18n/format.ts';
import { DEFAULT_LANG } from '../../i18n/languages.ts';
import { TEACHER_PAGE } from '../../styles/sheets.ts';
import { prefersReducedMotion } from '../stage/kit/reduced-motion.ts';
import { CheerDialog } from './dashboard/CheerDialog.tsx';
import { ClassAssignments } from './dashboard/ClassAssignments.tsx';
import dashboardExtraCss from './dashboard/dashboard-extra.css?inline';
import dashboardCss from './dashboard/dashboard.css?inline';
import {
  cheersOf,
  dashboardReducer,
  fillCheer,
  initialState,
  visibleStudents,
} from './dashboard/dashboard-state.ts';
import {
  activeCount,
  ASSIGNED,
  averageProgress,
  daysBetween,
  demoClass,
  DUE,
  finishedCount,
  TODAY,
} from './dashboard/demo-class.ts';
import { LessonDialog } from './dashboard/LessonDialog.tsx';
import { Plane } from './dashboard/Plane.tsx';
import { SideCards } from './dashboard/SideCards.tsx';
import { SignsMap } from './dashboard/SignsMap.tsx';
import { StudentDrawer } from './dashboard/StudentDrawer.tsx';
import { StudentTable } from './dashboard/StudentTable.tsx';
import { TodayCards } from './dashboard/TodayCards.tsx';
import { DEMO_CLASSES } from './demo-classes.ts';

/* In the order their rules count on: the shared sheets, then the page's own, which may change the shared look */
const SHEETS = [...TEACHER_PAGE, dashboardCss, dashboardExtraCss];

/** The unit and the class the dashboard shows. It is a sample, until there is login (docs/architecture.md) */
const DEMO_UNIT_ID = 'stranger';
const [DEMO_CLASS, NEXT_CLASS] = DEMO_CLASSES;
const TOAST_MS = 2800;

interface FlyingPlane {
  id: number;
  left: number;
  top: number;
}

/** /teacher/dashboard: how the teacher's class is doing in the unit she assigned: who needs a push, which signs the class misses, and a lesson for tomorrow */
export function DashboardPage() {
  const { t } = useTranslation();
  usePageStyles(SHEETS);
  return (
    <>
      <title>{t('dashboard.pageTitle')}</title>
      <TeacherHeader school />
      <Dashboard />
    </>
  );
}

function Dashboard() {
  const { t, i18n } = useTranslation();
  const lang = i18n.resolvedLanguage ?? DEFAULT_LANG;
  const format = useFormat();
  const toast = useToast();
  const { data: content } = useContent('dashboard');
  const { data: stages } = useContent('stages');
  const { data: unitView } = useSuspenseQuery(unitQuery(DEMO_UNIT_ID, lang));
  const unit = useUnitContent(unitView);

  const students = useMemo(() => demoClass(content.students), [content.students]);
  const stageNames = useMemo(() => stages.map((stage) => stage.name), [stages]);
  const collator = useMemo(() => new Intl.Collator(lang, { numeric: true }), [lang]);
  const [state, dispatch] = useReducer(dashboardReducer, initialState);

  const [drawerId, setDrawerId] = useState<number | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  /* Who the cheer dialog is for; each opening is a new object, so its fields start again */
  const [cheerTo, setCheerTo] = useState<{ ids: number[] } | null>(null);
  const [lessonFor, setLessonFor] = useState<{ names: string[] } | null>(null);
  const [planes, setPlanes] = useState<FlyingPlane[]>([]);
  const drawerOpenerRef = useRef<HTMLElement | null>(null);
  const nextPlaneRef = useRef(0);

  const tokens = { name: t('dashboard.cheer.nameToken'), stage: t('dashboard.cheer.stageToken') };
  const visible = visibleStudents(students, state, collator.compare, lang);
  const fmt = (date: Date) => format.date(date, { day: 'numeric', month: 'numeric' });
  const percent = (value: number) => format.number(value / 100, { style: 'percent' });
  const daysAgo = (days: number | null): string =>
    days === null
      ? t('dashboard.lastSeen.never')
      : days === 0
        ? t('dashboard.lastSeen.today')
        : days === 1
          ? t('dashboard.lastSeen.yesterday')
          : t('dashboard.lastSeen.daysAgo', { count: days });

  const scrollTo = (element: Element | null, block: ScrollLogicalPosition = 'start') => {
    element?.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block });
  };

  const openDrawer = (id: number) => {
    drawerOpenerRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    setDrawerId(id);
    setDrawerOpen(true);
  };
  const closeDrawer = useCallback(() => {
    setDrawerOpen(false);
    /* The focus goes back to the student's name it came from, if it is still there */
    drawerOpenerRef.current?.focus({ preventScroll: true });
  }, []);

  const send = (text: string) => {
    if (!cheerTo) return;
    const { ids } = cheerTo;
    const texts = Object.fromEntries(
      ids.flatMap((id) => {
        const student = students[id];
        return student ? [[id, fillCheer(text, student, tokens, stageNames)]] : [];
      }),
    );
    const [firstId] = ids;
    /* The plane starts from the button the cheer was sent from, if it is on the page */
    const from = document.querySelector(`#rows [data-cheer="${String(firstId)}"]`);
    if (from) {
      const { left, top } = from.getBoundingClientRect();
      nextPlaneRef.current += 1;
      const id = nextPlaneRef.current;
      setPlanes((before) => [...before, { id, left, top }]);
    }
    const first = firstId === undefined ? undefined : students[firstId];
    toast.show(
      ids.length === 1 && first
        ? t('dashboard.cheer.sentOne', { name: first.name })
        : t('dashboard.cheer.sentMany', { count: ids.length }),
      { duration: TOAST_MS },
    );
    dispatch({ type: 'cheered', texts });
    setCheerTo(null);
    if (drawerOpen) closeDrawer();
  };

  const landed = useCallback((id: number) => {
    setPlanes((before) => before.filter((plane) => plane.id !== id));
  }, []);

  const drawerStudent = drawerId === null ? null : (students[drawerId] ?? null);
  const dueIn = daysBetween(TODAY, DUE);

  return (
    <>
      <main className="wrap">
        <ClassAssignments />
        <p className="class-assignment-sample">{t('classAssignments.sample')}</p>
        <div className="head">
          <div>
            <div className="meta">
              <span id="assigned">{t('dashboard.assigned', { date: fmt(ASSIGNED) })}</span>
              <span className="demo">{t('teacher.demoData')}</span>
            </div>
            <h1 id="heading">
              {t('dashboard.heading', { unit: unit.title, className: t(DEMO_CLASS.nameKey) })}
            </h1>
          </div>
          <select id="classPick" aria-label={t('dashboard.classPick')}>
            <option>
              {t('teacher.classOption', {
                className: t(DEMO_CLASS.nameKey),
                students: t('teacher.students', { count: students.length }),
              })}
            </option>
            <option disabled>{t('teacher.classSoon', { className: t(NEXT_CLASS.nameKey) })}</option>
          </select>
          <div className="due" id="due">
            <Trans
              i18nKey="dashboard.dueHtml"
              count={dueIn}
              values={{ date: fmt(DUE) }}
              components={{ b: <b /> }}
            />
          </div>
        </div>
        <div className="strip" id="strip" role="group" aria-label={t('dashboard.strip.label')}>
          <span>
            <b dir="ltr">{percent(averageProgress(students))}</b> {t('dashboard.strip.average')}
          </span>
          <span>
            <b dir="ltr">
              {finishedCount(students)}/{students.length}
            </b>{' '}
            {t('dashboard.strip.finished')}
          </span>
          <span>
            <b>{activeCount(students)}</b> {t('dashboard.strip.active')}
          </span>
          <span>
            <b>{students.reduce((sum, student) => sum + cheersOf(state, student.id).length, 0)}</b>{' '}
            {t('dashboard.strip.cheers')}
          </span>
        </div>
        <h2 className="sec">{t('dashboard.today.title')}</h2>
        <TodayCards
          students={students}
          signs={content.signs}
          state={state}
          onCheerAll={(ids) => {
            setCheerTo({ ids });
          }}
          onShowStuck={() => {
            dispatch({ type: 'filter', filter: 'stuck' });
            scrollTo(document.querySelector('.tbl'));
          }}
          onShowSigns={() => {
            scrollTo(document.getElementById('umap'));
          }}
          onLesson={(names) => {
            setLessonFor({ names });
          }}
        />
        <SignsMap
          signs={content.signs}
          onLesson={(names) => {
            setLessonFor({ names });
          }}
        />
        <div className="grid">
          <StudentTable
            students={students}
            visible={visible}
            state={state}
            dispatch={dispatch}
            stageNames={stageNames}
            daysAgo={daysAgo}
            onOpen={openDrawer}
            onCheer={(ids) => {
              setCheerTo({ ids });
            }}
          />
          <SideCards students={students} stageNames={stageNames.slice(0, STAGE_COUNT)} daysAgo={daysAgo} />
        </div>
      </main>
      <StudentDrawer
        student={drawerStudent}
        open={drawerOpen}
        cheers={drawerStudent ? cheersOf(state, drawerStudent.id) : []}
        stageNames={stageNames}
        daysAgo={daysAgo}
        onClose={closeDrawer}
        onCheer={(id) => {
          setCheerTo({ ids: [id] });
        }}
      />
      {cheerTo && (
        <CheerDialog
          targets={cheerTo.ids.flatMap((id) => students[id] ?? [])}
          cheers={content.cheers}
          tokens={tokens}
          onSend={send}
          onClose={() => {
            setCheerTo(null);
          }}
        />
      )}
      {lessonFor && (
        <LessonDialog
          content={content}
          names={lessonFor.names}
          onClose={() => {
            setLessonFor(null);
          }}
        />
      )}
      {planes.map((plane) => (
        <Plane key={plane.id} id={plane.id} left={plane.left} top={plane.top} onLanded={landed} />
      ))}
    </>
  );
}
