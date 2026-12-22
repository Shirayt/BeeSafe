import { BEE_SLOTS, type BeeSlot } from '@beesafe/shared';
import { useLayoutEffect, useRef, type KeyboardEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { keepInRow, scrollRow, useScrollEdges } from '../../hooks/use-scroll-edges.ts';
import { CLOSET_ITEMS, SLOT_NAME_KEYS } from '../../queenb/items.ts';
import { isUnlocked, type BeeStats } from '../../queenb/unlock.ts';
import { BackIcon, ForwardIcon } from '../map/map-icons.tsx';
import { SLOT_ICONS } from './slot-icons.tsx';
import { PANEL_ID, tabId } from './tab-ids.ts';

export interface ClosetTabsProps {
  selected: BeeSlot;
  onSelect: (slot: BeeSlot) => void;
  stats: BeeStats;
  allOpen: boolean;
}

/**
 * A tab for each part of the bee, with its icon and how many of its items are open. A tab list as WAI-ARIA describes
 * it: one tab is in the Tab order, and the arrow keys (in the direction of the text), Home and End move between them.
 * They stay in one row that scrolls to the side with a finger, a wheel, the keyboard or the arrows at its ends; the
 * chosen tab is always brought into view, and a small bar under the row shows how much of it is seen
 */
export function ClosetTabs({ selected, onSelect, stats, allOpen }: ClosetTabsProps) {
  const { t, i18n } = useTranslation();
  const listRef = useRef<HTMLDivElement>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const openedRef = useRef(false);
  const edges = useScrollEdges(listRef, barRef);
  const more = edges.before || edges.after;

  useLayoutEffect(() => {
    const list = listRef.current;
    const tab = list?.querySelector(`#${tabId(selected)}`);
    if (list && tab) keepInRow(list, tab, openedRef.current);
    openedRef.current = true;
  }, [selected]);

  const select = (slot: BeeSlot) => {
    onSelect(slot);
    listRef.current?.querySelector<HTMLElement>(`#${tabId(slot)}`)?.focus({ preventScroll: true });
  };
  const onKeyDown = (event: KeyboardEvent) => {
    const rtl = i18n.dir(i18n.resolvedLanguage) === 'rtl';
    const index = BEE_SLOTS.indexOf(selected);
    const last = BEE_SLOTS.length - 1;
    const moves: Partial<Record<string, number>> = {
      ArrowRight: rtl ? index - 1 : index + 1,
      ArrowLeft: rtl ? index + 1 : index - 1,
      Home: 0,
      End: last,
    };
    const target = moves[event.key];
    if (target === undefined) return;
    event.preventDefault();
    const slot = BEE_SLOTS[(target + BEE_SLOTS.length) % BEE_SLOTS.length];
    if (slot) select(slot);
  };
  const move = (towards: 1 | -1) => {
    if (listRef.current) scrollRow(listRef.current, towards);
  };

  return (
    <div className="tabs-row">
      <div
        className="tabs"
        role="tablist"
        id="tabs"
        ref={listRef}
        data-before={edges.before || undefined}
        data-after={edges.after || undefined}
      >
        {BEE_SLOTS.map((slot) => {
          const items = CLOSET_ITEMS[slot];
          const open = items.filter((item) => isUnlocked(item, stats, allOpen)).length;
          const Icon = SLOT_ICONS[slot];
          return (
            <button
              key={slot}
              type="button"
              className="tab"
              role="tab"
              id={tabId(slot)}
              aria-selected={slot === selected}
              aria-controls={PANEL_ID}
              tabIndex={slot === selected ? 0 : -1}
              onKeyDown={onKeyDown}
              onClick={() => {
                select(slot);
              }}
            >
              <span className="tab-icon">
                <Icon />
              </span>
              <span className="tab-name">{t(SLOT_NAME_KEYS[slot])}</span>
              <small dir="ltr">
                {open}/{items.length}
              </small>
            </button>
          );
        })}
      </div>
      {/* For a pointer: a finger swipes the row, and the keyboard reaches every tab in it. Both are there when the row
          has more than is seen; each works only when there is more on its side */}
      <button
        type="button"
        className="tabs-arrow is-before"
        aria-hidden="true"
        tabIndex={-1}
        title={t('closet.tabsPrev')}
        hidden={!more}
        disabled={!edges.before}
        onClick={() => {
          move(-1);
        }}
      >
        <BackIcon />
      </button>
      <button
        type="button"
        className="tabs-arrow is-after"
        aria-hidden="true"
        tabIndex={-1}
        title={t('closet.tabsNext')}
        hidden={!more}
        disabled={!edges.after}
        onClick={() => {
          move(1);
        }}
      >
        <ForwardIcon />
      </button>
      <div className="tabs-scroll" ref={barRef} aria-hidden="true" hidden={!more}>
        <i />
      </div>
    </div>
  );
}
