import { BEE_SLOTS, type BeeSlot } from '@beesafe/shared';
import { useRef, type KeyboardEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { CLOSET_ITEMS, SLOT_NAME_KEYS } from '../../queenb/items.ts';
import { isUnlocked, type BeeStats } from '../../queenb/unlock.ts';
import { PANEL_ID, tabId } from './tab-ids.ts';

export interface ClosetTabsProps {
  selected: BeeSlot;
  onSelect: (slot: BeeSlot) => void;
  stats: BeeStats;
  allOpen: boolean;
}

/**
 * A tab for each part of the bee, with how many of its items are open. A tab list as WAI-ARIA describes it: one
 * tab is in the Tab order, and the arrow keys (in the direction of the text), Home and End move between them
 */
export function ClosetTabs({ selected, onSelect, stats, allOpen }: ClosetTabsProps) {
  const { t, i18n } = useTranslation();
  const listRef = useRef<HTMLDivElement>(null);

  const select = (slot: BeeSlot) => {
    onSelect(slot);
    const tab = listRef.current?.querySelector<HTMLElement>(`#${tabId(slot)}`);
    tab?.focus();
    tab?.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' });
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

  return (
    <div className="tabs" role="tablist" id="tabs" ref={listRef}>
      {BEE_SLOTS.map((slot) => {
        const items = CLOSET_ITEMS[slot];
        const open = items.filter((item) => isUnlocked(item, stats, allOpen)).length;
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
            {t(SLOT_NAME_KEYS[slot])}
            <small>
              {open}/{items.length}
            </small>
          </button>
        );
      })}
    </div>
  );
}
