import { STAGE_COUNT, STAGES, type ScoreView, type UnitViewV5 } from '@beesafe/shared';
import { useTranslation } from 'react-i18next';
import { useFormat } from '../../i18n/format.ts';
import { useUnitContent } from '../../content/unit-content.ts';
import { useLangAttributes } from '../../i18n/lang-attributes.ts';
import { HexShape } from './HexShape.tsx';
import { CalendarIcon } from './map-icons.tsx';
import { Cloud, HoneyDrip } from '../../components/SkyDecor.tsx';
import { UnitPicker } from './UnitPicker.tsx';
import { isDemo, stageScores } from './units-on-map.ts';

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

/** The unit on the map: its title and its class, its summary, and how far the player got in it (a cell for each stage) */
function UnitInfo({ view, done }: { view: UnitViewV5; done: number }) {
  const { t } = useTranslation();
  const unit = useUnitContent(view);
  const unitLang = useLangAttributes(unit.lang);
  return (
    <div className="unit-now">
      {/* The class it was assigned to, beside its title when there is room for both, and under it when not */}
      <div className="unit-title">
        <h1 id="ut" {...unitLang}>
          {unit.title}
        </h1>
        <UnitNote view={view} />
      </div>
      <p id="us" title={unit.summary} {...unitLang}>
        {unit.summary}
      </p>
      <div
        className="uprog"
        id="ubar"
        role="progressbar"
        aria-label={t('map.progressLabel')}
        aria-valuemin={0}
        aria-valuemax={STAGE_COUNT}
        aria-valuenow={done}
        aria-valuetext={t('map.progress', { done, total: STAGE_COUNT })}
      >
        <span className="unit-cells" aria-hidden="true">
          {STAGES.map(({ n }) => (
            <HexShape key={n} className={n <= done ? 'cell is-full' : 'cell'} />
          ))}
        </span>
        <span className="unit-count" dir="ltr" aria-hidden="true">
          {done}/{STAGE_COUNT}
        </span>
      </div>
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
  /** How many stages of the current unit were done when it was last seen: its honey rises from there. Null when it
      was not seen yet */
  doneBefore: number | null;
}

/** The top of the page: the units to choose from, and the one on the map under it */
export function UnitCard({ units, current, scores, canSwitch, doneBefore }: UnitCardProps) {
  const { id } = current.unit;
  return (
    <section className="unit" id="ucard">
      <Cloud className="u1" />
      <Cloud className="u2" />
      <HoneyDrip />
      {canSwitch && <UnitPicker units={units} currentId={id} scores={scores} doneBefore={doneBefore} />}
      <UnitInfo key={id} view={current} done={stageScores(scores, id).size} />
    </section>
  );
}
