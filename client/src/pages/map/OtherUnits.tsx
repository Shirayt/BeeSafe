import { STAGE_COUNT, type ScoreView, type UnitView } from '@beesafe/shared';
import { useTranslation } from 'react-i18next';
import { useUpdateMe } from '../../api/me.ts';
import { useUnitContent } from '../../content/unit-content.ts';
import { useLangAttributes } from '../../i18n/lang-attributes.ts';
import { isDemo, stageScores, tintClass } from './units-on-map.ts';

function UnitButton({
  view,
  index,
  scores,
}: {
  view: UnitView;
  index: number;
  scores: readonly ScoreView[];
}) {
  const { t } = useTranslation();
  const { mutate: updateMe } = useUpdateMe();
  const unit = useUnitContent(view);
  const lang = useLangAttributes(unit.lang);
  const done = stageScores(scores, view.unit.id).size;
  return (
    <button
      type="button"
      className="box unitbtn"
      onClick={() => {
        updateMe({ currentUnitId: view.unit.id });
      }}
    >
      <span className={`n ${tintClass(index)}`}>{index + 1}</span>
      <span>
        <b>
          <span {...lang}>{unit.title}</span>
          {view.mine ? (
            <span className="tag">{t('map.unit.byTeacher')}</span>
          ) : (
            isDemo(view.unit) && <span className="tag sample">{t('map.unit.sampleTag')}</span>
          )}
        </b>
        <small {...lang}>{unit.summary}</small>
      </span>
      <span className={done ? 'pr' : 'pr none'}>
        {done === STAGE_COUNT ? t('map.unit.completed') : `${String(done)}/${String(STAGE_COUNT)}`}
      </span>
    </button>
  );
}

/**
 * The map's other units; choosing one makes it the current unit. Hidden, as on the old map, which never shows
 * this list (docs/fullstack-plan.md, phase 7)
 */
export function OtherUnits({
  units,
  currentId,
  scores,
}: {
  units: readonly UnitView[];
  currentId: string;
  scores: readonly ScoreView[];
}) {
  const { t } = useTranslation();
  return (
    <section className="more" hidden>
      <h2>{t('map.otherUnits')}</h2>
      <div className="others" id="others">
        {units.map(
          (view, i) =>
            view.unit.id !== currentId && (
              <UnitButton key={view.unit.id} view={view} index={i} scores={scores} />
            ),
        )}
      </div>
    </section>
  );
}
