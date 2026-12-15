import { STAGE_COUNT } from '@beesafe/shared';
import { useSuspenseQuery } from '@tanstack/react-query';
import { useCallback, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { stageStateQuery } from '../../../api/progress.ts';
import { StageHeader } from '../../../components/StageHeader.tsx';
import { useContent } from '../../../content/content.ts';
import { throwConfetti } from '../../../effects/confetti.ts';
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
  isLinked,
  LINKS_TO_WIN,
  linkPair,
  pairOf,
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
import { EvidenceBoard, type LinkEditor } from './EvidenceBoard.tsx';
import { Phone } from './Phone.tsx';
import page from './phone-investigation.css?inline';
import { useCaseBoard } from './use-case-board.ts';

const SHEETS = stageSheets(page);

/* Timing, as the old page had it */
const UNLOCKED_DELAY_MS = 400;
const WRONG_CODE_MS = 450;
const END_SCROLL_DELAY_MS = 300;
const END_MELODY = [523, 659, 784, 1046];
const STAR_COUNT = 3;

const NO_EDITOR: LinkEditor = { kind: 'none' };

type Phase = 'brief' | 'game';

/**
 * Stage 1 for the unit "stranger" (legacy/pages/student/stage-1.html): an investigation in Noa's phone and with the
 * witnesses. Items go up on the board, and two cards whose link is explained right make a link; three links solve
 * the case. The board is saved for the player in the unit, so it is there the next time; solving it ends the stage,
 * and links found after that add their XP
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
  const [seenDaniProfile, setSeenDaniProfile] = useState(false);
  const [daniPhotoScanned, setDaniPhotoScanned] = useState(false);
  const [witnessOpen, setWitnessOpen] = useState(false);
  const [witness, setWitness] = useState(0);
  const [pending, setPending] = useState<string | null>(null);
  const [editor, setEditor] = useState<LinkEditor>(NO_EDITOR);
  /* QueenB's last question; until she is asked, the board's own line */
  const [question, setQuestion] = useState<string | null>(null);
  /* The links when the case was solved, which the end lists; null until it is */
  const [solvedLinks, setSolvedLinks] = useState<readonly CaseLink[] | null>(null);
  const questionIdRef = useRef(0);
  const boardRef = useRef<HTMLElement>(null);
  const revealRef = useRef<HTMLElement>(null);
  const witnessButtonRef = useRef<HTMLButtonElement>(null);

  const tone = (frequency: number, seconds: number, type?: OscillatorType) => {
    sound.chirp(frequency, seconds, type);
  };

  /** Adds XP; once the case is solved, each addition is saved too, as on the old page */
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
    throwConfetti();
    timeouts.after(() => {
      revealRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, END_SCROLL_DELAY_MS);
  };

  /** Opens the phone with the board as it was saved; a board already solved ends the stage again */
  const start = () => {
    timeouts.clear();
    const loaded = readBoard(saved?.value, items, story.pairs);
    loadBoard(loaded);
    setPending(null);
    setEditor(NO_EDITOR);
    setQuestion(null);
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
    if (loaded.links.length >= LINKS_TO_WIN) solve(loaded.links);
  };

  /** Empties the board and goes back to the brief, as the old page did by reloading */
  const playAgain = () => {
    timeouts.clear();
    changeBoard(() => ({ cards: [], links: [] }));
    setPhase('brief');
    setLevel('easy');
    setSolvedLinks(null);
    setSeenDaniProfile(false);
    setDaniPhotoScanned(false);
    setWitness(0);
    setWitnessOpen(false);
    resetXp();
    window.scrollTo({ top: 0 });
  };

  /* ---- The phone ---- */

  const go = (next: Screen) => {
    if (next.app === 'pixo' && next.arg === 'dani') setSeenDaniProfile(true);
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

  /** QueenB's guiding question, in the board and in the bee's bubble (askBee in the old page) */
  const askBee = () => {
    const asked = guidingQuestion(board, items, story);
    setQuestion(asked);
    report({ type: 'say', text: asked, expression: 'think' });
  };

  const collect = (id: string) => {
    if (items.has(id)) changeBoard((current) => withCard(current, id));
  };

  const remove = (id: string) => {
    if (isLinked(board, id)) return;
    setPending(null);
    changeBoard((current) => withoutCard(current, id));
  };

  const tryToLink = (firstId: string, secondId: string) => {
    const first = items.get(firstId);
    const second = items.get(secondId);
    const pair = pairOf(first, second, story.pairs);
    if (!first || !second || !pair) {
      setEditor({ kind: 'status', message: t('phoneInvestigation.board.noLink'), bad: true });
      tone(220, 0.15);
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

  /** The first card picked waits for a second; the same card again cancels; two cards are tried as a link */
  const pick = (id: string) => {
    const first = pending;
    setPending(first ? null : id);
    if (!first) setEditor({ kind: 'status', message: t('phoneInvestigation.board.pickSecond') });
    else if (first === id) setEditor({ kind: 'status', message: t('phoneInvestigation.board.cancelled') });
    else tryToLink(first, id);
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
    if (option !== pair.answer) {
      setEditor({ ...editor, wrong: true });
      return;
    }
    const next = changeBoard((current) => withLink(current, { a: first.id, b: second.id }));
    awardXp(XP_PER_LINK);
    setEditor({ kind: 'status', message: t('phoneInvestigation.board.wellDone', { answer: pair.answer }) });
    tone(880, 0.2);
    if (!solvedLinks && next.links.length >= LINKS_TO_WIN) solve(next.links);
  };

  /* A new value each time the page draws, and that is right: the phone under it draws again with the page anyway,
     and collect reads this render's board */
  // eslint-disable-next-line @eslint-react/no-unstable-context-value -- see above
  const collectValue: CollectValue = { items, onBoard: new Set(board.cards), collect };

  const linkCount = board.links.length;

  return (
    <>
      <title>{t('phoneInvestigation.pageTitle')}</title>
      <StageHeader unit={unit} stage={stage} xp={xp} />
      <main className="stage" id="stage">
        {phase === 'brief' && (
          <section className="brief box" id="brief">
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
          </section>
        )}

        {phase === 'game' && (
          <CollectContext value={collectValue}>
            <section className="game on" id="game" aria-label={t('phoneInvestigation.game.label')}>
              <div className="hud">
                <span className="count">
                  <span id="linkCount">
                    {/* After the case is solved the search can go on, and then "5/3" would be wrong */}
                    {linkCount > LINKS_TO_WIN
                      ? t('phoneInvestigation.board.links', { count: linkCount })
                      : t('phoneInvestigation.board.linksOf', { found: linkCount, total: LINKS_TO_WIN })}
                  </span>
                  <span className="dots" id="linkDots">
                    {Array.from({ length: LINKS_TO_WIN }, (_, i) => (
                      // The dots are the places of the links needed
                      <i key={i} className={i < linkCount ? 'on' : undefined} />
                    ))}
                  </span>
                </span>
                <button type="button" className="btn btn-hint" id="hintBtn" onClick={askBee}>
                  {t('phoneInvestigation.game.hint')}
                </button>
                <button
                  type="button"
                  className="btn btn-board"
                  id="boardBtn"
                  onClick={() => {
                    boardRef.current?.scrollIntoView({ block: 'nearest' });
                  }}
                >
                  {t('phoneInvestigation.game.board')}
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
              </div>
              <Phone
                story={story}
                storyLang={storyLang}
                screen={screen}
                go={go}
                lock={{ pin, wrong: wrongCode, onKey: typeKey }}
                search={{
                  seenDaniProfile,
                  daniPhotoScanned,
                  onDaniPhotoScanned: () => {
                    setDaniPhotoScanned(true);
                  },
                }}
                witnesses={{ open: witnessOpen, witness, onWitness: setWitness, onClose: closeWitnesses }}
                onHome={goHome}
              />
              <EvidenceBoard
                board={board}
                items={items}
                pairs={story.pairs}
                pictures={story}
                pending={pending}
                editor={editor}
                question={question ?? t('phoneInvestigation.board.beeQuestion')}
                boardRef={boardRef}
                onAsk={askBee}
                onDrop={collect}
                onPick={pick}
                onRemove={remove}
                onExplain={explain}
              />
            </section>
          </CollectContext>
        )}

        {solvedLinks && (
          <section className="reveal box on" id="reveal" ref={revealRef}>
            <QueenBEnding stars={STAR_COUNT} />
            <span className="demo">{t('stage.completed', { n: stage, total: STAGE_COUNT })}</span>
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
          </section>
        )}
      </main>
      {unlocked.length > 0 && <UnlockDialog items={unlocked} onClose={closeUnlocked} />}
    </>
  );
}
