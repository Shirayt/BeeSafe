import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StageHeader } from '../../../components/StageHeader.tsx';
import { useContent } from '../../../content/content.ts';
import { throwConfetti } from '../../../effects/confetti.ts';
import { usePageStyles } from '../../../hooks/use-page-styles.ts';
import { useStageProgress } from '../../../hooks/use-stage-progress.ts';
import { useLangAttributes } from '../../../i18n/lang-attributes.ts';
import { useBuddyListener, useFlying } from '../../../queenb/buddy/use-buddy.ts';
import { useBee } from '../../../queenb/use-bee.ts';
import { useSound } from '../../../sound/sound-context.ts';
import { GameCard } from '../kit/GameCard.tsx';
import { LevelButtons, type Level } from '../kit/LevelButtons.tsx';
import { QueenBOpening } from '../kit/QueenBLines.tsx';
import { stageSheets } from '../kit/stage-sheets.ts';
import { UnlockDialog } from '../kit/UnlockDialog.tsx';
import { useStageXp } from '../kit/use-stage-xp.ts';
import type { StagePageProps } from '../stage-page-props.ts';
import { Feedback, type FeedbackLine } from './Feedback.tsx';
import { Garden } from './Garden.tsx';
import { measureText } from './measure-text.ts';
import { prefersReducedMotion } from '../kit/reduced-motion.ts';
import { SpriteSheet } from './SpriteSheet.tsx';
import { squadFor, withFriend } from './squad.ts';
import page from './swarm.css?inline';
import { SwarmArena } from './SwarmArena.tsx';
import type { Sprites } from './swarm-draw.ts';
import { SwarmEnd } from './SwarmEnd.tsx';
import { bloomsOpen, collectXp, LEVELS, SwarmGame, type SwarmEvent, type SwarmResult } from './swarm-game.ts';
import { ThemeButton } from './ThemeButton.tsx';
import { useThemeSwitch } from './use-theme-switch.ts';

const SHEETS = stageSheets(page);

/* How long a line stays at the bottom of the arena; the friend's lines longer */
const LINE_MS = 4800;
const FRIEND_LINE_MS = 6000;
const CONFETTI = 60;

type Phase = 'brief' | 'game' | 'end';

/** What the HUD shows: it changes four times a second, not on every frame */
interface Hud {
  collecting: boolean;
  /** Seconds left to collect */
  seconds: number;
  bees: number;
}
const hudOf = (game: SwarmGame): Hud => ({
  collecting: game.phase === 'collect',
  seconds: Math.ceil(game.time),
  bees: game.bees.length,
});

/** 80 → 1:20 */
const minutes = (seconds: number) =>
  `${String(Math.floor(seconds / 60))}:${String(seconds % 60).padStart(2, '0')}`;

/**
 * Stage 4, Bee Squad (legacy/pages/student/stage-4.html): QueenB collects the actions that help a friend, marks with
 * honey the ones that don't, and flies her swarm to the friend. The unit's s4 gives the friend and the actions
 */
