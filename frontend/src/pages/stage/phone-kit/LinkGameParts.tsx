import { STAGE_COUNT, type StageNumber } from '@beesafe/shared';
import { m } from 'motion/react';
import type { ReactNode, RefObject } from 'react';
import { useTranslation } from 'react-i18next';
import { useLangAttributes } from '../../../i18n/lang-attributes.ts';
import { MapLink, NextStageLink } from '../kit/EndLinks.tsx';
import { QueenBEnding } from '../kit/QueenBLines.tsx';
import { linkPair, LINKS_TO_WIN, type CaseLink } from './case-board.ts';
import type { CaseItem } from './case-item.ts';
import { HoneyBurst, HoneycombProgress } from './Honeycomb.tsx';
import { APPEAR, BUMP } from './motion.ts';
import type { LinkPair } from './use-link-game.ts';

/* The parts of the link mode's page that every investigation has: the bar over the phone and the board, and the end */

const STAR_COUNT = 3;

/**
 * The bar of the link mode: the links found, in LINKS_TO_WIN cells of honey, the hint button, and on a narrow screen
 * the buttons between the phone and the board
 */
export function LinkHud({
  linkCount,
  activeCount,
  phoneRef,
  boardRef,
  onHint,
}: {
  linkCount: number;
  activeCount: number;
  phoneRef: RefObject<HTMLElement | null>;
  boardRef: RefObject<HTMLElement | null>;
  onHint: () => void;
}) {
  const { t } = useTranslation();
  return (
    <div className="hud">
      <span className="count">
        <HoneycombProgress found={linkCount} total={LINKS_TO_WIN} />
        <span id="linkCount">
          {/* After the case is solved the search can go on, and then "5/3" would be wrong */}
          {linkCount > LINKS_TO_WIN
            ? t('phoneInvestigation.board.links', { count: linkCount })
            : t('phoneInvestigation.board.linksOf', { found: linkCount, total: LINKS_TO_WIN })}
        </span>
      </span>
      <span className="hud-actions">
        <button type="button" className="btn btn-hint" id="hintBtn" onClick={onHint}>
          {t('phoneInvestigation.game.hint')}
        </button>
      </span>
      {/* On a narrow screen the phone and the board are one under the other: these go between them */}
      <span className="hud-jump">
        <button
          type="button"
          className="btn btn-jump"
          id="phoneBtn"
          onClick={() => {
            phoneRef.current?.scrollIntoView({ block: 'start' });
          }}
        >
          {t('phoneInvestigation.game.phone')}
        </button>
        <button
          type="button"
          className="btn btn-jump"
          id="boardBtn"
          onClick={() => {
            boardRef.current?.scrollIntoView({ block: 'start' });
          }}
        >
          {t('phoneInvestigation.game.board')}
          {/* The number of cards being worked on, which grows as an item lands on the board */}
          <m.span
            key={activeCount}
            className="jump-count"
            aria-hidden="true"
            animate={activeCount ? BUMP : false}
          >
            {activeCount}
          </m.span>
        </button>
      </span>
    </div>
  );
}

/**
 * The end of the link mode: the case solved, what each link found shows, the story's closing lines, and the way on.
 * The links found after it was solved are not listed: the end lists those that solved it
 */
export function LinkReveal({
  unitId,
  stage,
  revealRef,
  solvedLinks,
  items,
  pairs,
  title,
  closing,
  lang,
  xp,
  onPlayAgain,
}: {
  unitId: string;
  stage: StageNumber;
  revealRef: RefObject<HTMLElement | null>;
  solvedLinks: readonly CaseLink[];
  items: ReadonlyMap<string, CaseItem>;
  pairs: readonly LinkPair[];
  title: string;
  /** The closing paragraphs, after the links found */
  closing: readonly ReactNode[];
  /** The language of the story's texts (the title, the links, the closing), when it can differ from the page's */
  lang: string | undefined;
  xp: number;
  onPlayAgain: () => void;
}) {
  const { t } = useTranslation();
  const storyLang = useLangAttributes(lang);
  return (
    <m.section className="reveal box on" id="reveal" ref={revealRef} {...APPEAR}>
      <QueenBEnding stars={STAR_COUNT} />
      <span className="demo">{t('stage.completed', { n: stage, total: STAGE_COUNT })}</span>
      <span className="reveal-comb">
        <HoneyBurst />
        <HoneycombProgress found={LINKS_TO_WIN} total={LINKS_TO_WIN} />
      </span>
      <h2 {...storyLang}>{title}</h2>
      <div
        className="stars"
        id="stars"
        role="img"
        aria-label={t('stage.stars', { count: STAR_COUNT, total: STAR_COUNT })}
      >
        {Array.from({ length: STAR_COUNT }, (_, i) => (
          // The stars are places of the rating
          <span key={i} className="on">
            ★
          </span>
        ))}
      </div>
      <p className="lead" id="lead">
        {t('phoneInvestigation.end.lead', { count: solvedLinks.length })}
      </p>
      <div className="findings" id="findings" {...storyLang}>
        {solvedLinks.map((link) => (
          <p key={`${link.a}+${link.b}`}>✓ {linkPair(link, items, pairs)?.answer}</p>
        ))}
        {closing}
      </div>
      <div className="done">
        <span className="xp" id="xpEnd" dir="ltr">
          {t('common.xp', { xp })}
        </span>
        <button type="button" className="btn alt" id="againBtn" onClick={onPlayAgain}>
          {t('stage.playAgain')}
        </button>
        <NextStageLink unitId={unitId} stage={stage} />
        <span className="saved-note">{t('stage.saved')}</span>
        <MapLink />
      </div>
    </m.section>
  );
}
