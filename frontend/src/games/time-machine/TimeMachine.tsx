/* The time machine (game 3), a generic game: it gets its content as input (shared/games/time-machine.ts)
   and reports one result at the end (onFinish). It does not load or save anything itself.
   Order of the game, as on the current page:
   brief → QueenB's plea and the tour → three screens of messages (stop the signs) → why send them back →
   send to the past → the replay, where QueenB answers each sign herself → thanks → summary */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { GameProps } from '../../../../shared/game.ts';
import { dayName, formatList, t, tHtml } from '../../app/i18n';
import { MISSED_DWELL_MS, clockOf, isSign, judgeStop, resultOf, signsOf, summaryByDay } from './engine';
import { Screen } from './scene/Screen';
import type { Level, Message, TimeMachineInput, WarningSign } from './types';
import { useStopWords } from './useStopWords';
import { emptyView, type BubbleState, type FeedItem, type ScreenView } from './view';

type Phase = 'brief' | 'plea' | 'tour' | 'play' | 'whyBack' | 'send' | 'replay' | 'thanks' | 'end';

const CANCELLED = Symbol('cancelled');
/* In development only: ?level=2 starts at the third screen, to test it without playing the first two */
const FIRST_LEVEL = import.meta.env.DEV ? Number(new URLSearchParams(location.search).get('level') ?? 0) : 0;

const levelView = (L: Level): Partial<ScreenView> => ({
  mode: L.type,
  title: L.name,
  sub: L.sub,
  clock: `${dayName(L.day)} · ${clockOf(L.min)}`,
  feed: [],
  alerts: [],
});

