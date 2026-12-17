import { STAGE_COUNT } from '@beesafe/shared';
import { useSuspenseQuery } from '@tanstack/react-query';
import { domAnimation, LazyMotion, m, MotionConfig } from 'motion/react';
import { useCallback, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { stageStateQuery } from '../../../api/progress.ts';
import { StageHeader } from '../../../components/StageHeader.tsx';
import { useContent } from '../../../content/content.ts';
import { usePageStyles } from '../../../hooks/use-page-styles.ts';
import { useStageProgress } from '../../../hooks/use-stage-progress.ts';
import { useTimeouts } from '../../../hooks/use-timeouts.ts';
import { useLangAttributes } from '../../../i18n/lang-attributes.ts';
import { shuffle } from '../../../lib/shuffle.ts';
import { useBuddyReport } from '../../../queenb/buddy/use-buddy.ts';
import { useSound } from '../../../sound/sound-context.ts';
import { MapLink, NextStageLink } from '../kit/EndLinks.tsx';
import { LevelButtons, type Level } from '../kit/LevelButtons.tsx';
import type { LockKey } from '../kit/lock-keys.ts';
import { QueenBEnding, QueenBOpening } from '../kit/QueenBLines.tsx';
import { stageSheets } from '../kit/stage-sheets.ts';
import { UnlockDialog } from '../kit/UnlockDialog.tsx';
import { useStageXp } from '../kit/use-stage-xp.ts';
import { useTitledToast } from '../kit/use-titled-toast.tsx';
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
  XP_UNLOCK,
  type CaseLink,
} from './case-board.ts';
import { caseItems } from './case-items.ts';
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
const UNLOCKED_DELAY_MS = 400;
const WRONG_CODE_MS = 450;
const END_SCROLL_DELAY_MS = 300;
const END_MELODY = [523, 659, 784, 1046];
const STAR_COUNT = 3;

const NO_EDITOR: LinkEditor = { kind: 'none' };

type Phase = 'brief' | 'game';

/**
 * Stage 1 for the unit "stranger": an investigation in Noa's phone and with the
 * witnesses. Items go up on the board; two cards picked into the two places of a link, whose link is explained
 * right, make a link. Solving the case takes three links, including a warning sign. The board is saved for the
 * next visit. Solving it ends the stage, and links found after that add their XP.
 */
