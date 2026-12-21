import { STAGE_COUNT, STAGES, type ScoreView, type UnitViewV5 } from '@beesafe/shared';
import { m } from 'motion/react';
import { useTranslation } from 'react-i18next';
import { useFormat } from '../../i18n/format.ts';
import { useUnitContent } from '../../content/unit-content.ts';
import { useLangAttributes } from '../../i18n/lang-attributes.ts';
import { HexShape } from './HexShape.tsx';
import { CalendarIcon } from './map-icons.tsx';
import { Cloud, HoneyDrip } from './SkyDecor.tsx';
import { UnitPicker } from './UnitPicker.tsx';
import { isDemo, stageScores } from './units-on-map.ts';

/* The bar grows as the stage just finished fills with honey (StageCell) */
const GROW = { duration: 0.9, delay: 0.35, ease: [0.3, 0.7, 0.2, 1] } as const;

const share = (count: number) => `${String((count / STAGE_COUNT) * 100)}%`;

/** The class it was assigned to, or where it is from when it was not assigned */
function UnitNote({ view: { unit, mine, assignment } }: { view: UnitViewV5 }) {
  const { t } = useTranslation();
  const format = useFormat();
  if (!assignment)
    return (
      <span className="assign">
        {mine ? t('map.unit.byTeacher') : isDemo(unit) ? t('map.unit.sample') : t('map.unit.topic')}
      </span>
    );
  return (
    <span className="assign">
      <CalendarIcon />
      {assignment.dueAt
        ? t('map.unit.classDue', {
            className: assignment.className,
            due: format.date(new Date(assignment.dueAt), { day: 'numeric', month: 'numeric' }),
          })
        : t('map.unit.classAssigned', { className: assignment.className })}
    </span>
  );
}

/** The unit on the map: its title and summary, how far the player got in it, and its class */
function UnitInfo({ view, done, doneBefore }: { view: UnitViewV5; done: number; doneBefore: number | null }) {
  const { t } = useTranslation();
  const unit = useUnitContent(view);
  const unitLang = useLangAttributes(unit.lang);
  return (
    <div className="unit-now">
      <h1 id="ut" {...unitLang}>
        {unit.title}
      </h1>
      <p id="us" title={unit.summary} {...unitLang}>
        {unit.summary}
      </p>
      <div className="uprog">
        <span className="unit-cells" aria-hidden="true">
          {STAGES.map(({ n }) => (
            <HexShape key={n} className={n <= done ? 'cell is-full' : 'cell'} />
          ))}
        </span>
        <div
          className="ubar"
          id="ubar"
          role="progressbar"
          aria-label={t('map.progressLabel')}
          aria-valuemin={0}
          aria-valuemax={STAGE_COUNT}
          aria-valuenow={done}
          aria-valuetext={t('map.progress', { done, total: STAGE_COUNT })}
        >
          <m.i
            initial={doneBefore === null ? false : { width: share(doneBefore) }}
            animate={{ width: share(done) }}
            transition={GROW}
          />
        </div>
        <span className="unit-count" dir="ltr" aria-hidden="true">
          {done}/{STAGE_COUNT}
        </span>
      </div>
      <UnitNote view={view} />
    </div>
  );
}

export interface UnitCardProps {
  units: readonly UnitViewV5[];
  /** The unit on the map */
  current: UnitViewV5;
  scores: readonly ScoreView[];
  /** Whether another unit can be chosen here */
  canSwitch: boolean;
  /** How many stages of the current unit were done when it was last seen: the bar grows from there. Null when it was
      not seen yet */
  doneBefore: number | null;
}

/** The top of the page, which stays while the map under it scrolls: the units to choose from, and the chosen one */
export function UnitCard({ units, current, scores, canSwitch, doneBefore }: UnitCardProps) {
  const { id } = current.unit;
  return (
    <section className="unit" id="ucard">
      <Cloud className="u1" />
      <Cloud className="u2" />
      <HoneyDrip />
      {canSwitch && <UnitPicker units={units} currentId={id} scores={scores} />}
      {/* Keyed, so another unit's bar does not grow as if its progress was just made */}
      <UnitInfo key={id} view={current} done={stageScores(scores, id).size} doneBefore={doneBefore} />
    </section>
  );
}
