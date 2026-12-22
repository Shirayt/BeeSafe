import { STAGE_COUNT, type TeacherClassView } from '@beesafe/shared';
import { useQuery } from '@tanstack/react-query';
import { useId } from 'react';
import { useTranslation } from 'react-i18next';
import { classProgressQuery } from '../../../api/class-assignments.ts';
import { Button } from '../../../components/Button.tsx';
import { Card } from '../../../components/Card.tsx';
import { SectionTitle } from '../../../components/Heading.tsx';
import { ProgressHexagon } from '../../../components/ProgressHexagon.tsx';
import { isMissingClass } from '../classes/class-errors.ts';
import { ClassNotFound, Loading } from '../classes/states.tsx';

/** Completion for the real class, with each student's name and saved stages per assigned unit. */
export function ClassProgress({ classroom }: { classroom: TeacherClassView }) {
  const { t } = useTranslation();
  const headingId = useId();
  const result = useQuery(classProgressQuery(classroom.id));
  return (
    <Card as="section" aria-labelledby={headingId}>
      <SectionTitle as="h3" id={headingId}>
        {t('classProgress.title')}
      </SectionTitle>
      {result.isPending ? (
        <Loading message={t('classProgress.loading')} />
      ) : isMissingClass(result.error) ? (
        <ClassNotFound />
      ) : result.isError ? (
        <div className="tw:flex tw:flex-col tw:items-start tw:gap-2">
          <p role="alert">{t('classProgress.error')}</p>
          <Button variant="secondary" disabled={result.isFetching} onClick={() => void result.refetch()}>
            {t('classAssignments.retry')}
          </Button>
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
            <section className="tw:mt-3" key={unit.unitId} aria-label={title}>
              <h4 className="tw:m-0 tw:mb-1">
                <bdi>{title}</bdi>
              </h4>
              {unit.students.map(({ name, stagesCompleted, done }) => {
                const occurrence = (occurrences.get(name) ?? 0) + 1;
                occurrences.set(name, occurrence);
                return (
                  <div
                    className="tw:flex tw:flex-wrap tw:items-center tw:justify-between tw:gap-x-4 tw:gap-y-1 tw:py-2"
                    key={JSON.stringify([name, occurrence])}
                  >
                    <bdi>{name}</bdi>
                    <div className="tw:flex tw:items-center tw:gap-2">
                      <progress
                        aria-hidden="true"
                        className="tw:sr-only"
                        max={STAGE_COUNT}
                        value={stagesCompleted}
                      />
                      <ProgressHexagon
                        value={stagesCompleted}
                        total={STAGE_COUNT}
                        className="tw:h-16 tw:w-[58px] tw:flex-none"
                      />
                      <span>{t('classProgress.stages', { done: stagesCompleted, total: STAGE_COUNT })}</span>
                    </div>
                    <strong className={done ? 'tw:text-ok-ink' : 'tw:font-medium tw:text-soft'}>
                      {t(done ? 'classProgress.done' : 'classProgress.incomplete')}
                    </strong>
                  </div>
                );
              })}
            </section>
          );
        })
      )}
    </Card>
  );
}
