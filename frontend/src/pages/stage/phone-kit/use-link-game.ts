import type { StageNumber } from '@beesafe/shared';
import { useRef, useState, type RefObject } from 'react';
import { useTranslation } from 'react-i18next';
import type { CasePair, PhoneInvestigationText } from '../../../content/types.ts';
import { useStageProgress } from '../../../hooks/use-stage-progress.ts';
import { useTimeouts } from '../../../hooks/use-timeouts.ts';
import { shuffle } from '../../../lib/shuffle.ts';
import { useBuddyReport } from '../../../queenb/buddy/use-buddy.ts';
import { useSound } from '../../../sound/sound-context.ts';
import { useStageXp } from '../kit/use-stage-xp.ts';
import {
  guidingQuestion,
  hasLink,
  isCaseSolved,
  isLinked,
  pairOf,
  pickCard,
  readBoard,
  withCard,
  withLink,
  withoutCard,
  XP_PER_LINK,
  XP_SOLVED,
  type CaseBoard,
  type CaseLink,
} from './case-board.ts';
import type { CaseItem } from './case-item.ts';
import type { CollectValue } from './collect-context.ts';
import type { LinkEditor } from './ConnectionWorkspace.tsx';
import { useCaseBoard } from './use-case-board.ts';

/* Timing */
const END_SCROLL_DELAY_MS = 300;
const END_MELODY = [523, 659, 784, 1046];

const NO_EDITOR: LinkEditor = { kind: 'none' };

export type LinkPhase = 'brief' | 'game';

/** A true link, with its own question and hint when the story gives them (a unit's phone) */
export type LinkPair = CasePair & { question?: string | undefined; hint?: string | undefined };

export interface LinkGameOptions {
  unitId: string;
  stage: StageNumber;
  items: ReadonlyMap<string, CaseItem>;
  pairs: readonly LinkPair[];
  /** QueenB's guiding questions (guidingQuestion) */
  hints: PhoneInvestigationText['hints'];
  /** The board as the server saved it, read with the story when the investigation starts */
  saved: unknown;
  /** The language of the pairs' texts, when it can differ from the page's */
  lang?: string | undefined;
  /** The end, which comes into view when the case is solved */
  revealRef: RefObject<HTMLElement | null>;
  /** What the page itself resets when the investigation starts, and when it is played again */
  onStart?: () => void;
  onPlayAgain?: () => void;
}

export interface LinkGame {
  phase: LinkPhase;
  xp: number;
  board: CaseBoard;
  picked: readonly string[];
  editor: LinkEditor;
  refusals: number;
  /** The links when the case was solved, which the end lists; null until it is */
  solvedLinks: readonly CaseLink[] | null;
  linkCount: number;
  /** The cards still being worked on: those of a link found have left them */
  activeCount: number;
  collectValue: CollectValue;
  unlocked: ReturnType<typeof useStageProgress>['unlocked'];
  closeUnlocked: () => void;
  start: () => void;
  playAgain: () => void;
  askBee: () => void;
  collect: (id: string) => void;
  remove: (id: string) => void;
  pick: (id: string) => void;
  explain: (option: string) => void;
}

/**
 * The link mode of stage 1, the same in every investigation (the unit "stranger", and any unit's phone in link
 * mode): items go up on the board; two cards picked into the two places of a link, whose link is explained right,
 * make a link. Any LINKS_TO_WIN distinct links solve the case. The board is saved for the next visit. Solving it ends
 * the stage, and links found after that add their XP: the search can go on.
 */
export function useLinkGame({
  unitId,
  stage,
  items,
  pairs,
  hints,
  saved,
  lang,
  revealRef,
  onStart,
  onPlayAgain,
}: LinkGameOptions): LinkGame {
  const { t } = useTranslation();
  const sound = useSound();
  const timeouts = useTimeouts();
  const { xp, add: addXp, reset: resetXp } = useStageXp();
  const { saveXp, unlocked, closeUnlocked } = useStageProgress(unitId, stage);
  const { board, load: loadBoard, change: changeBoard } = useCaseBoard(unitId);
  const report = useBuddyReport();

  const [phase, setPhase] = useState<LinkPhase>('brief');
  /* The cards in the two places of the link being made */
  const [picked, setPicked] = useState<readonly string[]>([]);
  const [editor, setEditor] = useState<LinkEditor>(NO_EDITOR);
  /* Tries refused (no link, a wrong explanation): each shakes the place of the link a little */
  const [refusals, setRefusals] = useState(0);
  const [solvedLinks, setSolvedLinks] = useState<readonly CaseLink[] | null>(null);
  const questionIdRef = useRef(0);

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
    const loaded = readBoard(saved, items, pairs);
    loadBoard(loaded);
    setPicked([]);
    setEditor(NO_EDITOR);
    setRefusals(0);
    onStart?.();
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
    onPlayAgain?.();
    resetXp();
    window.scrollTo({ top: 0 });
  };

  /** QueenB's guiding question, said by the floating bee in her bubble */
  const askBee = () => {
    const asked = guidingQuestion(board, items, { pairs, hints });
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
    const pair = pairOf(first, second, pairs);
    if (!first || !second || !pair) {
      setEditor({ kind: 'status', message: t('phoneInvestigation.board.noLink'), bad: true });
      tone(220, 0.15);
      refuse();
    } else if (hasLink(board, pair, items, pairs)) {
      setEditor({ kind: 'status', message: t('phoneInvestigation.board.alreadyFound') });
    } else {
      setEditor({
        kind: 'question',
        id: ++questionIdRef.current,
        first,
        second,
        options: shuffle([pair.answer, ...pair.wrong]),
        question: pair.question,
        lang,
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
    const pair = pairOf(first, second, pairs);
    /* A card of the question was taken off the board meanwhile */
    if (!pair || !board.cards.includes(first.id) || !board.cards.includes(second.id)) {
      setEditor(NO_EDITOR);
      return;
    }
    /* The same link found meanwhile, with other cards of the same items: it gives no XP twice */
    if (hasLink(board, pair, items, pairs)) {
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

  return {
    phase,
    xp,
    board,
    picked,
    editor,
    refusals,
    solvedLinks,
    linkCount: board.links.length,
    activeCount: board.cards.filter((id) => !isLinked(board, id)).length,
    /* A new value each time the page draws, and that is right: the phone under it draws again with the page anyway,
       and collect reads this render's board */
    collectValue: { items, onBoard: new Set(board.cards), collect },
    unlocked,
    closeUnlocked,
    start,
    playAgain,
    askBee,
    collect,
    remove,
    pick,
    explain,
  };
}
