/* The run of the time machine, as an async loop that Shira's game had (PR #5), in a hook: QueenB's plea → the tour →
   three screens of messages, where the player stops the signs → why send them back → the replay in the new past →
   thanks. The page draws what the hook says (the phase, the view, the guide's line) and reports the buttons */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type {
  TimeMachineLevel,
  TimeMachineMessage,
  TimeMachineStory,
  WarningMessage,
} from '../../../content/types.ts';
import { useStopWords } from './use-stop-words.ts';
import { emptyView, type BubbleState, type FeedItem, type ScreenView } from './scene/view.ts';
import {
  clockOf,
  isSign,
  judgeStop,
  MISSED_DWELL_MS,
  resultOf,
  signsOf,
  type TimeMachineResult,
} from './time-machine.ts';

/** What happened, for a sound: the page decides what each one sounds like */
export type TimeMachineCue = 'message' | 'caught' | 'wrong' | 'day' | 'rewind' | 'missed' | 'reply';

export type Phase = 'brief' | 'plea' | 'tour' | 'play' | 'whyBack' | 'send' | 'replay' | 'thanks' | 'end';

/** How long a caught sign is explained, with the time stopped */
const EXPLAIN_MS = 2000;
const STAMP_MS = 900;
const WRONG_STOP_MS = 500;
/* The pauses of the show, in ms */
const DAY_CARD_MS = 1500;
const AFTER_CARD_MS = 500;
const AFTER_LEVEL_MS = 1400;
const REWIND_MS = 900;
const SHOW_MISSED_MS = 2600;
const BETWEEN_LEVELS_MS = 400;
const TO_WEEK_START_MS = 1200;
const REPLAY_REWIND_MS = 1600;
const REPLAY_DAY_CARD_MS = 900;
const REPLAY_SIGN_MS = 350;
const REPLAY_ANSWER_MS = 950;
const REPLAY_LEVEL_MS = 300;
const AFTER_REPLAY_MS = 2600;
const POLL_MS = 80;
/** The time before the first day, when QueenB asks for help (23:50) */
const PLEA_MINUTES = 23 * 60 + 50;
const BEFORE_FIRST_MESSAGE_MINUTES = 30;

/** Thrown into a waiting run when a newer run (or leaving the page) replaces it */
class CancelledRun extends Error {}

export interface TimeMachineOptions {
  levels: readonly TimeMachineLevel[];
  story: TimeMachineStory;
  /** A sign was caught, for the XP in the header */
  onCatch: () => void;
  /** The thanks are read: the game is over */
  onEnd: (result: TimeMachineResult, caught: ReadonlySet<string>) => void;
  /** "יום ראשון" for day 1 */
  dayName: (day: number) => string;
  /** How many steps the tour has */
  tourLength: number;
  /** What the microphone listens for: the language, and the words that stop the time */
  speech: { lang: string; words: readonly string[] };
  /** Something happened that has a sound */
  cue?: (what: TimeMachineCue) => void;
}

