import { STAGE_COUNT, type ScoreView, type UnitViewV5 } from '@beesafe/shared';
import { useId, useLayoutEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { useUpdateMe } from '../../api/me.ts';
import { useUnitContent } from '../../content/unit-content.ts';
import { useLangAttributes } from '../../i18n/lang-attributes.ts';
import { prefersReducedMotion } from '../stage/kit/reduced-motion.ts';
import { HexShape } from './HexShape.tsx';
import { DoneIcon } from './map-icons.tsx';
import { stageScores } from './units-on-map.ts';

function UnitButton({
  view,
  index,
  done,
  selected,
}: {
  view: UnitViewV5;
  /** Its place on the map, from 0 */
  index: number;
  done: number;
  selected: boolean;
}) {
  const { t } = useTranslation();
  const { mutate: updateMe } = useUpdateMe();
  const { title, lang } = useUnitContent(view);
  const unitLang = useLangAttributes(lang);
  return (
    <button
      type="button"
      className="unit-pick"
      aria-current={selected || undefined}
      aria-label={[
        t('map.unit.pick', { n: index + 1, title }),
        done === STAGE_COUNT ? t('map.unit.completed') : t('map.progress', { done, total: STAGE_COUNT }),
      ].join(' · ')}
      title={title}
      onClick={() => {
        if (!selected) updateMe({ currentUnitId: view.unit.id });
      }}
    >
      <span className="unit-pick-n">
        <HexShape />
        <span>{index + 1}</span>
        {done === STAGE_COUNT && <DoneIcon />}
      </span>
      <span className="unit-pick-name" {...unitLang}>
        {title}
      </span>
    </button>
  );
}

/**
 * Every unit as a small numbered cell with its name under it, in a row that scrolls to the side when there are many.
 * Choosing a unit makes it the player's current one; its progress is only shown here, never changed
 */
export function UnitPicker({
  units,
  currentId,
  scores,
}: {
  units: readonly UnitViewV5[];
  currentId: string;
  scores: readonly ScoreView[];
}) {
  const { t } = useTranslation();
  const headingId = useId();
  const listRef = useRef<HTMLUListElement>(null);
  const openedRef = useRef(false);

  /* The chosen unit is brought to the middle of the row. Only the row moves: scrollIntoView could move the page too */
  useLayoutEffect(() => {
    const list = listRef.current;
    const button = list?.querySelector('[aria-current]');
    if (!list || !button) return;
    const row = list.getBoundingClientRect();
    const cell = button.getBoundingClientRect();
    const left = cell.left + cell.width / 2 - (row.left + row.width / 2);
    const smooth = openedRef.current && !prefersReducedMotion();
    openedRef.current = true;
    if (left !== 0) list.scrollBy({ left, behavior: smooth ? 'smooth' : 'instant' });
  }, [currentId]);

  return (
    <nav className="units" aria-labelledby={headingId}>
      <h2 id={headingId}>{t('map.units')}</h2>
      <ul className="unit-picks" ref={listRef}>
        {units.map((view, i) => (
          <li key={view.unit.id}>
            <UnitButton
              view={view}
              index={i}
              done={stageScores(scores, view.unit.id).size}
              selected={view.unit.id === currentId}
            />
          </li>
        ))}
      </ul>
    </nav>
  );
}
