import type { ClassUnit, TeacherClassView } from '@beesafe/shared';
import { useQuery } from '@tanstack/react-query';
import { useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { teacherClassesQuery, useAssignClassUnit } from '../../../api/class-assignments.ts';
import { useContentLang } from '../../../i18n/content-lang.ts';
import { ClassProgress } from './ClassProgress.tsx';

/** The teacher's real classes and ready-made unit assignments on the dashboard. */
export function ClassAssignments() {
  const { t } = useTranslation();
  const lang = useContentLang();
  const classes = useQuery(teacherClassesQuery(lang));
  return (
    <section className="class-assignments" aria-labelledby="class-assignments-title">
      <h2 id="class-assignments-title">{t('classAssignments.title')}</h2>
      {classes.isPending && <p role="status">{t('classAssignments.loading')}</p>}
      {classes.isError && (
        <div role="alert">
          <p>{t('classAssignments.loadFailed')}</p>
          <button
            className="btn alt"
            type="button"
            disabled={classes.isFetching}
            onClick={() => void classes.refetch()}
          >
            {t('classAssignments.retry')}
          </button>
        </div>
      )}
      {classes.data?.classes.length === 0 && <p>{t('classAssignments.noClass')}</p>}
      {classes.data?.classes.map((classroom) => (
        <ClassCard key={classroom.id} classroom={classroom} units={classes.data.readyUnits} />
      ))}
    </section>
  );
}

function ClassCard({ classroom, units }: { classroom: TeacherClassView; units: ClassUnit[] }) {
  const { t } = useTranslation();
  const pickerId = useId();
  const [unitId, setUnitId] = useState('');
  const assign = useAssignClassUnit(classroom.id);
  const selected = units.some((unit) => unit.id === unitId) ? unitId : '';
  const assignedTitle = units.find((unit) => unit.id === assign.variables?.unitId)?.title;
  const confirmation = assign.data?.outcome;
  return (
    <section className="card class-assignment-card" aria-labelledby={pickerId + '-class'}>
      <h3 id={pickerId + '-class'}>{classroom.name}</h3>
      <form
        className="class-assignment-form"
        onSubmit={(event) => {
          event.preventDefault();
          if (selected && !assign.isPending) assign.mutate({ unitId: selected });
        }}
      >
        <div>
          <label htmlFor={pickerId}>{t('classAssignments.pick')}</label>
          <select
            id={pickerId}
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
        <button className="btn" type="submit" disabled={!selected || assign.isPending}>
          {t(assign.isPending ? 'classAssignments.assigning' : 'classAssignments.assign')}
        </button>
      </form>
      <div role="status" className="class-assignment-confirmation">
        {confirmation === 'assigned' && t('classAssignments.assigned', { unit: assignedTitle })}
        {confirmation === 'already_assigned' &&
          t('classAssignments.alreadyAssigned', { unit: assignedTitle })}
      </div>
      {assign.isError && (
        <div className="class-assignment-error">
          <p role="alert">{t('classAssignments.assignFailed')}</p>
          <button
            className="btn alt"
            type="button"
            onClick={() => {
              assign.mutate(assign.variables);
            }}
          >
            {t('classAssignments.retry')}
          </button>
        </div>
      )}
      <div className="class-assignment-list">
        <h4>{t('classAssignments.assignedUnits')}</h4>
        {classroom.assignments.length === 0 ? (
          <p>{t('classAssignments.empty')}</p>
        ) : (
          <ul>
            {classroom.assignments.map((item) => (
              <li key={item.id}>{item.unit.title}</li>
            ))}
          </ul>
        )}
      </div>
      {classroom.assignments.length > 0 && <ClassProgress classroom={classroom} />}
    </section>
  );
}
