import { STAGE_COUNT } from '@beesafe/shared';
import { useCallback, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StageHeader } from '../../../components/StageHeader.tsx';
import { useContent } from '../../../content/content.ts';
import type { FeedActionId, FeedAppId, FeedTab } from '../../../content/types.ts';
import { throwConfetti } from '../../../effects/confetti.ts';
import { usePageStyles } from '../../../hooks/use-page-styles.ts';
import { useStageProgress } from '../../../hooks/use-stage-progress.ts';
import { useTimeouts } from '../../../hooks/use-timeouts.ts';
import { useLangAttributes } from '../../../i18n/lang-attributes.ts';
import { useSound } from '../../../sound/sound-context.ts';
import { MapLink, NextStageLink } from '../kit/EndLinks.tsx';
import { Flight } from '../kit/Flight.tsx';
import { flightBetween, type FlightPath } from '../kit/flight-path.ts';
import { LevelButtons, type Level } from '../kit/LevelButtons.tsx';
import type { LockKey } from '../kit/lock-keys.ts';
import { QueenBEnding, QueenBOpening } from '../kit/QueenBLines.tsx';
import { replayAnimation } from '../kit/replay-animation.ts';
import { stageSheets } from '../kit/stage-sheets.ts';
import { UnlockDialog } from '../kit/UnlockDialog.tsx';
import { useStageXp } from '../kit/use-stage-xp.ts';
import { useTitledToast } from '../kit/use-titled-toast.tsx';
import type { StagePageProps } from '../stage-page-props.ts';
import { EvidenceDrawer } from './EvidenceDrawer.tsx';
import { clueEntrance, endXp, METER_GOOD, meterOf, NEEDED, starsFor } from './feed-case.ts';
import { FeedPhone } from './FeedPhone.tsx';
import { FixFeed } from './FixFeed.tsx';
import type { PhoneNavigation, Screen } from './screen.ts';
import pageExtra from './phone-feed-extra.css?inline';
import page from './phone-feed.css?inline';
import { TapContext, type TapValue } from './tap-context.ts';

const SHEETS = stageSheets(page, pageExtra);

/* XP and timing, as the old page had them */
const CLUE_XP = 20;
const WRONG_XP = -5;
const UNLOCK_XP = 30;
const FLIGHT_MS = 650;
const BUMP_MS = 220;
const ENOUGH_DELAY_MS = 1500;
const UNLOCKED_DELAY_MS = 400;
const WRONG_CODE_MS = 450;
const END_SCROLL_DELAY_MS = 300;
const END_MELODY = [523, 659, 784, 1046];
const STAR_COUNT = 3;

type Phase = 'brief' | 'game' | 'fix' | 'end';

const toggled = <T,>(set: ReadonlySet<T>, value: T): ReadonlySet<T> => {
  const next = new Set(set);
  if (!next.delete(value)) next.add(value);
  return next;
};

/**
 * Stage 1 for the unit "feed" (legacy/pages/student/stage-1-feed.html): an investigation in Noa's phone, why her
 * feed makes her feel bad. Enough clues open fixing her feed, and the end rates the investigation with stars
 */
