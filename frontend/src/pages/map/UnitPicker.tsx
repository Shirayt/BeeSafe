import { STAGE_COUNT, type ScoreView, type UnitViewV5 } from '@beesafe/shared';
import { m } from 'motion/react';
import { useId, useLayoutEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { useUpdateMe } from '../../api/me.ts';
import { useUnitContent } from '../../content/unit-content.ts';
import { useFormat } from '../../i18n/format.ts';
import { useLangAttributes } from '../../i18n/lang-attributes.ts';
import { scrollRow, useScrollEdges } from '../../hooks/use-scroll-edges.ts';
import { prefersReducedMotion } from '../stage/kit/reduced-motion.ts';
import { HEX_PATH, HONEY_WAVE, honeyDrop, honeyTop } from './hexagon.ts';
import { HexShape } from './HexShape.tsx';
import { BackIcon, ForwardIcon } from './map-icons.tsx';
import { stageScores } from './units-on-map.ts';

/* The honey rises as the stage just finished fills with it on the map (StageCell) */
const GROW = { duration: 0.9, delay: 0.35, ease: [0.3, 0.7, 0.2, 1] } as const;

const above = (share: number) => `inset(${String(honeyTop(share))}% 0 0 0)`;

/**
 * The unit's cell, as full of honey as the unit is done, with its number and how much is done in it. The text is
 * there twice: in the colour of the page above the honey, and in the dark of text on honey below it, so it can be read
 * at every level and in both looks
 */
function HoneyCell({ n, share, from }: { n: number; share: number; from: number | null }) {
  const id = useId();
  const format = useFormat();
  const text = (
    <>
      <b>{format.number(n)}</b>
      <small>{format.number(share, { style: 'percent' })}</small>
    </>
  );
  return (
    <span className="unit-hex" aria-hidden="true">
      <HexShape>
        <clipPath id={`${id}-clip`}>
          <path d={HEX_PATH} />
        </clipPath>
        <g clipPath={`url(#${id}-clip)`}>
          <m.path
            className="hex-honey"
            d={HONEY_WAVE}
            initial={from === null ? false : { y: honeyDrop(from) }}
            animate={{ y: honeyDrop(share) }}
            transition={GROW}
          />
        </g>
        <path className="hex-edge" d={HEX_PATH} />
      </HexShape>
      <span className="unit-hex-text" dir="ltr">
        {text}
      </span>
      <m.span
        className="unit-hex-text is-on-honey"
        dir="ltr"
        initial={from === null ? false : { clipPath: above(from) }}
        animate={{ clipPath: above(share) }}
        transition={GROW}
      >
        {text}
      </m.span>
    </span>
  );
}

function UnitButton({
  view,
  index,
  done,
  doneBefore,
  selected,
}: {
  view: UnitViewV5;
  /** Its place in the row, from 0 */
  index: number;
  done: number;
  /** How many of its stages were done when it was last seen, for the unit on the map: its honey rises from there */
  doneBefore: number | null;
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
      <HoneyCell
        n={index + 1}
        share={done / STAGE_COUNT}
        from={doneBefore === null ? null : doneBefore / STAGE_COUNT}
      />
      <span className="unit-pick-name" {...unitLang}>
        {title}
      </span>
    </button>
  );
}

/**
 * Every unit the player has, as a card of the same size: its cell, full of honey as far as she got, and its name
 * under it. They stay in one row however many there are; the row scrolls to the side with a finger, a wheel or the
 * arrows at its sides. When there are more than are seen, the next card shows in part and fades at the edge, and a small
 * bar under the row shows how much of it is seen and where: all of it, when every card fits. Choosing a unit makes it the player's current one; its
 * progress is only shown here, never changed
 */
export function UnitPicker({
  units,
  currentId,
  scores,
  doneBefore,
}: {
  units: readonly UnitViewV5[];
  currentId: string;
  scores: readonly ScoreView[];
  /** How many stages of the current unit were done when it was last seen, or null */
  doneBefore: number | null;
}) {
  const { t } = useTranslation();
  const headingId = useId();
  const listRef = useRef<HTMLUListElement>(null);
  const openedRef = useRef(false);
  const barRef = useRef<HTMLDivElement>(null);
  const edges = useScrollEdges(listRef, barRef, units.length);

  /* The chosen unit is brought to the middle of the row, or of the list on a wide screen (map.css). Only the row
     moves: scrollIntoView could move the page too */
  useLayoutEffect(() => {
    const list = listRef.current;
    const button = list?.querySelector('[aria-current]');
    if (!list || !button) return;
    const row = list.getBoundingClientRect();
    const cell = button.getBoundingClientRect();
    const left = cell.left + cell.width / 2 - (row.left + row.width / 2);
    const top = cell.top + cell.height / 2 - (row.top + row.height / 2);
    const smooth = openedRef.current && !prefersReducedMotion();
    openedRef.current = true;
    if (left !== 0 || top !== 0) list.scrollBy({ left, top, behavior: smooth ? 'smooth' : 'instant' });
  }, [currentId]);

  /** Most of a row's width on, towards the end of the row (1) or its start (-1), in the page's direction */
  const move = (towards: 1 | -1) => {
    if (listRef.current) scrollRow(listRef.current, towards);
  };

  return (
    <nav className="units" aria-labelledby={headingId}>
      <div className="units-head">
        <h2 id={headingId}>{t('map.units')}</h2>
        <span className="units-count">{t('map.unitsCount', { count: units.length })}</span>
      </div>
      <div className="unit-row">
        <ul
          className="unit-picks"
          ref={listRef}
          data-before={edges.before || undefined}
          data-after={edges.after || undefined}
        >
          {units.map((view, i) => (
            <li key={view.unit.id}>
              <UnitButton
                view={view}
                index={i}
                done={stageScores(scores, view.unit.id).size}
                doneBefore={view.unit.id === currentId ? doneBefore : null}
                selected={view.unit.id === currentId}
              />
            </li>
          ))}
        </ul>
        {/* For a pointer: a finger swipes the row, and the keyboard reaches every card in it. Both are always there, so
            the row reads as one that moves; each works only when there are more cards on its side */}
        <button
          type="button"
          className="unit-arrow is-before"
          aria-hidden="true"
          tabIndex={-1}
          title={t('map.unitsPrev')}
          disabled={!edges.before}
          onClick={() => {
            move(-1);
          }}
        >
          <BackIcon />
        </button>
        <button
          type="button"
          className="unit-arrow is-after"
          aria-hidden="true"
          tabIndex={-1}
          title={t('map.unitsNext')}
          disabled={!edges.after}
          onClick={() => {
            move(1);
          }}
        >
          <ForwardIcon />
        </button>
      </div>
      <div className="unit-scroll" ref={barRef} aria-hidden="true">
        <i />
      </div>
    </nav>
  );
}
