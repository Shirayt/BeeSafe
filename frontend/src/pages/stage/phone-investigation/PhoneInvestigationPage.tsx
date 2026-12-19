import { isRichUnit } from '@beesafe/shared';
import { useSuspenseQuery } from '@tanstack/react-query';
import { domAnimation, LazyMotion, MotionConfig } from 'motion/react';
import { useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { stageStateQuery } from '../../../api/progress.ts';
import { StageHeader } from '../../../components/StageHeader.tsx';
import { contentFor, useContent } from '../../../content/content.ts';
import type { CaseVisual } from '../../../content/types.ts';
import { usePageStyles } from '../../../hooks/use-page-styles.ts';
import { stageSheets } from '../kit/stage-sheets.ts';
import { UnlockDialog } from '../kit/UnlockDialog.tsx';
import { Brief } from '../phone-kit/Brief.tsx';
import { LINKS_TO_WIN, readBoard } from '../phone-kit/case-board.ts';
import { CollectContext } from '../phone-kit/collect-context.ts';
import { EvidenceBoard } from '../phone-kit/EvidenceBoard.tsx';
import { LinkHud, LinkReveal } from '../phone-kit/LinkGameParts.tsx';
import kit from '../phone-kit/phone-kit.css?inline';
import { ResetDialog } from '../phone-kit/ResetDialog.tsx';
import { useLinkGame } from '../phone-kit/use-link-game.ts';
import type { StagePageProps } from '../stage-page-props.ts';
import { Visual } from '../phone-kit/art.tsx';
import { caseItems } from './case-items.ts';
import { caseFor } from './case-plan.ts';
import { Phone } from './Phone.tsx';
import page from './phone-investigation.css?inline';
import type { Screen } from './screen.ts';

/* The phone, the board and the cards (the kit), then the apps only Noa's phone has */
const SHEETS = stageSheets(kit, page);

/**
 * Stage 1: an investigation in a phone, open from the start, in the link mode of the phone kit (useLinkGame). The
 * unit "stranger" plays it in Noa's phone, written in its stage files, in the language of the interface. A unit in the
 * template plays it in the same phone, filled with everyday life and with the unit's clues, decoys and links
 * (caseFor), all in the unit's language; starting it over after a visit asks first
 */
export function PhoneInvestigationPage({ unit, stage }: StagePageProps) {
  const { t } = useTranslation();
  usePageStyles(SHEETS);
  const rich = isRichUnit(unit);
  const ui = useContent('phoneInvestigation');
  const { data: content, lang: storyLang } = useMemo(
    () => (rich ? ui : contentFor('phoneInvestigation', unit.lang)),
    [rich, ui, unit.lang],
  );
  const story = useMemo(() => caseFor(unit, content), [unit, content]);
  const { data: saved } = useSuspenseQuery(stageStateQuery(unit.id, 'case'));
  const items = useMemo(() => caseItems(story, t), [story, t]);
  /* What the board's cards need: the apps, the pairs, and Noa's pictures */
  const boardStory = useMemo(
    () => ({
      apps: story.apps,
      pairs: story.pairs,
      picture: (name: CaseVisual, className: string) => (
        <Visual name={name} pictures={story} className={className} />
      ),
    }),
    [story],
  );

  const [screen, setScreen] = useState<Screen>({ app: 'home' });
  const [daniPhotoScanned, setDaniPhotoScanned] = useState(false);
  const boardRef = useRef<HTMLElement>(null);
  const phoneRef = useRef<HTMLDivElement>(null);
  const revealRef = useRef<HTMLElement>(null);
  const game = useLinkGame({
    unitId: unit.id,
    stage,
    items,
    pairs: story.pairs,
    hints: story.hints,
    saved: saved?.value,
    lang: rich ? undefined : storyLang,
    revealRef,
    onStart: () => {
      setScreen({ app: 'home' });
    },
    onPlayAgain: () => {
      setDaniPhotoScanned(false);
    },
  });

  /* A unit in the template: the board saved from an earlier visit is offered to start over, after asking, and so is
     playing again */
  const savedBoard = rich ? undefined : readBoard(saved?.value, items, story.pairs);
  const hasProgress =
    savedBoard !== undefined && (savedBoard.cards.length > 0 || savedBoard.links.length > 0);
  const [asking, setAsking] = useState(false);
  const askToReset = () => {
    setAsking(true);
  };

  return (
    /* Motion's smaller set of features (no layout or drag), loaded with the page; with less motion, only fades */
    <LazyMotion features={domAnimation} strict>
      <MotionConfig reducedMotion="user">
        <title>{t('phoneInvestigation.pageTitle')}</title>
        <StageHeader unit={unit} stage={stage} xp={game.xp} />
        <main className="stage" id="stage">
          {game.phase === 'brief' && (
            <Brief
              unit={unit}
              stage={stage}
              tag={story.brief.tag}
              tagLang={storyLang}
              title={story.brief.title}
              messageFrom={story.brief.messageFrom}
              message={story.brief.message}
              storyLang={storyLang}
              goal={t('phoneInvestigation.brief.goal', { needed: LINKS_TO_WIN, total: story.pairs.length })}
              needed={LINKS_TO_WIN}
              total={story.pairs.length}
              steps={story.brief.steps}
              stepsLang={storyLang}
              start={{ label: t('phoneInvestigation.brief.start'), id: 'startBtn' }}
              onStart={game.start}
            >
              {hasProgress && (
                <div className="resume" id="resume">
                  <p>{t('phoneInvestigation.reset.saved', { count: savedBoard.links.length })}</p>
                  <button type="button" className="btn alt" id="resetBtn" onClick={askToReset}>
                    {t('phoneInvestigation.reset.button')}
                  </button>
                </div>
              )}
            </Brief>
          )}

          {game.phase === 'game' && (
            <CollectContext value={game.collectValue}>
              <section className="game on" id="game" aria-label={t('phoneInvestigation.game.label')}>
                <LinkHud
                  linkCount={game.linkCount}
                  activeCount={game.activeCount}
                  phoneRef={phoneRef}
                  boardRef={boardRef}
                  onHint={game.askBee}
                />
                <div className="phone-wrap" ref={phoneRef}>
                  <Phone
                    story={story}
                    storyLang={storyLang}
                    screen={screen}
                    go={setScreen}
                    search={{
                      daniPhotoScanned,
                      onDaniPhotoScanned: () => {
                        setDaniPhotoScanned(true);
                      },
                    }}
                    onHome={() => {
                      setScreen({ app: 'home' });
                    }}
                  />
                </div>
                <EvidenceBoard
                  board={game.board}
                  items={items}
                  story={boardStory}
                  picked={game.picked}
                  editor={game.editor}
                  refusals={game.refusals}
                  boardRef={boardRef}
                  onDrop={game.collect}
                  onPick={game.pick}
                  onRemove={game.remove}
                  onExplain={game.explain}
                />
              </section>
            </CollectContext>
          )}

          {game.solvedLinks && (
            <LinkReveal
              unitId={unit.id}
              stage={stage}
              revealRef={revealRef}
              solvedLinks={game.solvedLinks}
              items={items}
              pairs={story.pairs}
              title={story.end.title}
              closing={story.conclusion.map((line) => (
                <p key={line}>{line}</p>
              ))}
              lang={storyLang}
              xp={game.xp}
              onPlayAgain={rich ? game.playAgain : askToReset}
            />
          )}
        </main>
        {game.unlocked.length > 0 && <UnlockDialog items={game.unlocked} onClose={game.closeUnlocked} />}
        {asking && (
          <ResetDialog
            onConfirm={game.playAgain}
            onClose={() => {
              setAsking(false);
            }}
          />
        )}
      </MotionConfig>
    </LazyMotion>
  );
}
