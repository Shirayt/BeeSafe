import type { TeacherClassView } from '@beesafe/shared';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Navigate } from 'react-router';
import { classProgressQuery } from '../../../api/class-assignments.ts';
import { sessionQuery } from '../../../api/session.ts';
import { Button } from '../../../components/Button.tsx';
import { pickClass, readLastClass } from '../../../lib/teacher-preferences.ts';
import { ClassPage } from '../classes/ClassPage.tsx';
import { isMissingClass } from '../classes/class-errors.ts';
import { ClassNotFound, LoadError, Loading, NoClasses } from '../classes/states.tsx';
import { TeacherPage } from '../classes/TeacherPage.tsx';
import { useTeacherClasses } from '../classes/use-teacher-classes.ts';
import { summarize, todayInJerusalem } from './class-summary.ts';
import { ClassTopicsPanel } from './ClassTopicsPanel.tsx';
import { GameCompletion } from './GameCompletion.tsx';
import { RecentVisits } from './RecentVisits.tsx';
import { SummaryPanel } from './SummaryPanel.tsx';
import { UnitPicker } from './UnitPicker.tsx';

/** /teacher/classes/:classId: the teacher's home, about one class */
export function TeacherHomePage() {
  const { t } = useTranslation();
  return (
    <ClassPage title={t('dashboard.pageTitle')}>
      {(classroom) => <ClassDashboard classroom={classroom} />}
    </ClassPage>
  );
}

/** The class, and the numbers of one of its assigned units: the latest one, or the one she picked */
function ClassDashboard({ classroom }: { classroom: TeacherClassView }) {
  const { t } = useTranslation();
  const [today] = useState(() => todayInJerusalem(new Date()));
  const [pickedUnit, setPickedUnit] = useState<string | null>(null);
  const { assignments } = classroom;
  const progress = useQuery({ ...classProgressQuery(classroom.id), enabled: assignments.length > 0 });

  const latest = assignments.reduce<(typeof assignments)[number] | undefined>(
    (best, each) => (!best || Date.parse(each.assignedAt) > Date.parse(best.assignedAt) ? each : best),
    undefined,
  );
  const selected = assignments.find(({ unit }) => unit.id === pickedUnit) ?? latest;
  /* What the class talks about with QueenB: under the class's numbers, whatever else the page shows */
  const topics = <ClassTopicsPanel classroom={classroom} />;

  if (!selected)
    return (
      <>
        <h1 className="tw:text-[44px]">
          <bdi>{classroom.name}</bdi>
        </h1>
        <div className="tw:flex tw:flex-col tw:items-start tw:gap-3">
          <p>{t('classAssignments.empty')}</p>
          <Button to={`/teacher/classes/${encodeURIComponent(classroom.id)}/units`}>
            {t('teacherHome.assign')}
          </Button>
        </div>
        {topics}
      </>
    );

  const picker = assignments.length > 1 && (
    <UnitPicker assignments={assignments} value={selected.unit.id} onChange={setPickedUnit} />
  );
  const heading = (
    <h1 className="tw:text-[44px]">
      <bdi>{classroom.name}</bdi>
    </h1>
  );

  if (progress.data) {
    const students = progress.data.units.find(({ unitId }) => unitId === selected.unit.id)?.students ?? [];
    const summary = students.length > 0 ? summarize(students, today) : null;
    return (
      <>
        {picker}
        <SummaryPanel
          className={classroom.name}
          unitTitle={selected.unit.title}
          assignedAt={selected.assignedAt}
          dueAt={selected.dueAt}
          summary={summary}
        />
        {topics}
        {summary && (
          <div className="tw:mt-11 tw:flex tw:flex-wrap tw:gap-x-14 tw:gap-y-10">
            <div className="tw:flex-[1_1_360px]">
              <GameCompletion summary={summary} />
            </div>
            <div className="tw:flex-[1_1_360px]">
              <RecentVisits summary={summary} />
            </div>
          </div>
        )}
      </>
    );
  }

  if (isMissingClass(progress.error)) return <ClassNotFound />;
  return (
    <>
      {picker}
      {heading}
      {progress.isError ? (
        <LoadError
          message={t('classProgress.error')}
          retrying={progress.isFetching}
          onRetry={() => void progress.refetch()}
        />
      ) : (
        <p role="status" className="tw:mt-6 tw:text-soft">
          {t('classProgress.loading')}
        </p>
      )}
      {topics}
    </>
  );
}

/**
 * /teacher/dashboard, when its loader did not send her to a class: she has none, or her classes could not be loaded
 */
export function TeacherEntryPage() {
  const { t } = useTranslation();
  const classes = useTeacherClasses();
  const playerId = useQuery(sessionQuery()).data?.playerId ?? '';
  const target = classes.data && pickClass(classes.data.classes, readLastClass(playerId));
  if (target) return <Navigate replace to={`/teacher/classes/${encodeURIComponent(target.id)}`} />;
  return (
    <TeacherPage title={t('dashboard.pageTitle')}>
      {classes.data ? (
        <NoClasses />
      ) : classes.isError ? (
        <LoadError
          message={t('classAssignments.loadFailed')}
          retrying={classes.isFetching}
          onRetry={() => void classes.refetch()}
        />
      ) : (
        <Loading />
      )}
    </TeacherPage>
  );
}
