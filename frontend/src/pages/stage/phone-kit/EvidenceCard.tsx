import { m } from 'motion/react';
import type { MouseEvent, ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { useLangAttributes } from '../../../i18n/lang-attributes.ts';
import type { CaseVisual } from '../../../content/types.ts';
import { kindOf, type CaseApp, type CaseItem } from './case-item.ts';
import type { EvidenceHint } from './evidence-hints.ts';
import { AppIcon, EvidenceHintButton } from './EvidenceHint.tsx';
import { APPEAR, LEAVE } from './motion.ts';

/** What a card needs from the story: the apps, for its icon and its place's name, and how to draw a picture (a story
    whose items have none gives no `picture`) */
export interface CardStory {
  apps: readonly (CaseApp & { name: string })[];
  /** The language the items are written in, when it can differ from the page's (a unit's phone) */
  lang?: string | undefined;
  picture?: ((name: CaseVisual, className: string) => ReactNode) | undefined;
}

/** The icon of the app an item is from, on the app's colour as on the home screen */
export function EvidenceIcon({ id, story }: { id: string; story: CardStory }) {
  return <AppIcon app={kindOf(id, story.apps)} />;
}

/** Where the item is from and its day, as one line: "הודעות · דני 20.11" */
function Source({ item, lang }: { item: CaseItem; lang: string | undefined }) {
  return (
    <small className="ev-source">
      <b {...useLangAttributes(lang)}>{item.source}</b>
      {item.date && (
        <>
          {' '}
          <span className="ev-date">{item.date}</span>
        </>
      )}
    </small>
  );
}

export interface BoardCardProps {
  item: CaseItem;
  story: CardStory;
  /** Its place in the link being made (0 or 1), when it has one */
  slot: number | undefined;
  /** Where the items it links to are, behind its light bulb */
  hint: EvidenceHint;
  onPick: (id: string) => void;
  onRemove: (id: string) => void;
}

/**
 * A card on the board: its app's icon, where and when it is from, its picture and its text, and its buttons. The
 * whole card picks it for a link with a click; its "link" button is the way for the keyboard and screen readers.
 * Once its link is found it leaves the board (CompletedLinks keeps it)
 */
export function BoardCard({ item, story, slot, hint, onPick, onRemove }: BoardCardProps) {
  const { t } = useTranslation();
  const lang = useLangAttributes(story.lang);
  const { id, visual, text } = item;
  const picked = slot !== undefined;
  const pickFromCard = (event: MouseEvent) => {
    if (event.target instanceof Element && event.target.closest('button')) return;
    onPick(id);
  };
  const className = picked ? 'evidence selected' : 'evidence';
  return (
    // A click on the card is a shortcut for the mouse; its "link" button does the same for the keyboard
    <m.div className={className} data-card={id} onClick={pickFromCard} {...APPEAR} exit={LEAVE}>
      <div className="ev-head">
        <EvidenceIcon id={id} story={story} />
        <Source item={item} lang={story.lang} />
        <EvidenceHintButton hint={hint} story={story} />
        {picked && (
          <span className="ev-slot" aria-hidden="true">
            {slot + 1}
          </span>
        )}
      </div>
      {visual && <span className="ev-visual">{story.picture?.(visual, 'photo-fill')}</span>}
      <p {...lang}>{text}</p>
      <div className="ev-actions">
        <button
          type="button"
          className="ev-pick"
          data-connect={id}
          aria-pressed={picked}
          onClick={() => {
            onPick(id);
          }}
        >
          <span className="ev-pick-mark" aria-hidden="true">
            {picked ? '✓' : '＋'}
          </span>
          {t('phoneInvestigation.board.link')}
        </button>
        <button
          type="button"
          className="ev-remove"
          data-remove={id}
          onClick={() => {
            onRemove(id);
          }}
        >
          {t('phoneInvestigation.board.remove')}
        </button>
      </div>
    </m.div>
  );
}

/**
 * A card in a smaller size, in a place of the link being made and in the links found. `full` shows all its text,
 * for reading the two cards of a question side by side
 */
export function MiniCard({
  item,
  story,
  full = false,
  children,
}: {
  item: CaseItem;
  story: CardStory;
  full?: boolean;
  children?: ReactNode;
}) {
  const lang = useLangAttributes(story.lang);
  return (
    <div className={full ? 'mini full' : 'mini'}>
      <div className="ev-head">
        <EvidenceIcon id={item.id} story={story} />
        <Source item={item} lang={story.lang} />
        {children}
      </div>
      {item.visual && full && <span className="ev-visual">{story.picture?.(item.visual, 'photo-fill')}</span>}
      <p {...lang}>{item.text}</p>
    </div>
  );
}
