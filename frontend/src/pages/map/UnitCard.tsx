import { isRichUnit, STAGE_COUNT, type UnitView } from '@beesafe/shared';
import { useTranslation } from 'react-i18next';
import { useFormat } from '../../i18n/format.ts';
import { useUnitContent } from '../../content/unit-content.ts';
import { useLangAttributes } from '../../i18n/lang-attributes.ts';
import { CalendarIcon } from './map-icons.tsx';
import { isDemo, tintClass } from './units-on-map.ts';

/** The due date of the sample assignment */
const DEMO_DUE = new Date(2026, 11, 20);

export interface UnitCardProps {
  view: UnitView;
  /** Its place on the map, from 0 */
  index: number;
  /** How many of its stages are done */
  doneCount: number;
}

/** The current unit: its number, kind, title and summary, the assignment, and how far the player got */
export function UnitCard({ view, index, doneCount }: UnitCardProps) {
  const unit = useUnitContent(view);
  const { mine, assignment } = view;
  const { t } = useTranslation();
  const format = useFormat();
  const unitLang = useLangAttributes(unit.lang);
  const rich = isRichUnit(unit);
  const kind = assignment
    ? t('map.unit.assignedKind')
    : mine
      ? t('map.unit.byTeacher')
      : isDemo(unit)
        ? t('map.unit.sample')
        : t('map.unit.topic');
  return (
    <section className={rich ? 'unit box' : `unit box ${tintClass(index)}`} id="ucard">
      <span className="big" aria-hidden="true" id="ubig">
        {index + 1}
      </span>
      <div className="k" id="uk">
        {t('map.unit.label', { n: index + 1, kind })}
      </div>
      <h1 id="ut" {...unitLang}>
        {unit.title}
      </h1>
      <p id="us" {...unitLang}>
        {unit.summary}
      </p>
      <span id="uas">
        {assignment ? (
          <span className="assign">
            <CalendarIcon />
            {assignment.dueAt
              ? t('map.unit.classDue', {
                  className: assignment.className,
                  due: format.date(new Date(assignment.dueAt), { day: 'numeric', month: 'numeric' }),
                })
              : t('map.unit.classAssigned', { className: assignment.className })}
          </span>
        ) : rich || mine ? (
          <>
            <span className="assign">
              <CalendarIcon />
              {t('map.unit.assigned', { due: format.date(DEMO_DUE, { day: 'numeric', month: 'numeric' }) })}
            </span>{' '}
            <span className="demo">{t('common.demo')}</span>
          </>
        ) : (
          <span className="demo">{t('map.unit.sample')}</span>
        )}
      </span>
      <div
        className="ubar"
        id="ubar"
        role="progressbar"
        aria-label={t('map.progressLabel')}
        aria-valuemin={0}
        aria-valuemax={STAGE_COUNT}
        aria-valuenow={doneCount}
        aria-valuetext={t('map.progress', { done: doneCount, total: STAGE_COUNT })}
      >
        <i style={{ width: `${String((doneCount / STAGE_COUNT) * 100)}%` }} />
      </div>
    </section>
  );
}