export function PhoneFeedPage({ unit, stage }: StagePageProps) {
  const { t } = useTranslation();
  usePageStyles(SHEETS);
  const { data: story, lang: storyLang } = useContent('phoneFeed');
  const lang = useLangAttributes(storyLang);
  const sound = useSound();
  const titledToast = useTitledToast();
  const timeouts = useTimeouts();
  const { xp, add: addXp, reset: resetXp } = useStageXp();
  const { saveXp, unlocked, closeUnlocked } = useStageProgress(unit.id, stage);

  const [phase, setPhase] = useState<Phase>('brief');
  const [level, setLevel] = useState<Level>('easy');
  const [screen, setScreen] = useState<Screen>({ app: 'home' });
  const [tab, setTab] = useState<FeedTab>('feed');
  const [flipped, setFlipped] = useState<ReadonlySet<number>>(() => new Set());
  const [whys, setWhys] = useState<ReadonlySet<number>>(() => new Set());
  const [pin, setPin] = useState('');
  const [wrongCode, setWrongCode] = useState(false);
  const [found, setFound] = useState<readonly string[]>([]);
  /* How many of the found clues the counter shows; each is counted when its flight lands */
  const [landed, setLanded] = useState(0);
  const [flights, setFlights] = useState<readonly FlightPath[]>([]);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [chosen, setChosen] = useState<ReadonlySet<FeedActionId>>(() => new Set());
  const [fixMessage, setFixMessage] = useState('');
  const [endXpShown, setEndXpShown] = useState(0);
  const flightIdRef = useRef(0);
  const viewRef = useRef<HTMLDivElement>(null);
  const countRef = useRef<HTMLSpanElement>(null);
  const revealRef = useRef<HTMLElement>(null);

  const clueKeys = Object.keys(story.clues);
  const total = clueKeys.length;
  const need = NEEDED[level];
  const tone = (frequency: number, seconds: number, type?: OscillatorType) => {
    sound.chirp(frequency, seconds, type);
  };

  const start = () => {
    timeouts.clear();
    resetXp();
    setFound([]);
    setLanded(0);
    setFlights([]);
    setPin('');
    setWrongCode(false);
    setTab('feed');
    setFlipped(new Set());
    setWhys(new Set());
    setDrawerOpen(false);
    setScreen({ app: level === 'hard' ? 'lock' : 'home' });
    setPhase('game');
    tone(440, 0.1);
    window.scrollTo({ top: 0 });
  };

  /* ---- The phone ---- */

  const navigation: PhoneNavigation = {
    go: (next) => {
      /* Pixo opens on its feed */
      if (next.app === 'pixo') setTab('feed');
      setScreen(next);
    },
    setTab,
    toggleFlipped: (post) => {
      tone(flipped.has(post) ? 420 : 520, 0.1);
      setFlipped(toggled(flipped, post));
    },
    toggleWhy: (post) => {
      tone(560, 0.06);
      setWhys(toggled(whys, post));
    },
  };

  const tapClue = (key: string, element: HTMLElement) => {
    const clue = story.clues[key];
    if (!clue) return;
    if (found.includes(key)) {
      titledToast(t('phoneFeed.alreadyFound'), clue.title);
      return;
    }
    const nowFound = [...found, key];
    setFound(nowFound);
    tone(660, 0.12);
    timeouts.after(() => {
      tone(990, 0.18);
    }, 110);
    addXp(CLUE_XP);
    const count = countRef.current;
    const id = ++flightIdRef.current;
    if (count) setFlights((before) => [...before, flightBetween(id, clue.title, element, count)]);
    timeouts.after(() => {
      setFlights((before) => before.filter((flight) => flight.id !== id));
      setLanded((before) => before + 1);
      if (!count) return;
      count.classList.add('bump');
      timeouts.after(() => {
        count.classList.remove('bump');
      }, BUMP_MS);
    }, FLIGHT_MS);
    titledToast(t('phoneGeneric.found', { title: clue.title }), clue.why, true);
    if (nowFound.length === need)
      timeouts.after(() => {
        titledToast(t('phoneFeed.enough.title'), t('phoneFeed.enough.text'), true);
        tone(1046, 0.2);
      }, ENOUGH_DELAY_MS);
  };

  const tapOrdinary = (explanation: string, element: HTMLElement) => {
    replayAnimation(element, 'shake');
    tone(220, 0.18, 'sawtooth');
    if (level === 'hard') {
      addXp(WRONG_XP);
      titledToast(t('phoneGeneric.notClue', { xp: '\u200e−5' }), explanation);
    } else titledToast(t('phoneFeed.looksNormal'), explanation);
  };

  /* A new value each time the page draws, and that is right: the phone under it draws again with the page anyway,
     and the handlers read this render's state */
  // eslint-disable-next-line @eslint-react/no-unstable-context-value -- see above
  const tapValue: TapValue = { found: new Set(found), tapClue, tapOrdinary };

  const typeKey = (key: LockKey) => {
    const { code } = story.lockScreen;
    tone(700, 0.04);
    if (key === '⌫') {
      setPin(pin.slice(0, -1));
      return;
    }
    if (pin.length >= code.length) return;
    const typed = pin + key;
    setPin(typed);
    if (typed.length < code.length) return;
    if (typed === code) {
      sound.melody([600, 800, 1000], 80, (frequency) => {
        tone(frequency, 0.12);
      });
      addXp(UNLOCK_XP);
      titledToast(t('phoneInvestigation.lock.opened'), story.lockScreen.opened, true);
      timeouts.after(() => {
        setScreen({ app: 'home' });
      }, UNLOCKED_DELAY_MS);
    } else {
      setWrongCode(true);
      tone(200, 0.3, 'sawtooth');
      timeouts.after(() => {
        setWrongCode(false);
        setPin('');
      }, WRONG_CODE_MS);
      titledToast(t('phoneInvestigation.lock.wrongCode'), story.lockScreen.wrongCode);
    }
  };

  /** Lights up the way to the next clue: the clue, the button that shows it, the way into it, or its app */
  const hint = () => {
    const key = clueKeys.find((each) => !found.includes(each));
    const view = viewRef.current;
    const clue = key === undefined ? undefined : story.clues[key];
    if (key === undefined || !clue || !view) return;
    tone(440, 0.1);
    const light = (target: Element | null) => {
      if (!target) return;
      replayAnimation(target, 'glow');
      target.scrollIntoView({ block: 'center', behavior: 'smooth' });
    };
    const target = view.querySelector(`[data-clue="${key}"]`);
    if (target instanceof HTMLElement && target.classList.contains('whyp') && target.hidden) {
      const post = story.posts.findIndex((each) => each.reason.clue === key);
      light(view.querySelector(`[data-why="${String(post)}"]`));
      return;
    }
    const picture = target?.closest('.raw')?.closest('.pimg');
    if (picture && !picture.classList.contains('flip')) {
      light(picture.parentElement?.querySelector('.bts') ?? null);
      return;
    }
    if (target) {
      light(target);
      return;
    }
    if (screen.app === clue.app) {
      const entrance = clueEntrance(key, story);
      if (entrance?.kind === 'tab' && tab !== entrance.tab) {
        light(view.querySelector(`[data-tab="${entrance.tab}"]`));
        return;
      }
      if (entrance && entrance.kind !== 'tab') {
        light(view.querySelector(`[data-arg="${entrance.kind === 'burst' ? 'burst' : entrance.id}"]`));
        return;
      }
    }
    light(view.querySelector(`.app[data-app="${clue.app}"] .ic`) ?? view.querySelector('[data-go]'));
  };

  const closeDrawer = useCallback(() => {
    setDrawerOpen(false);
  }, []);

  /* ---- Fixing the feed, and the end ---- */

  const toFix = () => {
    setDrawerOpen(false);
    setChosen(new Set());
    setFixMessage('');
    setPhase('fix');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const toggleAction = (id: FeedActionId, button: HTMLButtonElement) => {
    const action = story.actions.find((each) => each.id === id);
    if (!action) return;
    const next = toggled(chosen, id);
    const on = next.has(id);
    const meter = meterOf(next, story.actions);
    setChosen(next);
    if (action.harmful && on) {
      replayAnimation(button, 'shake');
      tone(200, 0.25, 'sawtooth');
      setFixMessage(t('phoneFeed.fix.worse', { why: action.why ?? '' }));
    } else if (on) {
      tone(700 + meter * 3, 0.12);
      setFixMessage(meter >= METER_GOOD ? story.feedIsGood : '');
    } else {
      tone(400, 0.08);
      setFixMessage('');
    }
  };

  const end = () => {
    const finalXp = addXp(endXp(chosen, story.actions));
    setEndXpShown(finalXp);
    setPhase('end');
    saveXp(finalXp);
    sound.melody(END_MELODY, 130, (frequency) => {
      tone(frequency, 0.25);
    });
    throwConfetti();
    timeouts.after(() => {
      revealRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, END_SCROLL_DELAY_MS);
  };

  const appsWithFound = new Set<FeedAppId>(found.flatMap((key) => story.clues[key]?.app ?? []));
  const stars = starsFor(found.length);
  const enough = landed >= need;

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
            {story.brief.story.map((line) => (
              <p key={line} {...lang}>
                {line}
              </p>
            ))}
            <div className="file" {...lang}>
              {story.brief.file.map(({ label, text }) => (
                <div key={label}>
                  <b>{label}</b>
                  <span>{text}</span>
                </div>
              ))}
            </div>
            <div className="mission">
              <b>{total}</b>
              <span {...lang}>{story.brief.mission}</span>
            </div>
            <LevelButtons
              level={level}
              onChange={(picked) => {
                setLevel(picked);
                tone(600, 0.06);
              }}
              hints={{
                easy: t('phoneFeed.brief.easy', { count: NEEDED.easy }),
                hard: t('phoneFeed.brief.hard', { count: NEEDED.hard }),
              }}
            />
            <button type="button" className="btn" id="go" onClick={start}>
              {t('phoneFeed.brief.start')}
            </button>
          </section>
        )}

        {phase === 'game' && (
          <section className="game on" id="game">
            <div className="hud">
              <span className="count" id="count" ref={countRef}>
                <span id="cn" dir="ltr">
                  {landed}/{total}
                </span>
                <span className="dots" id="dots">
                  {clueKeys.map((key, i) => (
                    <i
                      key={key}
                      className={[i < landed && 'on', i < need && 'req'].filter(Boolean).join(' ')}
                    />
                  ))}
                </span>
              </span>
              {level === 'easy' && (
                <button type="button" className="btn b2" id="hint" onClick={hint}>
                  {t('phoneInvestigation.game.hint')}
                </button>
              )}
              <button
                type="button"
                className="btn b3"
                id="boardBtn"
                onClick={() => {
                  setDrawerOpen(true);
                }}
              >
                {t('phoneGeneric.board.title')}
              </button>
              <button type="button" className="btn" id="finish" disabled={!enough} onClick={toFix}>
                {enough ? t('phoneFeed.toFix') : t('phoneFeed.toFixLeft', { count: need - landed })}
              </button>
            </div>
            <TapContext value={tapValue}>
              <FeedPhone
                story={story}
                storyLang={storyLang}
                screen={screen}
                pixo={{ tab, flipped, whys }}
                lock={{ pin, wrong: wrongCode, onKey: typeKey }}
                navigation={navigation}
                appsWithFound={appsWithFound}
                viewRef={viewRef}
              />
            </TapContext>
          </section>
        )}

        <EvidenceDrawer
          story={story}
          open={drawerOpen}
          onClose={closeDrawer}
          found={found.slice(0, landed)}
          total={total}
          need={need}
        />

        {(phase === 'fix' || phase === 'end') && (
          <FixFeed
            story={story}
            storyLang={storyLang}
            chosen={chosen}
            onToggle={toggleAction}
            message={fixMessage}
            ended={phase === 'end'}
            onDone={end}
          />
        )}

        {phase === 'end' && (
          <section className="reveal box on" id="reveal" ref={revealRef}>
            <QueenBEnding stars={stars} />
            <span className="demo">{t('stage.completed', { n: stage, total: STAGE_COUNT })}</span>
            <h2 {...lang}>{story.end.title}</h2>
            <div
              className="stars"
              id="stars"
              role="img"
              aria-label={t('stage.rating', { count: stars, total: STAR_COUNT })}
            >
              {Array.from({ length: STAR_COUNT }, (_, i) => (
                // The stars are places of the rating
                <span
                  key={i}
                  className={i < stars ? 'on' : undefined}
                  style={{ animationDelay: `${String(i * 0.2)}s` }}
                >
                  ★
                </span>
              ))}
            </div>
            <p className="lead" id="lead">
              {t('phoneFeed.end.lead', { found: found.length, total, conclusion: story.conclusion })}
            </p>
            <div className="key" {...lang}>
              {story.end.key}
            </div>
            <div className="done">
              <span className="xp" id="xpEnd" dir="ltr">
                {t('common.xp', { xp: endXpShown })}
              </span>
              <button type="button" className="btn alt" id="again" onClick={start}>
                {t('stage.playAgain')}
              </button>
              <NextStageLink unitId={unit.id} stage={stage} />
              <span className="saved-note">{t('stage.saved')}</span>
              <MapLink />
            </div>
          </section>
        )}
      </main>
      {flights.map((flight) => (
        <Flight key={flight.id} flight={flight} endScale={0.5} endOpacity={0.1} />
      ))}
      {unlocked.length > 0 && <UnlockDialog items={unlocked} onClose={closeUnlocked} />}
    </>
  );
}