export function SwarmPage({ unit, stage }: StagePageProps) {
  const { t } = useTranslation();
  usePageStyles(SHEETS);
  const { data: content, lang: contentLang } = useContent('swarm');
  const lang = useLangAttributes(contentLang);
  const plan = useMemo(() => squadFor(unit, content), [unit, content]);
  const { squad } = plan;
  const actionsLang = useLangAttributes(plan.ownActions ? unit.lang : contentLang);
  const lessonLang = useLangAttributes(plan.ownLesson ? unit.lang : contentLang);
  const sound = useSound();
  const { look } = useBee();
  const theme = useThemeSwitch();
  const { xp, set: setXp } = useStageXp();
  const { saveXp, unlocked, closeUnlocked } = useStageProgress(unit.id, stage);

  const [phase, setPhase] = useState<Phase>('brief');
  const [level, setLevel] = useState<Level>('easy');
  const [game, setGame] = useState<SwarmGame | null>(null);
  const [card, setCard] = useState<'ready' | 'pause' | null>(null);
  const [hud, setHud] = useState<Hud | null>(null);
  const [collected, setCollected] = useState(0);
  const [line, setLine] = useState<FeedbackLine | null>(null);
  const [result, setResult] = useState<SwarmResult | null>(null);
  const [sprites, setSprites] = useState<Sprites | null>(null);
  const [spriteWidth, setSpriteWidth] = useState(0);
  const gameRef = useRef<HTMLElement>(null);

  /* For a unit's author: what in its s4 was cleaned or replaced */
  useEffect(() => {
    if (!import.meta.env.DEV) return;
    for (const problem of plan.problems) console.warn(`[Bee Squad] unit "${unit.id}": ${problem}`);
  }, [plan, unit.id]);

  const tone = (frequency: number, seconds: number, type?: OscillatorType, volume?: number) => {
    sound.tone(frequency, seconds, type, volume);
  };
  const tap = () => {
    tone(600, 0.06);
  };
  const melody = (frequencies: readonly number[], gapMs: number, seconds: number) => {
    sound.melody(frequencies, gapMs, (frequency) => {
      tone(frequency, seconds);
    });
  };
  const goodSound = () => {
    melody([660, 880, 1175], 60, 0.1);
  };
  const badSound = () => {
    sound.melody([300, 220], 90, (frequency) => {
      tone(frequency, 0.16, 'sawtooth', 0.06);
    });
  };

  const say = (kind: FeedbackLine['kind'], title: string, text: string, ms = LINE_MS) => {
    setLine((before) => ({ id: (before?.id ?? 0) + 1, kind, title, text, ms }));
  };
  const friendText = (text: string) => withFriend(text, squad.friend);

  const finish = (ended: SwarmResult) => {
    saveXp(setXp(ended.xp));
    setResult(ended);
    setGame(null);
    setCard(null);
    setPhase('end');
    melody([523, 659, 784, 1046], 130, 0.25);
    throwConfetti({ count: CONFETTI });
    window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
  };

  /** What happened in the game, as text, sound and XP */
  const onEvent = (event: SwarmEvent) => {
    switch (event.type) {
      case 'collected':
        say('good', t('stage4.feedback.helps', { text: event.action.text }), event.action.why);
        goodSound();
        setXp(collectXp(event.count, squad.helpful.length));
        setCollected(event.count);
        break;
      case 'touchedHarmful':
        say('bad', t('stage4.feedback.avoid', { text: event.action.text }), event.action.why);
        badSound();
        break;
      case 'honeyShot':
        sound.play(520, 0.12, { type: 'sine', volume: 0.14, slideTo: 140, slideSeconds: 0.09 });
        break;
      case 'honeyLanded':
        if (event.right) {
          say('good', t('stage4.feedback.rightAvoid', { text: event.action.text }), event.action.why);
          goodSound();
        } else {
          say('bad', t('stage4.feedback.actuallyHelps', { text: event.action.text }), event.action.why);
          badSound();
        }
        break;
      case 'noBubble':
        say('', t('stage4.feedback.noBubble'), t('stage4.feedback.noBubbleText'));
        break;
      case 'friendAppears':
        say('good', friendText(plan.reachFriend.title), friendText(plan.reachFriend.text), FRIEND_LINE_MS);
        melody([523, 659, 784], 110, 0.16);
        break;
      case 'arrived':
        say(
          'good',
          event.bees
            ? t('stage4.arrive.swarm', { count: event.bees, name: squad.friend })
            : t('stage4.arrive.alone', { name: squad.friend }),
          event.bees ? t('stage4.arrive.swarmText') : t('stage4.arrive.aloneText'),
          FRIEND_LINE_MS,
        );
        melody([784, 988, 1175, 1568], 90, 0.14);
        break;
      case 'hud':
        if (game) setHud(hudOf(game));
        break;
      case 'finished':
        finish(event.result);
        break;
    }
  };
  /* The game calls the newest handler: it is made once per game, the handler on every render */
  const onEventRef = useRef(onEvent);
  useLayoutEffect(() => {
    onEventRef.current = onEvent;
  });

  const start = () => {
    const next = new SwarmGame(squad, LEVELS[level], {
      measure: measureText,
      reducedMotion: prefersReducedMotion,
      onEvent: (event) => {
        onEventRef.current(event);
      },
    });
    setXp(0);
    setGame(next);
    setHud(hudOf(next));
    setCollected(0);
    setLine(null);
    setResult(null);
    setCard('ready');
    setPhase('game');
  };

  /* A new game: the arena comes into view, as on the old page */
  useEffect(() => {
    if (!game) return;
    const top = gameRef.current?.getBoundingClientRect().top ?? 0;
    window.scrollTo({ top: top + window.scrollY - 8, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
  }, [game]);

  const fly = () => {
    game?.go();
    setCard(null);
    tap();
  };
  const pause = () => {
    if (game?.pause()) setCard('pause');
  };
  const resume = () => {
    game?.resume();
    setCard(null);
  };
  const togglePause = () => {
    if (game?.state === 'play') pause();
    else if (game?.state === 'pause') resume();
  };

  /* While she flies, the bee is out of the way on a narrow screen; pressing the bee pauses the game, as before */
  useFlying(phase === 'game' && card === null);
  useBuddyListener((event) => {
    if (event.type === 'engaged') pause();
  });

  return (
    <>
      <title>{t('stage4.pageTitle')}</title>
      <StageHeader unit={unit} stage={stage} xp={xp} withStageName>
        <ThemeButton dark={theme.dark} onToggle={theme.toggle} />
      </StageHeader>
      <main className="stage">
        {phase === 'brief' && (
          <div className="brief-scene" id="briefScene">
            <section className="brief box" id="brief">
              <QueenBOpening unit={unit} stage={stage} />
              <span className="tag" {...lang}>
                {content.brief.tag}
              </span>
              <h2 {...lang}>{content.brief.title}</h2>
              <p id="scen" {...actionsLang}>
                {squad.scenario}
              </p>
              <p {...lang}>{content.brief.text}</p>
              <div className="parts" {...lang}>
                {(['a', 'b'] as const).map((part, i) => {
                  const howToPlay = plan.howToPlay[i];
                  return (
                    <div key={part} className={part} id={`part${part.toUpperCase()}`}>
                      <b>{friendText(howToPlay?.title ?? '')}</b>
                      {friendText(howToPlay?.text ?? '')}
                    </div>
                  );
                })}
              </div>
              <p className="keys">{t('stage4.brief.keys')}</p>
              <LevelButtons
                level={level}
                onChange={(picked) => {
                  setLevel(picked);
                  tap();
                }}
                hints={{
                  easy: t('stage4.brief.easy', { seconds: LEVELS.easy.seconds }),
                  hard: t('stage4.brief.hard'),
                }}
              />
              <button type="button" className="btn" id="go" onClick={start}>
                {t('stage4.brief.start')}
              </button>
            </section>
          </div>
        )}

        {phase === 'game' && game && hud && (
          <section className="game on" id="game" ref={gameRef}>
            <div className="screen" id="screen">
              <Garden open={bloomsOpen(collected, squad.helpful.length)} />
              <SwarmArena
                game={game}
                sprites={sprites}
                dark={theme.dark}
                onSpriteWidth={setSpriteWidth}
                onPauseKey={togglePause}
                onAway={pause}
              />
              <div className="hud">
                <span className="pill" id="hTime">
                  {hud.collecting
                    ? t('stage4.hud.time', { time: minutes(hud.seconds) })
                    : t('stage4.hud.toFriend', { name: squad.friend })}
                </span>
                <span className="pill" id="hSwarm">
                  {t('stage4.hud.swarm', { count: hud.bees })}
                </span>
                <button
                  type="button"
                  className="pause"
                  id="pauseBtn"
                  aria-label={t('stage4.pause.title')}
                  onClick={togglePause}
                >
                  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                    <rect x="5" y="4" width="5" height="16" rx="1.5" />
                    <rect x="14" y="4" width="5" height="16" rx="1.5" />
                  </svg>
                </button>
                <button
                  type="button"
                  className="shoot"
                  id="honeyBtn"
                  aria-label={t('stage4.game.honeyLabel')}
                  hidden={!hud.collecting}
                  onClick={() => {
                    game.shootHoney();
                  }}
                >
                  <span>{t('stage4.game.honey')}</span> ✦
                </button>
              </div>
              <Feedback line={line} />
              {card === 'ready' && (
                <GameCard title={t('stage4.ready.title')}>
                  <p>{t('stage4.ready.text')}</p>
                  <button type="button" className="btn" onClick={fly}>
                    {t('stage4.ready.go')}
                  </button>
                </GameCard>
              )}
              {card === 'pause' && (
                <GameCard title={t('stage4.pause.title')}>
                  <p>{t('stage4.pause.text')}</p>
                  <button type="button" className="btn" onClick={resume}>
                    {t('stage4.pause.resume')}
                  </button>
                </GameCard>
              )}
            </div>
          </section>
        )}

        {phase === 'end' && result && (
          <SwarmEnd
            unitId={unit.id}
            stage={stage}
            friend={squad.friend}
            helpful={squad.helpful}
            lesson={plan.lesson}
            result={result}
            xp={xp}
            happyFriend={sprites?.friendJoy ?? []}
            actionsLang={actionsLang}
            lessonLang={lessonLang}
            onPlayAgain={start}
          />
        )}
      </main>
      <SpriteSheet look={look} width={spriteWidth} onChange={setSprites} />
      {unlocked.length > 0 && <UnlockDialog items={unlocked} onClose={closeUnlocked} />}
    </>
  );
}
