import { useState, type SubmitEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { DEMO_CLASSES } from '../demo-classes.ts';

/** What the teacher chose on the assign step */
export interface Assignment {
  /** The chosen classes, by their `id` in DEMO_CLASSES */
  classIds: readonly string[];
  /** The due date field's value (YYYY-MM-DD); empty when she cleared it */
  due: string;
}

export interface AssignStepProps {
  /** The due date the field starts with */
  defaultDue: string;
  /** Saving the unit; the button waits for it */
  busy: boolean;
  onBack: () => void;
  onAssign: (assignment: Assignment) => void;
}

/** Step 3: which classes, and by when */
export function AssignStep({ defaultDue, busy, onBack, onAssign }: AssignStepProps) {
  const { t } = useTranslation();
  const [classIds, setClassIds] = useState<readonly string[]>([DEMO_CLASSES[0].id]);
  const [due, setDue] = useState(defaultDue);
  const [error, setError] = useState('');

  const toggleClass = (id: string, on: boolean) => {
    setClassIds((previous) => (on ? [...previous, id] : previous.filter((other) => other !== id)));
    setError('');
  };
  const submit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (classIds.length === 0) {
      setError(t('createUnit.assign.classNeeded'));
      return;
    }
    onAssign({ classIds, due });
  };

  return (
    <form className="card assign" noValidate onSubmit={submit}>
      <h1>{t('createUnit.assign.title')}</h1>
      <div className="fld">
        <div className="fld-title" id="classes-title">
          {t('createUnit.assign.classes')}
        </div>
        <div className="cls" role="group" aria-labelledby="classes-title">
          {DEMO_CLASSES.map((demoClass) => (
            <label key={demoClass.id}>
              <input
                type="checkbox"
                checked={classIds.includes(demoClass.id)}
                onChange={(event) => {
                  toggleClass(demoClass.id, event.target.checked);
                }}
              />
              <span>{t(demoClass.nameKey)}</span>
              <small>{t('teacher.students', { count: demoClass.students })}</small>
            </label>
          ))}
        </div>
        <div className="err" aria-live="polite">
          {error}
        </div>
      </div>
      <div className="fld">
        <label htmlFor="due">{t('createUnit.assign.due')}</label>
        <input
          type="date"
          id="due"
          value={due}
          onChange={(event) => {
            setDue(event.target.value);
          }}
        />
      </div>
      <div className="row">
        <button className="btn alt" type="button" onClick={onBack}>
          {t('createUnit.assign.back')}
        </button>
        <button className="btn" type="submit" disabled={busy}>
          {t('createUnit.assign.submit')}
        </button>
      </div>
    </form>
  );
}
