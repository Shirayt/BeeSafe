import type { ClassUnit, TeacherClassView } from '@beesafe/shared';
import { useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { useAssignClassUnit } from '../../../api/class-assignments.ts';
import { Button } from '../../../components/Button.tsx';
import { Card } from '../../../components/Card.tsx';
import { FIELD } from '../../../components/field.ts';
import { SectionTitle } from '../../../components/Heading.tsx';
import { useNewLessonLink } from '../lessons/use-lesson-availability.ts';

/** Assigning a ready-made unit to one class, and what it was assigned. Its students' progress is beside it
    (ClassProgress, in TeacherUnitsPage) */
export function AssignUnitCard({ classroom, units }: { classroom: TeacherClassView; units: ClassUnit[] }) {
  const { t } = useTranslation();
  const pickerId = useId();
  const [unitId, setUnitId] = useState('');
  const assign = useAssignClassUnit(classroom.id);
  const newLessonLink = useNewLessonLink(classroom.id);
  const selected = units.some((unit) => unit.id === unitId) ? unitId : '';
  const assignedTitle = units.find((unit) => unit.id === assign.variables?.unitId)?.title;
  const confirmation = assign.data?.outcome;
  return (
    <Card as="section" aria-labelledby={pickerId + '-class'}>
      <SectionTitle id={pickerId + '-class'}>
        <bdi>{classroom.name}</bdi>
      </SectionTitle>
      <form
        className="tw:mt-4 tw:flex tw:flex-wrap tw:items-end tw:gap-3"
        onSubmit={(event) => {
          event.preventDefault();
          if (selected && !assign.isPending) assign.mutate({ unitId: selected });
        }}
      >
        <div className="tw:flex tw:flex-[1_1_240px] tw:flex-col tw:gap-1">
          <label htmlFor={pickerId} className="tw:text-[15px] tw:font-semibold">
            {t('classAssignments.pick')}
          </label>
          <select
            id={pickerId}
            className={FIELD}
            value={selected}
            disabled={assign.isPending || units.length === 0}
            onChange={(event) => {
              setUnitId(event.target.value);
              assign.reset();
            }}
          >
            <option value="">
              {t(units.length === 0 ? 'classAssignments.noUnits' : 'classAssignments.choose')}
            </option>
            {units.map((unit) => (
              <option key={unit.id} value={unit.id}>
                {unit.title}
              </option>
            ))}
          </select>
        </div>
        <Button type="submit" disabled={!selected || assign.isPending}>
          {t(assign.isPending ? 'classAssignments.assigning' : 'classAssignments.assign')}
        </Button>
      </form>
      {/* Always there, so a screen reader hears the confirmation; framed in green only when it says something */}
      <div
        role="status"
        className={
          confirmation
            ? 'tw:mt-3 tw:rounded-[14px] tw:border-[1.5px] tw:border-ok-line tw:bg-ok tw:px-3.5 tw:py-2.5 tw:text-ok-ink'
            : 'tw:mt-3'
        }
      >
        {confirmation === 'assigned' && t('classAssignments.assigned', { unit: assignedTitle })}
        {confirmation === 'already_assigned' &&
          t('classAssignments.alreadyAssigned', { unit: assignedTitle })}
      </div>
      {assign.isError && (
        <div className="tw:flex tw:flex-col tw:items-start tw:gap-2">
          <p role="alert" className="tw:m-0">
            {t('classAssignments.assignFailed')}
          </p>
          <Button
            variant="secondary"
            onClick={() => {
              assign.mutate(assign.variables);
            }}
          >
            {t('classAssignments.retry')}
          </Button>
        </div>
      )}
      <div className="tw:mt-4 tw:border-0 tw:border-t tw:border-rule tw:pt-4">
        <h3 className="tw:text-[18px]">{t('classAssignments.assignedUnits')}</h3>
        {classroom.assignments.length === 0 ? (
          <p>{t('classAssignments.empty')}</p>
        ) : (
          <ul>
            {classroom.assignments.map((item) => {
              const lesson = newLessonLink(item.unit.id);
              return (
                <li key={item.id}>
                  <bdi>{item.unit.title}</bdi>
                  {lesson && (
                    <Link className="tw:ms-3 tw:font-semibold" to={lesson}>
                      {t('classLessons.new.title')}
                    </Link>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </Card>
  );
}