export function useTimeMachine({
  levels,
  story,
  onCatch,
  onEnd,
  dayName,
  tourLength,
  speech,
  cue,
}: TimeMachineOptions) {
  const { t } = useTranslation();
  const signs = useMemo(() => signsOf(levels), [levels]);
  const firstDay = levels[0]?.day ?? 1;
  const firstMinute = levels[0]?.min ?? 0;

  const [phase, setPhase] = useState<Phase>('brief');
  const [view, setView] = useState<ScreenView>(() => ({
    ...emptyView,
    clock: `${dayName(firstDay)} · ${clockOf(firstMinute - BEFORE_FIRST_MESSAGE_MINUTES)}`,
  }));
  const [guide, setGuide] = useState(() => t('timeMachine.guide.waiting'));
  const [tourStep, setTourStep] = useState(0);
  const [caughtCount, setCaughtCount] = useState(0);
  /* Which of the levels (days) is on the screen: -1 before the first and after the last, for the dial and the tape */
  const [dayIndex, setDayIndex] = useState(-1);
  /* What is on the screen now, for a screen reader: the canvas has no text of its own */
  const [onScreen, setOnScreen] = useState('');

  /* A new run cancels the old one: every wait checks the run's number */
  const runRef = useRef(0);
  const viewRef = useRef<ScreenView>(view);
  const feedRef = useRef<readonly FeedItem[]>([]);
  const nextIdRef = useRef(1);
  const caughtRef = useRef(new Set<string>());
  const wrongStopsRef = useRef(0);
  const pausedRef = useRef(false);
  /* When the clock was stopped, if it stands now, and how long it has stood in all */
  const heldAtRef = useRef<number | null>(null);
  const heldMsRef = useRef(0);
  const currentRef = useRef<{ msg: TimeMachineMessage; id: number } | null>(null);
  const lateRef = useRef<{ msg: WarningMessage; id: number; leftAt: number } | null>(null);
  const advanceRef = useRef<(() => void) | null>(null);
  /* Read when it is needed, so a run that started earlier plays the page's sounds of now */
  const cueRef = useRef(cue);
  useEffect(() => {
    cueRef.current = cue;
  }, [cue]);
  const sound = useCallback((what: TimeMachineCue) => {
    cueRef.current?.(what);
  }, []);

  const show = useCallback((patch: Partial<ScreenView>) => {
    viewRef.current = { ...viewRef.current, ...patch };
    setView(viewRef.current);
  }, []);
  const setFeed = useCallback(
    (items: readonly FeedItem[]) => {
      feedRef.current = items;
      show({ feed: items });
    },
    [show],
  );
  const push = useCallback(
    (msg: TimeMachineMessage, state: BubbleState, mine = false) => {
      const item: FeedItem = { id: nextIdRef.current++, msg, state, mine };
      setFeed([...feedRef.current, item]);
      return item.id;
    },
    [setFeed],
  );
  const mark = useCallback(
    (id: number, state: BubbleState) => {
      setFeed(feedRef.current.map((item) => (item.id === id ? { ...item, state } : item)));
    },
    [setFeed],
  );
  const stamp = useCallback(
    (text: string) => {
      show({ stamp: { text, id: nextIdRef.current++ } });
      setTimeout(() => {
        show({ stamp: null });
      }, STAMP_MS);
    },
    [show],
  );

  /* The game's clock: it stands while "how to play" is open, and goes on from the same moment */
  const now = useCallback(() => (heldAtRef.current ?? Date.now()) - heldMsRef.current, []);
  const hold = useCallback((on: boolean) => {
    if (on) heldAtRef.current ??= Date.now();
    else if (heldAtRef.current !== null) {
      heldMsRef.current += Date.now() - heldAtRef.current;
      heldAtRef.current = null;
    }
  }, []);

  /* Waits `ms` of the game's clock */
  const sleep = useCallback(
    (ms: number) => {
      const id = runRef.current;
      const until = now() + ms;
      return new Promise<void>((resolve, reject) => {
        const check = () => {
          const left = until - now();
          if (runRef.current !== id) reject(new CancelledRun());
          else if (left <= 0 && heldAtRef.current === null) resolve();
          else setTimeout(check, heldAtRef.current === null ? left : POLL_MS);
        };
        setTimeout(check, ms);
      });
    },
    [now],
  );
  /* Waits for the player's button: the plea, each step of the tour, why send them back, send, thanks */
  const waitForClick = useCallback(
    () =>
      new Promise<void>((resolve) => {
        advanceRef.current = resolve;
      }),
    [],
  );
  const next = useCallback(() => {
    const resolve = advanceRef.current;
    advanceRef.current = null;
    resolve?.();
  }, []);

  /* Read again each time: a stop in the middle of a wait changes it */
  const isPaused = () => pausedRef.current;

  /* The hand button, the space key or "עצור!": what it means is in judgeStop */
  const stop = useCallback(() => {
    if (pausedRef.current || heldAtRef.current !== null) return;
    const verdict = judgeStop({
      current: currentRef.current?.msg ?? null,
      late: lateRef.current && { msg: lateRef.current.msg, leftAt: lateRef.current.leftAt },
      caught: caughtRef.current,
      now: now(),
    });
    if (verdict.kind === 'caught') {
      const live = currentRef.current;
      const id = live?.msg === verdict.sign ? live.id : lateRef.current?.id;
      if (lateRef.current?.msg === verdict.sign) lateRef.current = null;
      caughtRef.current.add(verdict.sign.f);
      setCaughtCount(caughtRef.current.size);
      onCatch();
      sound('caught');
      pausedRef.current = true;
      if (id !== undefined) mark(id, 'caught');
      stamp(t('timeMachine.story.stampCaught'));
      setGuide(t('timeMachine.guide.praise', { why: verdict.sign.why }));
      sleep(EXPLAIN_MS).then(
        () => {
          pausedRef.current = false;
        },
        () => {
          /* A newer run has set its own pause */
        },
      );
    } else if (verdict.kind === 'normal' && currentRef.current) {
      wrongStopsRef.current++;
      sound('wrong');
      const { id } = currentRef.current;
      mark(id, 'nope');
      setTimeout(() => {
        if (feedRef.current.find((item) => item.id === id)?.state === 'nope') mark(id, 'live');
      }, WRONG_STOP_MS);
      setGuide(
        verdict.msg.f === undefined && verdict.msg.dwhy
          ? verdict.msg.dwhy
          : t('timeMachine.guide.normalMessage'),
      );
    }
  }, [mark, now, onCatch, sleep, sound, stamp, t]);

  const mic = useStopWords(speech.lang, speech.words, stop);

  /* One message on the screen for its time. The time stands while a caught sign is explained */
  const showMessage = useCallback(
    async (msg: TimeMachineMessage, dwell: number) => {
      while (isPaused()) await sleep(POLL_MS);
      const id = push(msg, 'live');
      sound('message');
      currentRef.current = { msg, id };
      setOnScreen(msg.from ? `${msg.from}: ${msg.t}` : msg.t);
      const startedAt = now();
      while (now() - startedAt < dwell || isPaused()) await sleep(POLL_MS);
      currentRef.current = null;
      setOnScreen('');
      return id;
    },
    [now, push, sleep, sound],
  );

  const levelView = useCallback(
    (level: TimeMachineLevel): Partial<ScreenView> => ({
      mode: level.type,
      title: level.name,
      sub: level.sub,
      clock: `${dayName(level.day)} · ${clockOf(level.min)}`,
      feed: [],
      alerts: [],
    }),
    [dayName],
  );

  const playLevel = useCallback(
    async (level: TimeMachineLevel) => {
      setDayIndex(levels.indexOf(level));
      sound('day');
      show({ dayCard: { clock: clockOf(level.min), day: dayName(level.day), id: nextIdRef.current++ } });
      await sleep(DAY_CARD_MS);
      show({ dayCard: null, ...levelView(level) });
      feedRef.current = [];
      await sleep(AFTER_CARD_MS);
      for (const msg of level.msgs) {
        const id = await showMessage(msg, level.dwell);
        const state = feedRef.current.find((item) => item.id === id)?.state;
        if (isSign(msg) && !caughtRef.current.has(msg.f)) {
          mark(id, 'flag');
          lateRef.current = { msg, id, leftAt: now() };
        } else if (state === 'live') mark(id, 'plain');
      }
      await sleep(AFTER_LEVEL_MS);
      lateRef.current = null;
      /* The signs that were missed come back slowly: one more chance to see them */
      const missed = level.msgs.filter(
        (msg): msg is WarningMessage => isSign(msg) && !caughtRef.current.has(msg.f),
      );
      if (missed.length) {
        setGuide(t('timeMachine.guide.missed', { count: missed.length }));
        show({ rewinding: true });
        sound('rewind');
        await sleep(REWIND_MS);
        show({ rewinding: false });
        for (const msg of missed) {
          const id = await showMessage(msg, MISSED_DWELL_MS);
          mark(id, 'caught');
          sound('missed');
          setGuide(t('timeMachine.guide.theSignWas', { label: msg.label, why: msg.why }));
          await sleep(SHOW_MISSED_MS);
        }
      }
      await sleep(BETWEEN_LEVELS_MS);
    },
    [dayName, levelView, levels, mark, now, show, showMessage, sleep, sound, t],
  );

  /* The new past: for each sign, QueenB answers it herself */
  const replay = useCallback(async () => {
    setGuide(t('timeMachine.machine.signsToPast'));
    show({ mode: 'room', feed: [], alerts: [], rewinding: true });
    sound('rewind');
    await sleep(REPLAY_REWIND_MS);
    show({ rewinding: false });
    for (const [index, level] of levels.entries()) {
      setDayIndex(index);
      sound('day');
      show({ dayCard: { clock: clockOf(level.min), day: dayName(level.day), id: nextIdRef.current++ } });
      await sleep(REPLAY_DAY_CARD_MS);
      show({ dayCard: null, ...levelView(level), sub: t('timeMachine.machine.camNewPast') });
      feedRef.current = [];
      for (const sign of level.msgs.filter(isSign)) {
        push(sign, 'caught');
        await sleep(REPLAY_SIGN_MS);
        push(
          level.type === 'notify'
            ? { t: sign.me, app: t('timeMachine.story.queenbReplies') }
            : { t: sign.me },
          'plain',
          true,
        );
        stamp(t('timeMachine.story.stampSpotted'));
        sound('reply');
        await sleep(REPLAY_ANSWER_MS);
      }
      await sleep(REPLAY_LEVEL_MS);
    }
    setDayIndex(-1);
    show({ mode: 'room', feed: [], alerts: [] });
    setGuide(story.afterReplay);
    await sleep(AFTER_REPLAY_MS);
    setGuide(story.thanks);
    setPhase('thanks');
    await waitForClick();
    setPhase('end');
    onEnd(resultOf(caughtRef.current.size, signs.length, wrongStopsRef.current), new Set(caughtRef.current));
  }, [
    dayName,
    levelView,
    levels,
    onEnd,
    push,
    show,
    signs.length,
    sleep,
    sound,
    stamp,
    story,
    t,
    waitForClick,
  ]);

  const begin = useCallback(
    async (useMic: boolean) => {
      const id = ++runRef.current;
      caughtRef.current = new Set();
      wrongStopsRef.current = 0;
      pausedRef.current = false;
      currentRef.current = null;
      lateRef.current = null;
      setCaughtCount(0);
      setDayIndex(-1);
      try {
        show({ ...emptyView, clock: `${dayName(firstDay)} · ${clockOf(PLEA_MINUTES)}` });
        setPhase('plea');
        show({ alerts: story.alerts });
        setGuide(story.plea);
        await waitForClick();
        setGuide(t('timeMachine.guide.thanks'));
        setTourStep(0);
        setPhase('tour');
        for (let step = 0; step < tourLength; step++) {
          setTourStep(step);
          await waitForClick();
        }
        setPhase('play');
        setGuide(t('timeMachine.machine.toWeekStart'));
        show({ alerts: [], rewinding: true });
        sound('rewind');
        await sleep(TO_WEEK_START_MS);
        show({ rewinding: false });
        setGuide(useMic ? t('timeMachine.mic.hintOn') : t('timeMachine.mic.hintOff'));
        if (useMic) mic.start();
        for (const level of levels) await playLevel(level);
        mic.stop();
        setDayIndex(-1);
        show({ mode: 'room', feed: [], alerts: [] });
        setGuide(
          caughtRef.current.size === signs.length
            ? t('timeMachine.guide.caughtAll')
            : t('timeMachine.guide.caughtSome', { caught: caughtRef.current.size, total: signs.length }),
        );
        setPhase('whyBack');
        await waitForClick();
        setGuide(t('timeMachine.guide.allReady'));
        setPhase('send');
        await waitForClick();
        setPhase('replay');
        await replay();
      } catch (error) {
        /* A run that was replaced or left stops quietly; anything else is a bug */
        if (!(error instanceof CancelledRun) || runRef.current === id) throw error;
      }
    },
    [
      dayName,
      firstDay,
      levels,
      mic,
      playLevel,
      replay,
      show,
      signs.length,
      sleep,
      sound,
      story,
      t,
      tourLength,
      waitForClick,
    ],
  );

  /* Leaving the page cancels the run, and the microphone goes off */
  useEffect(
    () => () => {
      runRef.current++;
    },
    [],
  );

  return {
    phase,
    view,
    guide,
    tourStep,
    caughtCount,
    dayIndex,
    totalSigns: signs.length,
    onScreen,
    mic,
    begin,
    next,
    stop,
    hold,
  };
}
