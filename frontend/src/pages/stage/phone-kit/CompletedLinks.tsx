import { m } from 'motion/react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useLangAttributes } from '../../../i18n/lang-attributes.ts';
import type { CasePair } from '../../../content/types.ts';
import { linkPair, type CaseLink } from './case-board.ts';
import type { CaseItem } from './case-item.ts';
import { MiniCard, type CardStory } from './EvidenceCard.tsx';
import { HexCheck, LinkMark } from './Honeycomb.tsx';
import { APPEAR } from './motion.ts';

export interface CompletedLinksProps {
  links: readonly CaseLink[];
  items: ReadonlyMap<string, CaseItem>;
  pairs: readonly CasePair[];
  story: CardStory;
  /** The cards in the two places of the link being made */
  picked: readonly string[];
  onPick: (id: string) => void;
}

/* A card's text on one line, cut short, so each "use again" button says which card it is */
const SHORT = 48;
const shortText = (text: string) => {
  const line = text.replace(/\s+/g, ' ').trim();
  return line.length > SHORT ? `${line.slice(0, SHORT)}…` : line;
};

/**
 * The links found, to look back at: each with its two cards and what links them. Folded by default, so the board
 * stays light; its line says how many there are. A card here has left the cards being worked on, and can still be
 * picked for another link: some items take part in more than one
 */
export function CompletedLinks({ links, items, pairs, story, picked, onPick }: CompletedLinksProps) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const lang = useLangAttributes(story.lang);
  const card = (item: CaseItem | undefined) =>
    item && (
      <MiniCard item={item} story={story}>
        <button
          type="button"
          className="reuse"
          data-reuse={item.id}
          aria-pressed={picked.includes(item.id)}
          aria-label={t('phoneInvestigation.board.useAgainOf', { item: shortText(item.text) })}
          onClick={() => {
            onPick(item.id);
          }}
        >
          <span aria-hidden="true">{picked.includes(item.id) ? '✓' : '＋'}</span>
          {t('phoneInvestigation.board.useAgain')}
        </button>
      </MiniCard>
    );
  return (
    <details
      className="found"
      open={open}
      onToggle={(event) => {
        setOpen(event.currentTarget.open);
      }}
    >
      <summary>
        <HexCheck />
        <span className="found-title">{t('phoneInvestigation.board.linksTitle')}</span>
        <span className="count-chip">{links.length}</span>
      </summary>
      <div className="links" id="links">
        {links.length === 0 && <p className="found-empty">{t('phoneInvestigation.board.noLinksYet')}</p>}
        {links.map((link) => {
          const first = items.get(link.a);
          const second = items.get(link.b);
          return (
            <m.div key={`${link.a}+${link.b}`} className="linked" {...APPEAR}>
              <b className="linked-title">
                <HexCheck />
                {t('phoneInvestigation.board.correctLink')}
              </b>
              <div className="linked-pair">
                {card(first)}
                <LinkMark className="link-mark small" />
                {card(second)}
              </div>
              <strong {...lang}>{linkPair(link, items, pairs)?.answer}</strong>
            </m.div>
          );
        })}
      </div>
    </details>
  );
}
