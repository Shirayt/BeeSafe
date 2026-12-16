import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { useFormat } from '../../../i18n/format.ts';
import { parseDueDate } from './create-unit.ts';

/** What was done, for the last screen */
export interface Assigned {
  title: string;
  /** How many students the chosen classes have */
  students: number;
  classes: number;
  /** The due date field's value, as it was chosen */
  due: string;
  shared: boolean;
}

export interface DoneStepProps {
  assigned: Assigned;
  /** The teacher wants to play the unit herself, as a student */
  playing: boolean;
  onPlay: () => void;
  /** Starts again from the first step */
  onNew: () => void;
}

/** The last screen: the unit is assigned. Her next move: the dashboard, playing it, or a new unit */
export function DoneStep({ assigned, playing, onPlay, onNew }: DoneStepProps) {
  const { t } = useTranslation();
  const format = useFormat();
  const due = parseDueDate(assigned.due);
  const details = [
    t('createUnit.done.classes', { count: assigned.classes }),
    due &&
      t('createUnit.done.due', {
        date: format.date(due, { day: 'numeric', month: 'numeric', timeZone: 'UTC' }),
      }),
    assigned.shared && t('createUnit.done.shared'),
  ]
    .filter(Boolean)
    .join(' · ');
  return (
    <div className="card done">
      <div className="big">
        <svg
          viewBox="0 0 24 24"
          width="52"
          height="52"
          fill="none"
          stroke="#2D2545"
          strokeWidth="3.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M4 12l5 5L20 6" />
        </svg>
      </div>
      <h1>{t('createUnit.done.title', { title: assigned.title, count: assigned.students })}</h1>
      <p>{details}</p>
      <div className="row">
        <Link className="btn" to="/teacher/dashboard">
          {t('createUnit.done.dashboard')}
        </Link>
        <button type="button" className="btn alt" disabled={playing} onClick={onPlay}>
          {t('createUnit.done.play')}
        </button>
        <button type="button" className="btn alt" onClick={onNew}>
          {t('createUnit.done.newUnit')}
        </button>
      </div>
    </div>
  );
}