export function PhoneInvestigationPage({ unit, stage }: StagePageProps) {
  const { t } = useTranslation();
  usePageStyles(SHEETS);
  const { data: story, lang: storyLang } = useContent('phoneInvestigation');
  const lang = useLangAttributes(storyLang);
  const sound = useSound();
  const titledToast = useTitledToast();
  const timeouts = useTimeouts();
  const { xp, add: addXp, reset: resetXp } = useStageXp();
  const { saveXp, unlocked, closeUnlocked } = useStageProgress(unit.id, stage);
  const { data: saved } = useSuspenseQuery(stageStateQuery(unit.id, 'case'));
  const { board, load: loadBoard, change: changeBoard } = useCaseBoard(unit.id);
  const report = useBuddyReport();
  const items = useMemo(() => caseItems(story, t), [story, t]);

  const [phase, setPhase] = useState<Phase>('brief');
  const [level, setLevel] = useState<Level>('easy');
  const [screen, setScreen] = useState<Screen>({ app: 'home' });
  const [pin, setPin] = useState('');
  const [wrongCode, setWrongCode] = useState(false);
  const [daniPhotoScanned, setDaniPhotoScanned] = useState(false);
  const [witnessOpen, setWitnessOpen] = useState(false);
  const [witness, setWitness] = useState(0);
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
  const witnessButtonRef = useRef<HTMLButtonElement>(null);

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
    setScreen({ app: level === 'hard' ? 'lock' : 'home' });
    setPin('');
    setWrongCode(false);
    setWitnessOpen(false);
    setSolvedLinks(null);
    resetXp();
    addXp(loaded.links.length * XP_PER_LINK);
    setPhase('game');
    tone(440, 0.1);
    window.scrollTo({ top: 0 });
    if (isCaseSolved(loaded.links, items, story.pairs)) solve(loaded.links);
  };

  /** Empties the board and goes back to the brief */
  const playAgain = () => {
    timeouts.clear();
    changeBoard(() => ({ cards: [], links: [] }));
    setPicked([]);
    setEditor(NO_EDITOR);
    setPhase('brief');
    setLevel('easy');
    setSolvedLinks(null);
    setDaniPhotoScanned(false);
    setWitness(0);
    setWitnessOpen(false);
    resetXp();
    window.scrollTo({ top: 0 });
  };

  /* ---- The phone ---- */

  const go = (next: Screen) => {
    setScreen(next);
  };

  const typeKey = (key: LockKey) => {
    const { code, opened, wrongCode: tryAgain } = story.lockScreen;
    /* The code typed is still being checked */
    if (pin.length === code.length) return;
    const typed = key === '⌫' ? pin.slice(0, -1) : pin + key;
    setPin(typed);
    tone(700, 0.04);
    if (typed.length < code.length) return;
    if (typed === code) {
      sound.melody([600, 800, 1000], 80, (frequency) => {
        tone(frequency, 0.12);
      });
      awardXp(XP_UNLOCK);
      titledToast(t('phoneInvestigation.lock.opened'), opened, true);
      timeouts.after(() => {
        setScreen({ app: 'home' });
      }, UNLOCKED_DELAY_MS);
      return;
    }
    setWrongCode(true);
    tone(200, 0.3, 'sawtooth');
    titledToast(t('phoneInvestigation.lock.wrongCode'), tryAgain);
    timeouts.after(() => {
      setWrongCode(false);
      setPin('');
    }, WRONG_CODE_MS);
  };

  const goHome = () => {
    setWitnessOpen(false);
    if (screen.app !== 'lock') setScreen({ app: 'home' });
  };

  /* Focus inside the witnesses goes back to the button that opened them, as the panel hides */
  const closeWitnesses = useCallback(() => {
    const focused = document.activeElement;
    if (focused instanceof HTMLElement && focused.closest('#witnessPanel')) witnessButtonRef.current?.focus();
    setWitnessOpen(false);
  }, []);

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
    if (!solvedLinks && isCaseSolved(next.links, items, story.pairs)) solve(next.links);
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
            <m.section className="brief box" id="brief" {...APPEAR}>
              <QueenBOpening unit={unit} stage={stage} />
              <span className="tag" {...lang}>
                {story.brief.tag}
              </span>
              <h2 {...lang}>{story.brief.title}</h2>
              <div className="opening-message" {...lang}>
                <strong>{story.brief.messageFrom}</strong>
                {story.brief.message.map((line) => (
                  <p key={line}>{line}</p>
                ))}
              </div>
              <div className="file" {...lang}>
                {story.brief.file.map(({ label, text }) => (
                  <div key={label}>
                    <b>{label}</b>
                    <span>{text}</span>
                  </div>
                ))}
              </div>
              <div className="mission">
                <h3>{t('phoneInvestigation.brief.mission')}</h3>
                <ol {...lang}>
                  {story.brief.steps.map((step) => (
                    <li key={step}>{step}</li>
                  ))}
                </ol>
                <p {...lang}>
                  <strong>{story.brief.goal}</strong>
                </p>
                {story.brief.notes.map((note) => (
                  <p key={note} {...lang}>
                    {note}
                  </p>
                ))}
                <strong {...lang}>{story.brief.ready}</strong>
              </div>
              <LevelButtons
                level={level}
                onChange={(picked) => {
                  setLevel(picked);
                  tone(600, 0.06);
                }}
                hints={{ easy: t('phoneInvestigation.brief.easy'), hard: t('phoneInvestigation.brief.hard') }}
              />
              <button type="button" className="btn" id="startBtn" onClick={start}>
                {t('phoneInvestigation.brief.start')}
              </button>
            </m.section>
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
                    <button
                      ref={witnessButtonRef}
                      type="button"
                      className="btn"
                      id="witnessBtn"
                      onClick={() => {
                        setWitnessOpen(true);
                      }}
                    >
                      {t('phoneInvestigation.witness.title')}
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
                    lock={{ pin, wrong: wrongCode, onKey: typeKey }}
                    search={{
                      daniPhotoScanned,
                      onDaniPhotoScanned: () => {
                        setDaniPhotoScanned(true);
                      },
                    }}
                    witnesses={{ open: witnessOpen, witness, onWitness: setWitness, onClose: closeWitnesses }}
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
                  needsWarningSign={!solvedLinks && linkCount >= LINKS_TO_WIN}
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
                <p>{story.conclusion}</p>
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
