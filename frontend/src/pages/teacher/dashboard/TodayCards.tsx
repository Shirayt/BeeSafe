import { Trans, useTranslation } from 'react-i18next';
import type { DashboardSign } from '../../../content/types.ts';
import { useFormat } from '../../../i18n/format.ts';
import { cheersOf, type DashboardState } from './dashboard-state.ts';
import { needPush, shownSigns, type DemoStudent } from './demo-class.ts';

/** The most names the "who needs a push" card writes out, and the most faces it draws */
const NAMES_SHOWN = 4;
const FACES_SHOWN = 6;

export interface TodayCardsProps {
  students: readonly DemoStudent[];
  signs: readonly DashboardSign[];
  state: DashboardState;
  onCheerAll: (ids: number[]) => void;
  /** Shows the table with the stuck students */
  onShowStuck: () => void;
  onShowSigns: () => void;
  /** The lesson for these signs, by name */
  onLesson: (names: string[]) => void;
}

/** "What needs you today": who to push, the weakest sign, and a lesson ready for tomorrow */
export function TodayCards({
  students,
  signs,
  state,
  onCheerAll,
  onShowStuck,
  onShowSigns,
  onLesson,
}: TodayCardsProps) {
  const { t } = useTranslation();
  const format = useFormat();
  const need = needPush(students);
  const fresh = need.filter((student) => cheersOf(state, student.id).length === 0);
  const names = need
    .slice(0, NAMES_SHOWN)
    .map((student) => student.name)
    .join(', ');
  const [weakest, second] = shownSigns(signs);
  const weakestPercent = weakest?.correctPercent ?? null;
  const percent = (value: number) => format.number(value / 100, { style: 'percent' });
  return (
    <section className="today" id="today" aria-label={t('dashboard.today.title')}>
      <article className="card tc t1">
        <span className="tag">{t('dashboard.today.pushTag')}</span>
        <h3>{t('dashboard.today.pushTitle', { count: need.length })}</h3>
        <div className="avs">
          {need.slice(0, FACES_SHOWN).map((student) => (
            <i key={student.id} style={{ background: student.color }} title={student.name}>
              {student.name.charAt(0)}
            </i>
          ))}
        </div>
        <p>
          {t(need.length > NAMES_SHOWN ? 'dashboard.today.pushNamesMore' : 'dashboard.today.pushNames', {
            names,
          })}
        </p>
        {fresh.length > 0 ? (
          <button
            type="button"
            className="btn"
            onClick={() => {
              onCheerAll(need.map((student) => student.id));
            }}
          >
            {t('dashboard.today.cheerAll')}
          </button>
        ) : (
          <button type="button" className="btn alt" onClick={onShowStuck}>
            {t('dashboard.today.allCheered')}
          </button>
        )}
      </article>
      {weakest && weakestPercent !== null && (
        <article className="card tc t2">
          <span className="tag">{t('dashboard.today.weakestTag')}</span>
          <h3>{weakest.name}</h3>
          <span className="big" dir="ltr">
            {percent(weakestPercent)}
          </span>
          <p>{t('dashboard.today.weakestText')}</p>
          <div className="ex">
            <small>{weakest.from}</small>&quot;{weakest.example}&quot;
          </div>
          <button type="button" className="btn alt" onClick={onShowSigns}>
            {t('dashboard.today.allSigns')}
          </button>
        </article>
      )}
      {weakest && second && (
        <article className="card tc t3">
          <span className="tag">{t('dashboard.today.lessonTag')}</span>
          <h3>{t('dashboard.lesson.title')}</h3>
          <p>
            <Trans
              i18nKey="dashboard.today.lessonTextHtml"
              values={{ first: weakest.name, second: second.name }}
              components={{ b: <b /> }}
            />
          </p>
          <p className="today-note">{t('dashboard.today.lessonNote')}</p>
          <button
            type="button"
            className="btn"
            onClick={() => {
              onLesson([weakest.name, second.name]);
            }}
          >
            {t('dashboard.today.lessonButton')}
          </button>
        </article>
      )}
    </section>
  );
}