export default function TimeMachine({ input: STORY, onFinish }: GameProps<TimeMachineInput>) {
  const LEVELS = STORY.levels;
  const SIGNS = useMemo(() => signsOf(LEVELS), [LEVELS]);
  const [phase, setPhase] = useState<Phase>('brief');
  const [view, setView] = useState<ScreenView>({
    ...emptyView,
    clock: `${dayName(LEVELS[0].day)} · ${clockOf(LEVELS[0].min - 30)}`,
  });
  const [guide, setGuide] = useState(t('stage3.guide.waiting'));
  const [tourStep, setTourStep] = useState(0);
  const [useMic, setUseMic] = useState(false);
  const [result, setResult] = useState({ caught: 0, wrongs: 0 });

  /* The game runs as an async loop. A new run cancels the old one: every wait checks the run id */
  const run = useRef(0);
  const viewRef = useRef(view);
  const feed = useRef<FeedItem[]>([]);
  const nextId = useRef(1);
  const caught = useRef(new Set<string>());
  const wrongs = useRef(0);
  const paused = useRef(false);
  const current = useRef<{ msg: Message; id: number } | null>(null);
  const late = useRef<{ msg: WarningSign; id: number; leftAt: number } | null>(null);
  const advance = useRef<(() => void) | null>(null);

  const show = useCallback((patch: Partial<ScreenView>) => {
    viewRef.current = { ...viewRef.current, ...patch };
    setView(viewRef.current);
  }, []);
  const setFeed = useCallback(
    (items: FeedItem[]) => {
      feed.current = items;
      show({ feed: items });
    },
    [show],
  );
  const push = useCallback(
    (msg: Message, state: BubbleState, mine = false) => {
      const item = { id: nextId.current++, msg, state, mine };
      setFeed([...feed.current, item]);
      return item.id;
    },
    [setFeed],
  );
  const mark = useCallback(
    (id: number, state: BubbleState) => setFeed(feed.current.map((i) => (i.id === id ? { ...i, state } : i))),
    [setFeed],
  );
  const stamp = useCallback(
    (text: string) => {
      show({ stamp: { text, id: nextId.current++ } });
      setTimeout(() => show({ stamp: null }), 900);
    },
    [show],
  );

  const sleep = useCallback((ms: number) => {
    const id = run.current;
    return new Promise<void>((resolve, reject) =>
      setTimeout(() => (run.current === id ? resolve() : reject(CANCELLED)), ms),
    );
  }, []);
  /* Waits for the player's button (willHelp, next, toSummary...) */
  const waitForClick = useCallback(() => new Promise<void>((resolve) => (advance.current = resolve)), []);
  const click = () => {
    const next = advance.current;
    advance.current = null;
    next?.();
  };

  /* ✋ or "עצור!" */
  const onStop = useCallback(() => {
    if (paused.current) return;
    const verdict = judgeStop({
      current: current.current?.msg ?? null,
      late: late.current && { msg: late.current.msg, leftAt: late.current.leftAt },
      caught: caught.current,
      now: Date.now(),
    });
    if (verdict.kind === 'caught') {
      const id = current.current?.msg === verdict.sign ? current.current.id : late.current!.id;
      if (late.current?.msg === verdict.sign) late.current = null;
      caught.current.add(verdict.sign.f);
      paused.current = true;
      mark(id, 'caught');
      stamp(t('stage3.story.stampCaught'));
      setGuide(t('stage3.guide.praise', { why: verdict.sign.why }));
      setTimeout(() => (paused.current = false), 2000);
    } else if (verdict.kind === 'normal') {
      wrongs.current++;
      const id = current.current!.id;
      mark(id, 'nope');
      setTimeout(() => {
        if (feed.current.find((i) => i.id === id)?.state === 'nope') mark(id, 'live');
      }, 500);
      setGuide(verdict.msg.dwhy ?? t('stage3.guide.normalMessage'));
    }
  }, [mark, stamp]);

  const mic = useStopWords(STORY.speechLang, STORY.stopWords, onStop);

  /* A test hook, in development only (npm run dev), like ?tune on the current page */
  useEffect(() => {
    if (!import.meta.env.DEV) return;
    (window as unknown as Record<string, unknown>).__stage3 = {
      current: () => current.current?.msg ?? null,
      caught: () => [...caught.current],
      stop: onStop,
    };
  }, [onStop]);

  /* One message on the screen for its time. Pauses while a caught sign is being explained */
  const showMessage = useCallback(
    async (msg: Message, dwell: number) => {
      while (paused.current) await sleep(100);
      const id = push(msg, 'live');
      current.current = { msg, id };
      const start = Date.now();
      while (Date.now() - start < dwell || paused.current) await sleep(80);
      current.current = null;
      return id;
    },
    [push, sleep],
  );

  const playLevel = useCallback(
    async (L: Level) => {
      show({ dayCard: { clock: clockOf(L.min), day: dayName(L.day), id: nextId.current++ } });
      await sleep(1500);
      show({ dayCard: null, ...levelView(L) });
      feed.current = [];
      await sleep(500);
      for (const msg of L.msgs) {
        const id = await showMessage(msg, L.dwell);
        const state = feed.current.find((i) => i.id === id)?.state;
        if (isSign(msg) && !caught.current.has(msg.f)) {
          mark(id, 'flag');
          late.current = { msg, id, leftAt: Date.now() };
        } else if (state === 'live') mark(id, 'plain');
      }
      await sleep(1400);
      late.current = null;
      /* Signs that were missed come back slowly, one more chance */
      const missed = L.msgs.filter((m): m is WarningSign => isSign(m) && !caught.current.has(m.f));
      if (missed.length) {
        setGuide(t('stage3.guide.missed', { count: missed.length }));
        show({ rewinding: true });
        await sleep(900);
        show({ rewinding: false });
        for (const msg of missed) {
          const id = await showMessage(msg, MISSED_DWELL_MS);
          if (!caught.current.has(msg.f)) {
            mark(id, 'caught');
            setGuide(t('stage3.guide.theSignWas', { label: msg.label, why: msg.why }));
            await sleep(2600);
          }
        }
      }
      await sleep(400);
    },
    [mark, show, showMessage, sleep],
  );

  const replay = useCallback(async () => {
    setGuide(t('stage3.machine.signsToPast'));
    show({ mode: 'room', feed: [], alerts: [], rewinding: true });
    await sleep(1600);
    show({ rewinding: false });
    for (const L of LEVELS) {
      show({ dayCard: { clock: clockOf(L.min), day: dayName(L.day), id: nextId.current++ } });
      await sleep(900);
      show({ dayCard: null, ...levelView(L), sub: t('stage3.machine.camNewPast') });
      feed.current = [];
      for (const sign of L.msgs.filter(isSign)) {
        push(sign, 'caught');
        await sleep(350);
        push(
          L.type === 'notify' ? { t: sign.me, app: t('stage3.story.queenbReplies') } : { t: sign.me },
          'plain',
          true,
        );
        stamp(t('stage3.story.stampSpotted'));
        await sleep(950);
      }
      await sleep(300);
    }
    show({ mode: 'room', feed: [], alerts: [] });
    setGuide(STORY.afterReplay);
    await sleep(2600);
    setGuide(STORY.thanks);
    setPhase('thanks');
    await waitForClick();
    setResult({ caught: caught.current.size, wrongs: wrongs.current });
    setPhase('end');
    onFinish(resultOf(caught.current.size, SIGNS.length, wrongs.current));
  }, [LEVELS, SIGNS, STORY, onFinish, push, show, sleep, stamp, waitForClick]);

  const start = useCallback(async () => {
    const id = ++run.current;
    caught.current = new Set();
    wrongs.current = 0;
    paused.current = false;
    try {
      show({ ...emptyView, clock: `${dayName(LEVELS[0].day)} · ${clockOf(23 * 60 + 50)}` });
      setPhase('plea');
      show({ alerts: STORY.openingAlerts });
      setGuide(STORY.plea);
      await waitForClick();
      setGuide(t('stage3.guide.thanks'));
      setTourStep(0);
      setPhase('tour');
      for (let i = 0; i < STORY.tour.length; i++) {
        setTourStep(i);
        await waitForClick();
      }
      setPhase('play');
      setGuide(t('stage3.machine.toWeekStart'));
      show({ alerts: [], rewinding: true });
      await sleep(1200);
      show({ rewinding: false });
      setGuide(useMic ? t('stage3.mic.hintOn') : t('stage3.mic.hintOff'));
      if (useMic) mic.start();
      for (const L of LEVELS.slice(FIRST_LEVEL)) await playLevel(L);
      mic.stop();
      show({ mode: 'room', feed: [], alerts: [] });
      setGuide(
        caught.current.size === SIGNS.length
          ? t('stage3.guide.caughtAll')
          : t('stage3.guide.caughtSome', { caught: caught.current.size, total: SIGNS.length }),
      );
      setPhase('whyBack');
      await waitForClick();
      setGuide(t('stage3.guide.allReady'));
      setPhase('send');
      await waitForClick();
      setPhase('replay');
      await replay();
    } catch (error) {
      if (error !== CANCELLED || run.current === id) throw error;
    }
  }, [LEVELS, SIGNS, STORY, mic, playLevel, replay, show, sleep, useMic, waitForClick]);

  /* Space stops the time too, while messages run */
  useEffect(() => {
    if (phase !== 'play') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Space' && !(e.target instanceof HTMLButtonElement)) {
        e.preventDefault();
        onStop();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [phase, onStop]);

  /* Leaving the page cancels the run */
  useEffect(
    () => () => {
      run.current++;
    },
    [],
  );

  const { stars, xp } = resultOf(result.caught, SIGNS.length, result.wrongs);

  return (
    <>
      {phase === 'end' ? (
        <section className="card end">
          <h2>{t(`stage3.end.title${stars}`)}</h2>
          <p className="stars" aria-label={`${stars}/3`}>
            {[1, 2, 3].map((i) => (
              <span key={i} className={i <= stars ? 'on' : ''}>
                ★
              </span>
            ))}
          </p>
          <ul className="check">
            {summaryByDay(LEVELS, caught.current).map((d) => (
              <li
                key={d.level.day}
                className={d.caught === d.total ? 'ok' : ''}
                dangerouslySetInnerHTML={{
                  __html: tHtml('stage3.end.dayHtml', {
                    day: dayName(d.level.day),
                    caught: d.caught,
                    total: d.total,
                    signs: formatList(d.labels),
                  }),
                }}
              />
            ))}
            {result.wrongs > 0 && <li>{t('stage3.end.wrongStops', { count: result.wrongs })}</li>}
          </ul>
          <p className="key">{STORY.end.key}</p>
          <p className="xp">{t('common.xp', { xp })}</p>
          <button className="btn" onClick={() => void start()}>
            {t('stage.playAgain')}
          </button>
        </section>
      ) : (
        <main className="machine">
          <Screen view={view} label={t('stage3.machine.name')} />

          <aside className="side">
            <div className="guide" aria-live="polite">
              <small>{t('stage3.guide.from')}</small>
              <p>{guide}</p>
            </div>

            {phase === 'brief' && (
              <div className="card">
                <h2>{STORY.brief.title}</h2>
                <p>{STORY.brief.text}</p>
                <label className="mic-choice">
                  <input
                    type="checkbox"
                    checked={useMic}
                    disabled={!mic.supported}
                    onChange={(e) => setUseMic(e.target.checked)}
                  />
                  <span>{mic.supported ? t('stage3.power.useMic') : t('stage3.power.noMicSupport')}</span>
                </label>
                {useMic && <p className="note">{t('stage3.power.micNote')}</p>}
                <button className="btn" onClick={() => void start()}>
                  {t('stage3.power.start')}
                </button>
              </div>
            )}

            {phase === 'plea' && (
              <button className="btn" onClick={click}>
                {t('stage3.story.willHelp')}
              </button>
            )}

            {phase === 'tour' && (
              <div className="card">
                <small>{t('stage3.tour.label')}</small>
                <h3>{STORY.tour[tourStep].title}</h3>
                <p>{STORY.tour[tourStep].text}</p>
                <button className="btn" onClick={click}>
                  {tourStep < STORY.tour.length - 1 ? t('stage3.tour.next') : t('stage3.tour.done')}
                </button>
              </div>
            )}

            {phase === 'play' && (
              <div className="controls">
                <button className="stop" onClick={onStop}>
                  {t('stage3.mic.stop')}
                </button>
                {mic.supported && (
                  <button
                    className="btn ghost"
                    aria-pressed={mic.status !== 'off'}
                    onClick={() => (mic.status === 'off' ? mic.start() : mic.stop())}
                  >
                    {t('stage3.mic.label')} ·{' '}
                    {mic.status === 'off'
                      ? t('stage3.mic.off')
                      : mic.status === 'waiting'
                        ? t('stage3.mic.waiting')
                        : t('stage3.mic.listening')}
                  </button>
                )}
                {mic.errorKey && <p className="note">{t(`stage3.mic.${mic.errorKey}`)}</p>}
                <p className="lamps">
                  {caught.current.size}/{SIGNS.length}
                </p>
              </div>
            )}

            {phase === 'whyBack' && (
              <div className="card">
                <small>{t('stage3.story.whyBackLabel')}</small>
                <h3>{STORY.whySendBack.title}</h3>
                <p>{STORY.whySendBack.text}</p>
                <button className="btn" onClick={click}>
                  {t('stage3.story.whyBackGo')}
                </button>
              </div>
            )}

            {phase === 'send' && (
              <button className="btn send" onClick={click}>
                {t('stage3.controls.sendToPast')}
              </button>
            )}

            {phase === 'thanks' && (
              <button className="btn" onClick={click}>
                {t('stage3.story.toSummary')}
              </button>
            )}
          </aside>
        </main>
      )}
    </>
  );
}
