import { useTranslation } from 'react-i18next';
import { activityByDay, funnel, type DemoStudent } from './demo-class.ts';
import { ShieldCheckIcon } from './icons.tsx';
import { useDrawn } from './use-drawn.ts';

export interface SideCardsProps {
  students: readonly DemoStudent[];
  stageNames: readonly string[];
  /** "Today", "yesterday", "3 days ago" for a number of days ago */
  daysAgo: (days: number | null) => string;
}

/** The side of the page: where the students are on the path, the last two weeks' activity, and what the teacher sees and does not */
export function SideCards({ students, stageNames, daysAgo }: SideCardsProps) {
  const { t } = useTranslation();
  const drawn = useDrawn();
  const { counts, weakest } = funnel(students);
  const days = activityByDay(students);
  const most = Math.max(...days);
  return (
    <aside className="side" aria-label={t('dashboard.side.label')}>
      <div className="card">
        <h3>{t('dashboard.side.funnel')}</h3>
        <div className="funnel" id="funnel">
          {stageNames.map((name, stage) => {
            const count = counts[stage] ?? 0;
            const share = (count / students.length) * 100;
            return (
              <div className={stage === weakest ? 'frow low' : 'frow'} key={name}>
                <b title={name}>
                  {stage + 1}. {name}
                </b>
                <div className="bar">
                  <i style={{ width: drawn ? `${String(share)}%` : 0 }} data-w={share} />
                </div>
                <span dir="ltr">
                  {count}/{students.length}
                </span>
              </div>
            );
          })}
        </div>
      </div>
      <div className="card">
        <h3>{t('dashboard.activity.title', { count: days.length })}</h3>
        <div
          className="act"
          id="act"
          role="img"
          aria-label={t('dashboard.activity.label', {
            days: days.map((value, day) => `${daysAgo(day)}: ${String(value)}`).join(', '),
          })}
        >
          {days.map((value, day) => {
            const height = (value / most) * 100;
            return (
              <i
                key={daysAgo(day)}
                className={day === 0 ? 't' : undefined}
                style={{ height: drawn ? `${String(height)}%` : 0 }}
                data-h={height}
                data-v={t('dashboard.activity.day', { count: value, day: daysAgo(day) })}
              />
            );
          })}
        </div>
        <div className="axis">
          <span>{t('dashboard.lastSeen.today')}</span>
          <span>{t('dashboard.activity.weekAgo')}</span>
          <span>{t('dashboard.activity.twoWeeksAgo')}</span>
        </div>
      </div>
      <div className="card priv">
        <h3>
          <ShieldCheckIcon />
          <span>{t('dashboard.privacy.title')}</span>
        </h3>
        <ul>
          <li>{t('dashboard.privacy.stages')}</li>
          <li>{t('dashboard.privacy.activity')}</li>
          <li>{t('dashboard.privacy.signs')}</li>
          <li className="no">{t('dashboard.privacy.answers')}</li>
          <li className="no">{t('dashboard.privacy.choices')}</li>
        </ul>
      </div>
    </aside>
  );
}
