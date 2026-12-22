import type { TeacherClassView } from '@beesafe/shared';
import { useQuery } from '@tanstack/react-query';
import { useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { classProgressQuery } from '../../../api/class-assignments.ts';
import { Button } from '../../../components/Button.tsx';
import { FIELD } from '../../../components/field.ts';
import { PageTitle } from '../../../components/Heading.tsx';
import { intlLocale } from '../../../i18n/format.ts';
import { ClassPage } from '../classes/ClassPage.tsx';
import { isMissingClass } from '../classes/class-errors.ts';
import { ClassNotFound, LoadError, Loading } from '../classes/states.tsx';
import { todayInJerusalem } from '../home/class-summary.ts';
import { UnitPicker } from '../home/UnitPicker.tsx';
import { StatusFilter } from './StatusFilter.tsx';
import { StudentsTable } from './StudentsTable.tsx';
import { countByStatus, visibleRows, type StatusChoice } from './students-table.ts';

/** /teacher/classes/:classId/students: each student of the class in one unit, with their games, status and last visit */
export function StudentsPage() {
  const { t } = useTranslation();
  return (
    <ClassPage title={t('teacherStudents.pageTitle')}>
      {/* Keyed by the class, so the choice of unit, the filter and the search are not carried to another class */}
      {(classroom) => <ClassStudents key={classroom.id} classroom={classroom} />}
    </ClassPage>
  );
}

function ClassStudents({ classroom }: { classroom: TeacherClassView }) {
  const { t, i18n } = useTranslation();
  const headingId = useId();
  const searchId = useId();
  const [today] = useState(() => todayInJerusalem(new Date()));
  const [pickedUnit, setPickedUnit] = useState<string | null>(null);
  const [status, setStatus] = useState<StatusChoice>('all');
  const [query, setQuery] = useState('');
  const { assignments } = classroom;
  const progress = useQuery({ ...classProgressQuery(classroom.id), enabled: assignments.length > 0 });

  /* The unit is chosen as on the dashboard: the only one, else the latest assigned, else the one she picked */
  const latest = assignments.reduce<(typeof assignments)[number] | undefined>(
    (best, each) => (!best || Date.parse(each.assignedAt) > Date.parse(best.assignedAt) ? each : best),
    undefined,
  );
  const selected = assignments.find(({ unit }) => unit.id === pickedUnit) ?? latest;

  const title = (
    <PageTitle id={headingId} className="tw:[overflow-wrap:anywhere]">
      {t('teacherStudents.title', { name: classroom.name })}
    </PageTitle>
  );

  if (!selected)
    return (
      <>
        {title}
        <div className="tw:flex tw:flex-col tw:items-start tw:gap-3">
          <p>{t('classAssignments.empty')}</p>
          <Button to={`/teacher/classes/${encodeURIComponent(classroom.id)}/units`}>
            {t('teacherHome.assign')}
          </Button>
        </div>
      </>
    );

  const picker = assignments.length > 1 && (
    <UnitPicker assignments={assignments} value={selected.unit.id} onChange={setPickedUnit} />
  );
  const heading = (
    <>
      {picker}
      {title}
      <p className="tw:m-0 tw:mt-2 tw:text-[18px] tw:text-soft">
        {t('teacherStudents.subtitle', { unit: selected.unit.title })}
      </p>
    </>
  );

  if (!progress.data) {
    if (isMissingClass(progress.error)) return <ClassNotFound />;
    return (
      <>
        {heading}
        {progress.isError ? (
          <LoadError
            message={t('classProgress.error')}
            retrying={progress.isFetching}
            onRetry={() => void progress.refetch()}
          />
        ) : (
          <Loading message={t('classProgress.loading')} />
        )}
      </>
    );
  }

  const students = progress.data.units.find(({ unitId }) => unitId === selected.unit.id)?.students ?? [];
  if (students.length === 0)
    return (
      <>
        {heading}
        <p className="tw:mt-6">{t('classProgress.noStudents')}</p>
      </>
    );

  const rows = visibleRows(students, { status, query }, intlLocale(i18n.resolvedLanguage ?? i18n.language));
  return (
    <>
      {heading}
      <div className="tw:my-6 tw:flex tw:flex-wrap tw:items-center tw:justify-between tw:gap-x-6 tw:gap-y-3">
        <StatusFilter value={status} counts={countByStatus(students)} onChange={setStatus} />
        <label htmlFor={searchId} className="tw:flex tw:items-center tw:gap-2 tw:font-medium">
          {t('teacherStudents.search.label')}
          <input
            id={searchId}
            type="search"
            className={FIELD}
            placeholder={t('teacherStudents.search.placeholder')}
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
            }}
          />
        </label>
      </div>
      {rows.length > 0 ? (
        <StudentsTable rows={rows} today={today} labelledBy={headingId} />
      ) : (
        <div className="tw:flex tw:flex-col tw:items-start tw:gap-3">
          <p className="tw:m-0">{t('teacherStudents.noMatch')}</p>
          <Button
            variant="secondary"
            onClick={() => {
              setStatus('all');
              setQuery('');
            }}
          >
            {t('teacherStudents.clear')}
          </Button>
        </div>
      )}
    </>
  );
}
