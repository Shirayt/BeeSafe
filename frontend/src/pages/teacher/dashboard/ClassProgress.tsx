import { STAGE_COUNT, type TeacherClassView } from '@beesafe/shared';
import { useQuery } from '@tanstack/react-query';
import { useId } from 'react';
import { useTranslation } from 'react-i18next';
import { classProgressQuery } from '../../../api/class-assignments.ts';

/** Completion for the real class, with each student's name and saved stages per assigned unit. */
export function ClassProgress({ classroom }: { classroom: TeacherClassView }) {
  const { t } = useTranslation();
  const headingId = useId();
  const result = useQuery(classProgressQuery(classroom.id));
  return (
    <section className="class-progress" aria-labelledby={headingId}>
      <h4 id={headingId}>{t('classProgress.title')}</h4>
      {result.isPending ? (
        <p role="status">{t('classProgress.loading')}</p>
      ) : result.isError ? (
        <div>
          <p role="alert">{t('classProgress.error')}</p>
          <button
            className="btn alt"
            type="button"
            disabled={result.isFetching}
            onClick={() => void result.refetch()}
          >
            {t('classAssignments.retry')}
          </button>
        </div>
      ) : result.data.units.length === 0 ? (
        <p>{t('classProgress.noAssignments')}</p>
      ) : result.data.units.every((unit) => unit.students.length === 0) ? (
        <p>{t('classProgress.noStudents')}</p>
      ) : (
        result.data.units.map((unit) => {
          const title = classroom.assignments.find((a) => a.unit.id === unit.unitId)?.unit.title;
          if (!title) return null;
          const occurrences = new Map<string, number>();
          return (
            <section className="class-progress-unit" key={unit.unitId} aria-label={title}>
              <h5>{title}</h5>
              {unit.students.map(({ name, stagesCompleted, done }) => {
                const occurrence = (occurrences.get(name) ?? 0) + 1;
                occurrences.set(name, occurrence);
                return (
                  <div className="class-progress-entry" key={JSON.stringify([name, occurrence])}>
                    <bdi>{name}</bdi>
                    <div className="class-progress-count">
                      <progress aria-hidden="true" max={STAGE_COUNT} value={stagesCompleted} />
                      <span>{t('classProgress.stages', { done: stagesCompleted, total: STAGE_COUNT })}</span>
                    </div>
                    <strong className={done ? 'class-progress-done' : undefined}>
                      {t(done ? 'classProgress.done' : 'classProgress.incomplete')}
                    </strong>
                  </div>
                );
              })}
            </section>
          );
        })
      )}
    </section>
  );
}
