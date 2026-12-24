import { STAGE_COUNT, type ScoreView, type UnitViewV5 } from '@beesafe/shared';
import { useTranslation } from 'react-i18next';
import { useFormat } from '../../i18n/format.ts';
import { useUnitContent } from '../../content/unit-content.ts';
import { useLangAttributes } from '../../i18n/lang-attributes.ts';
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

/** The unit on the map: its title and its class, and its summary */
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
      {/* How far she got is seen in the unit's cell among the units and on the path; the card says it to a screen
          reader only */}
      <div
        className="visually-hidden"
        id="ubar"
        role="progressbar"
        aria-label={t('map.progressLabel')}
        aria-valuemin={0}
        aria-valuemax={STAGE_COUNT}
        aria-valuenow={done}
        aria-valuetext={t('map.progress', { done, total: STAGE_COUNT })}
      />
    </div>
  );
}

export interface UnitsCardProps {
  units: readonly UnitViewV5[];
  /** The unit on the map */
  currentId: string;
  scores: readonly ScoreView[];
  /** How many stages of the current unit were done when it was last seen: its honey rises from there. Null when it
      was not seen yet */
  doneBefore: number | null;
}

/**
 * The units to choose from, in a card of their own. On a phone it is the top of one card with the unit on the map
 * under it; on a wide screen it is a list beside the map, under QueenB's house (map.css)
 */
export function UnitsCard({ units, currentId, scores, doneBefore }: UnitsCardProps) {
  return (
    <div className="units-card">
      <Cloud className="u1" />
      <HoneyDrip />
      <UnitPicker units={units} currentId={currentId} scores={scores} doneBefore={doneBefore} />
    </div>
  );
}

/** The unit on the map, over its stages. Without the units' card (a teacher), the honey runs down its own corner */
export function UnitCard({
  current,
  scores,
  drip,
}: {
  current: UnitViewV5;
  scores: readonly ScoreView[];
  drip: boolean;
}) {
  const { id } = current.unit;
  return (
    <section className="unit" id="ucard">
      <Cloud className="u2" />
      {drip && <HoneyDrip />}
      <UnitInfo key={id} view={current} done={stageScores(scores, id).size} />
    </section>
  );
}
