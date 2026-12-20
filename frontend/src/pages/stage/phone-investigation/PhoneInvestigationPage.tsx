import { STAGE_COUNT, type PhoneCase } from '@beesafe/shared';
import { useSuspenseQuery } from '@tanstack/react-query';
import { domAnimation, LazyMotion, m, MotionConfig } from 'motion/react';
import { useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { stageStateQuery } from '../../../api/progress.ts';
import { StageHeader } from '../../../components/StageHeader.tsx';
import { phoneViewLang, viewOfCase } from '../../../content/phone-view/case-view.ts';
import { usePageStyles } from '../../../hooks/use-page-styles.ts';
import { useStageProgress } from '../../../hooks/use-stage-progress.ts';
import { useTimeouts } from '../../../hooks/use-timeouts.ts';
import { useLangAttributes } from '../../../i18n/lang-attributes.ts';
import { PSEUDO_LANG } from '../../../i18n/languages.ts';
import { pseudoLocalize } from '../../../i18n/pseudo.ts';
import { shuffle } from '../../../lib/shuffle.ts';
import { useBuddyReport } from '../../../queenb/buddy/use-buddy.ts';
import { useSound } from '../../../sound/sound-context.ts';
import { MapLink, NextStageLink } from '../kit/EndLinks.tsx';
import { QueenBEnding } from '../kit/QueenBLines.tsx';
import { stageSheets } from '../kit/stage-sheets.ts';
import { UnlockDialog } from '../kit/UnlockDialog.tsx';
import { useStageXp } from '../kit/use-stage-xp.ts';
import type { StagePageProps } from '../stage-page-props.ts';
import {
  guidingQuestion,
  hasLink,
  isCaseSolved,
  isLinked,
  LINKS_TO_WIN,
  linkPair,
  pairOf,
  pickCard,
  readBoard,
  withCard,
  withLink,
  withoutCard,
  XP_PER_LINK,
  XP_SOLVED,
  type CaseLink,
} from './case-board.ts';
import { caseItems } from './case-items.ts';
import { Brief } from './Brief.tsx';
import { CollectContext, type CollectValue, type Screen } from './collect-context.ts';
import type { LinkEditor } from './ConnectionWorkspace.tsx';
import { EvidenceBoard } from './EvidenceBoard.tsx';
import { HoneyBurst, HoneycombProgress } from './Honeycomb.tsx';
import { APPEAR, BUMP } from './motion.ts';
import { Phone } from './Phone.tsx';
import page from './phone-investigation.css?inline';
import { useCaseBoard } from './use-case-board.ts';

const SHEETS = stageSheets(page);

/* Timing */
const END_SCROLL_DELAY_MS = 300;
const END_MELODY = [523, 659, 784, 1046];
const STAR_COUNT = 3;

const NO_EDITOR: LinkEditor = { kind: 'none' };

type Phase = 'brief' | 'game';

/**
 * Stage 1 for the unit "stranger": an investigation in Noa's phone, open from the start. Items go up on the board; two cards picked into the two places of a link, whose link is explained
 * right, make a link. Any three links solve the case. The board is saved for the
 * next visit. Solving it ends the stage, and links found after that add their XP.
 */
export function PhoneInvestigationPage({ unit, stage, phoneCase }: StagePageProps) {
  if (!phoneCase) throw new Error(`The unit "${unit.id}" has no phone case, so stage 1 cannot be played`);
  return <PhoneInvestigation unit={unit} stage={stage} phoneCase={phoneCase} />;
}

function PhoneInvestigation({ unit, stage, phoneCase }: StagePageProps & { phoneCase: PhoneCase }) {
  const { t, i18n } = useTranslation();
  usePageStyles(SHEETS);
  /* The unit's own case, in the language the unit comes in: it changes with the unit, and not with the interface. In the
     test language, as every ready-made content is, it is made pseudo whole */
  const pseudo = i18n.resolvedLanguage === PSEUDO_LANG;
  const story = useMemo(() => {
    const view = viewOfCase(phoneCase, unit.lang);
    return pseudo ? pseudoLocalize(view) : view;
  }, [phoneCase, unit.lang, pseudo]);
  const storyLang = pseudo ? PSEUDO_LANG : phoneViewLang(unit.lang);
  const lang = useLangAttributes(storyLang);
  const sound = useSound();
  const timeouts = useTimeouts();
  const { xp, add: addXp, reset: resetXp } = useStageXp();
  const { saveXp, unlocked, closeUnlocked } = useStageProgress(unit.id, stage);
  const { data: saved } = useSuspenseQuery(stageStateQuery(unit.id, 'case'));
  const { board, load: loadBoard, change: changeBoard } = useCaseBoard(unit.id);
  const report = useBuddyReport();
  const items = useMemo(() => caseItems(story, t), [story, t]);

  const [phase, setPhase] = useState<Phase>('brief');
  const [screen, setScreen] = useState<Screen>({ app: 'home' });
  const [scannedPhotos, setScannedPhotos] = useState<ReadonlySet<string>>(() => new Set());
  /* The cards in the two places of the link being made */
  const [picked, setPicked] = useState<readonly string[]>([]);
  const [editor, setEditor] = useState<LinkEditor>(NO_EDITOR);
  /* Tries refused (no link, a wrong explanation): each shakes the place of the link a little */
  const [refusals, setRefusals] = useState(0);
  /* The links when the case was solved, which the end lists; null until it is */
  const [solvedLinks, setSolvedLinks] = useState<readonly CaseLink[] | null>(null);
  const questionIdRef = useRef(0);
  const boardRef = useRef<HTMLElement>(null);
  const phoneRef = useRef<HTMLDivElement>(null);
  const revealRef = useRef<HTMLElement>(null);

  const tone = (frequency: number, seconds: number, type?: OscillatorType) => {
    sound.chirp(frequency, seconds, type);
  };

  /** A try that is refused: a gentle shake, and the floating QueenB hears of it (after two, she gives a hint) */
  const refuse = () => {
    setRefusals((count) => count + 1);
    report({ type: 'wrong' });
  };

  /** Adds XP; once the case is solved, each addition is saved too */
  const awardXp = (amount: number) => {
    const total = addXp(amount);
    if (solvedLinks) saveXp(total);
  };

  const solve = (links: readonly CaseLink[]) => {
    setSolvedLinks(links);
    saveXp(addXp(XP_SOLVED));
    sound.melody(END_MELODY, 130, (frequency) => {
      tone(frequency, 0.25);
    });
    timeouts.after(() => {
      revealRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, END_SCROLL_DELAY_MS);
  };

  /** Opens the phone with the board as it was saved; a board already solved ends the stage again */
  const start = () => {
    timeouts.clear();
    const loaded = readBoard(saved?.value, items, story.pairs);
    loadBoard(loaded);
    setPicked([]);
    setEditor(NO_EDITOR);
    setRefusals(0);
    setScreen({ app: 'home' });
    setSolvedLinks(null);
    resetXp();
    addXp(loaded.links.length * XP_PER_LINK);
    setPhase('game');
    tone(440, 0.1);
    window.scrollTo({ top: 0 });
    if (isCaseSolved(loaded.links)) solve(loaded.links);
  };

  /** Empties the board and goes back to the brief */
  const playAgain = () => {
    timeouts.clear();
    changeBoard(() => ({ cards: [], links: [] }));
    setPicked([]);
    setEditor(NO_EDITOR);
    setPhase('brief');
    setSolvedLinks(null);
    setScannedPhotos(new Set());
    resetXp();
    window.scrollTo({ top: 0 });
  };

  /* ---- The phone ---- */

  const go = (next: Screen) => {
    setScreen(next);
  };

  const goHome = () => {
    setScreen({ app: 'home' });
  };

  /* ---- The board ---- */

  /** QueenB's guiding question, said by the floating bee in her bubble */
  const askBee = () => {
    const asked = guidingQuestion(board, items, story);
    report({ type: 'say', text: asked, expression: 'think' });
  };

  const collect = (id: string) => {
    if (!items.has(id)) return;
    changeBoard((current) => withCard(current, id));
  };

  /** Takes a card off the board, and out of its place in the link being made; a card in a link stays */
  const remove = (id: string) => {
    if (isLinked(board, id)) return;
    setPicked((current) => current.filter((card) => card !== id));
    if (editor.kind === 'question' && (editor.first.id === id || editor.second.id === id))
      setEditor(NO_EDITOR);
    changeBoard((current) => withoutCard(current, id));
  };

  const tryToLink = (firstId: string, secondId: string) => {
    const first = items.get(firstId);
    const second = items.get(secondId);
    const pair = pairOf(first, second, story.pairs);
    if (!first || !second || !pair) {
      setEditor({ kind: 'status', message: t('phoneInvestigation.board.noLink'), bad: true });
      tone(220, 0.15);
      refuse();
    } else if (hasLink(board, pair, items, story.pairs)) {
      setEditor({ kind: 'status', message: t('phoneInvestigation.board.alreadyFound') });
    } else {
      setEditor({
        kind: 'question',
        id: ++questionIdRef.current,
        first,
        second,
        options: shuffle([pair.answer, ...pair.wrong]),
        wrong: false,
      });
    }
  };

  /**
   * A card picked takes a place of the link being made, or leaves it when it is picked again; with both places
   * taken, the two cards are tried as a link (pickCard)
   */
  const pick = (id: string) => {
    const { picked: next, next: step } = pickCard(picked, id);
    setPicked(next);
    tone(step === 'cancelled' ? 520 : 640, 0.05);
    if (step === 'try') tryToLink(next[0], next[1]);
    else setEditor({ kind: 'status', message: t(`phoneInvestigation.board.${step}`) });
  };

  const explain = (option: string) => {
    if (editor.kind !== 'question') return;
    const { first, second } = editor;
    const pair = pairOf(first, second, story.pairs);
    /* A card of the question was taken off the board meanwhile */
    if (!pair || !board.cards.includes(first.id) || !board.cards.includes(second.id)) {
      setEditor(NO_EDITOR);
      return;
    }
    /* The same link found meanwhile, with other cards of the same items: it gives no XP twice */
    if (hasLink(board, pair, items, story.pairs)) {
      setPicked([]);
      setEditor({ kind: 'status', message: t('phoneInvestigation.board.alreadyFound') });
      return;
    }
    if (option !== pair.answer) {
      setEditor({ ...editor, wrong: true });
      refuse();
      return;
    }
    const next = changeBoard((current) => withLink(current, { a: first.id, b: second.id }));
    awardXp(XP_PER_LINK);
    setPicked([]);
    setEditor({
      kind: 'linked',
      id: editor.id,
      message: t('phoneInvestigation.board.wellDone', { answer: pair.answer }),
      first,
      second,
      xp: XP_PER_LINK,
    });
    tone(880, 0.2);
    report({ type: 'right' });
    if (!solvedLinks && isCaseSolved(next.links)) solve(next.links);
  };

  /* A new value each time the page draws, and that is right: the phone under it draws again with the page anyway,
     and collect reads this render's board */
  // eslint-disable-next-line @eslint-react/no-unstable-context-value -- see above
  const collectValue: CollectValue = { items, onBoard: new Set(board.cards), collect };

  const linkCount = board.links.length;
  /* The cards still being worked on: those of a link found have left them */
  const activeCount = board.cards.filter((id) => !isLinked(board, id)).length;

  return (
    /* Motion's smaller set of features (no layout or drag), loaded with the page; with less motion, only fades */
    <LazyMotion features={domAnimation} strict>
      <MotionConfig reducedMotion="user">
        <title>{t('phoneInvestigation.pageTitle')}</title>
        <StageHeader unit={unit} stage={stage} xp={xp} />
        <main className="stage" id="stage">
          {phase === 'brief' && (
            <Brief stage={stage} story={story} storyLang={storyLang} needed={LINKS_TO_WIN} onStart={start} />
          )}

          {phase === 'game' && (
            <CollectContext value={collectValue}>
              <section className="game on" id="game" aria-label={t('phoneInvestigation.game.label')}>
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
                    <button type="button" className="btn btn-hint" id="hintBtn" onClick={askBee}>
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
                <div className="phone-wrap" ref={phoneRef}>
                  <Phone
                    story={story}
                    storyLang={storyLang}
                    screen={screen}
                    go={go}
                    search={{
                      scanned: scannedPhotos,
                      onScanned: (photo) => {
                        setScannedPhotos((before) => new Set(before).add(photo));
                      },
                    }}
                    onHome={goHome}
                  />
                </div>
                <EvidenceBoard
                  board={board}
                  items={items}
                  story={story}
                  picked={picked}
                  editor={editor}
                  refusals={refusals}
                  boardRef={boardRef}
                  onDrop={collect}
                  onPick={pick}
                  onRemove={remove}
                  onExplain={explain}
                />
              </section>
            </CollectContext>
          )}

          {solvedLinks && (
            <m.section className="reveal box on" id="reveal" ref={revealRef} {...APPEAR}>
              <QueenBEnding stars={STAR_COUNT} />
              <span className="demo">{t('stage.completed', { n: stage, total: STAGE_COUNT })}</span>
              <span className="reveal-comb">
                <HoneyBurst />
                <HoneycombProgress found={LINKS_TO_WIN} total={LINKS_TO_WIN} />
              </span>
              <h2 {...lang}>{story.end.title}</h2>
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
              <div className="findings" id="findings" {...lang}>
                {solvedLinks.map((link) => (
                  <p key={`${link.a}+${link.b}`}>✓ {linkPair(link, items, story.pairs)?.answer}</p>
                ))}
                {story.conclusion.map((line) => (
                  <p key={line}>{line}</p>
                ))}
              </div>
              <div className="done">
                <span className="xp" id="xpEnd" dir="ltr">
                  {t('common.xp', { xp })}
                </span>
                <button type="button" className="btn alt" id="againBtn" onClick={playAgain}>
                  {t('stage.playAgain')}
                </button>
                <NextStageLink unitId={unit.id} stage={stage} />
                <span className="saved-note">{t('stage.saved')}</span>
                <MapLink />
              </div>
            </m.section>
          )}
        </main>
        {unlocked.length > 0 && <UnlockDialog items={unlocked} onClose={closeUnlocked} />}
      </MotionConfig>
    </LazyMotion>
  );
}
