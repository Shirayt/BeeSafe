import { useSuspenseQuery } from '@tanstack/react-query';
import { useCallback, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { stageStateQuery, useSaveStageState } from '../../../api/progress.ts';
import { StageHeader } from '../../../components/StageHeader.tsx';
import { useContent } from '../../../content/content.ts';
import type { KingdomMessage, TitledText } from '../../../content/types.ts';
import { usePageStyles } from '../../../hooks/use-page-styles.ts';
import { useStageProgress } from '../../../hooks/use-stage-progress.ts';
import { useTimeouts } from '../../../hooks/use-timeouts.ts';
import { useLangAttributes } from '../../../i18n/lang-attributes.ts';
import { useBee } from '../../../queenb/use-bee.ts';
import { useSound } from '../../../sound/sound-context.ts';
import { Sky } from '../../../components/SkyDecor.tsx';
import { GameCard } from '../kit/GameCard.tsx';
import type { Level } from '../kit/LevelButtons.tsx';
import { stageSheets } from '../kit/stage-sheets.ts';
import sky from '../kit/stage-sky.css?inline';
import { UnlockDialog } from '../kit/UnlockDialog.tsx';
import { useStageXp } from '../kit/use-stage-xp.ts';
import { prefersReducedMotion } from '../kit/reduced-motion.ts';
import type { StagePageProps } from '../stage-page-props.ts';
import type { BeePictures } from './bee-model.ts';
import { BeePictureSheet } from './BeePictureSheet.tsx';
import { GameMessage, type MessageLine } from './GameMessage.tsx';
import { KingdomArena, type MapKey } from './KingdomArena.tsx';
import { KingdomBrief } from './KingdomBrief.tsx';
import { KingdomEnd, type KingdomResult } from './KingdomEnd.tsx';
import { KingdomView } from './kingdom-view.ts';
import { KingdomGame, type KingdomEvent, type WorldResult } from './kingdom-game.ts';
import { kingdomPlanFor } from './kingdom-messages.ts';
import { scanMessage } from './lens-scan.ts';
import page from './bee-kingdom.css?inline';
import { TouchPad } from './TouchPad.tsx';
import { TruthLens } from './truth-lens.ts';
import { finishedWorlds, isWorldOpen, lastOpenWorld } from './world-progress.ts';
import { WorldMapBar } from './WorldMapBar.tsx';
import { WORLD_COUNT, type WorldIndex } from './worlds.ts';

const SHEETS = stageSheets(sky, page);

/* XP for each message decided right, and at the end (with the nectar) */
const RIGHT_XP = 15;
const END_XP = 30;
/* How long the lines stay, as msg() was called */
const LINE_MS = 2600;
const SHORT_LINE_MS = 2000;
const NOTE_MS = 1500;
const FELL_MS = 1600;
const INTRO_MS = 5200;
const NO_3D_MS = 5000;
/** The boss's lines come a moment after what made them */
const BOSS_LINE_DELAY_MS = 900;
/** The shake of the screen when QueenB is hurt */
const SHAKE = {
  keyframes: [{ transform: 'translateX(-6px)' }, { transform: 'translateX(6px)' }, { transform: 'none' }],
  ms: 250,
};

type Phase = 'brief' | 'game' | 'end';
/** What is over the screen: the map's bar, nothing (a world played), or a card */
type Screen = { kind: 'map' } | { kind: 'play' } | { kind: 'over' } | { kind: 'clear'; result: WorldResult };

/**
 * Stage 2, The Bee Kingdom: a 3D platform game. QueenB lands on a creature to
 * block its message, or touches it from the side to let it in; the truth lens shows a message's warning signs.
 * Four worlds on a map, each opened by the one before, the last with the cloud of messages
 */
export function BeeKingdomPage({ unit, stage, beeKingdom }: StagePageProps) {
  const { t } = useTranslation();
  usePageStyles(SHEETS);
  const { data: content, lang: contentLang } = useContent('beeKingdom');
  const lang = useLangAttributes(contentLang);
  const plan = useMemo(() => kingdomPlanFor(beeKingdom, content), [beeKingdom, content]);
  /* The messages are the unit's, in its language */
  const messagesLang = useLangAttributes(unit.lang);
  const lessonLang = useLangAttributes(plan.ownLesson ? unit.lang : contentLang);
  const sound = useSound();
  const timeouts = useTimeouts();
  const { look, player } = useBee();
  const { xp, add: addXp, reset: resetXp } = useStageXp();
  const { saveXp, unlocked, closeUnlocked } = useStageProgress(unit.id, stage);
  const { data: savedWorlds } = useSuspenseQuery(stageStateQuery(unit.id, 'worlds'));
  const saveWorlds = useSaveStageState(unit.id, 'worlds');
  const finished = finishedWorlds(savedWorlds?.value);
  const allOpen = player.allStagesOpen;

  const [helpOpen, setHelpOpen] = useState(false);
  const [phase, setPhase] = useState<Phase>('brief');
  const [level, setLevel] = useState<Level>('easy');
  const [screen, setScreen] = useState<Screen>({ kind: 'map' });
  const [chosen, setChosen] = useState<WorldIndex>(0);
  const [lensOn, setLensOn] = useState(true);
  const [line, setLine] = useState<MessageLine | null>(null);
  const [result, setResult] = useState<KingdomResult | null>(null);
  const [pictures, setPictures] = useState<BeePictures | null>(null);
  /* Without WebGL the game says so when it starts */
  const [supported] = useState(() => KingdomView.isSupported());
  const screenRef = useRef<HTMLDivElement>(null);
  const gameRef = useRef<HTMLElement>(null);
  const [lens] = useState(() => new TruthLens());

  /* ===== Sounds ===== */
  const tone = (frequency: number, seconds: number, type?: OscillatorType, volume?: number) => {
    sound.tone(frequency, seconds, type, volume);
  };
  const twoTones = (first: number, second: number, gapMs: number, seconds: readonly [number, number]) => {
    tone(first, seconds[0]);
    timeouts.after(() => {
      tone(second, seconds[1]);
    }, gapMs);
  };
  const sfx = {
    jump: () => {
      twoTones(420, 640, 50, [0.1, 0.1]);
    },
    coin: () => {
      twoTones(1046, 1568, 60, [0.08, 0.12]);
    },
    bounce: () => {
      twoTones(300, 700, 60, [0.12, 0.15]);
    },
    hurt: () => {
      tone(180, 0.3, 'sawtooth', 0.08);
    },
    good: () => {
      sound.melody([523, 659, 784], 70, (frequency) => {
        tone(frequency, 0.12);
      });
    },
    bad: () => {
      sound.melody([330, 262, 196], 90, (frequency) => {
        tone(frequency, 0.14, 'sawtooth', 0.06);
      });
    },
    flag: () => {
      sound.melody([440, 554, 659, 880], 80, (frequency) => {
        tone(frequency, 0.12);
      });
    },
  };

  const say = (title: string, text: string, kind: MessageLine['kind'], ms = LINE_MS) => {
    setLine((before) => ({ id: (before?.id ?? 0) + 1, title, text, kind, ms }));
  };
  const sayLater = ({ title, text }: TitledText) => {
    timeouts.after(() => {
      say(title, text, 'good');
    }, BOSS_LINE_DELAY_MS);
  };
  const shake = () => {
    if (!prefersReducedMotion()) screenRef.current?.animate(SHAKE.keyframes, { duration: SHAKE.ms });
  };

  /* ===== The game: made once with the page, so its time runs from the page's start ===== */
  const onEvent = (event: KingdomEvent) => {
    switch (event.type) {
      case 'decided': {
        const { decision, message } = event;
        if (decision === 'blockedFlag') {
          addXp(RIGHT_XP);
          sfx.flag();
          say(t('beeKingdom.toast.blockedFlag'), message.why, 'good');
        } else if (decision === 'acceptedSafe') {
          addXp(RIGHT_XP);
          sfx.good();
          say(t('beeKingdom.toast.acceptedSafe'), message.why, 'good', SHORT_LINE_MS);
        } else {
          sfx.bad();
          say(
            t(decision === 'blockedSafe' ? 'beeKingdom.toast.wasSafe' : 'beeKingdom.toast.wasFlag'),
            message.why,
            'bad',
          );
        }
        break;
      }
      case 'hurt':
        sfx.hurt();
        shake();
        break;
      case 'jump':
        sfx.jump();
        break;
      case 'bounce':
        sfx.bounce();
        break;
      case 'bump':
        tone(160, 0.05);
        break;
      case 'nectar':
        sfx.coin();
        break;
      case 'jar':
        sfx.good();
        say(t('beeKingdom.toast.honey'), t('beeKingdom.toast.honeyText'), 'good', NOTE_MS);
        break;
      case 'checkpoint':
        sfx.flag();
        say(t('beeKingdom.toast.checkpoint'), t('beeKingdom.toast.checkpointText'), 'good', NOTE_MS);
        break;
      case 'fell':
        sfx.hurt();
        if (!event.out) say(t('beeKingdom.toast.fell'), t('beeKingdom.toast.fellText'), 'bad', FELL_MS);
        break;
      case 'hiveClosed':
        say(
          t('beeKingdom.toast.hiveClosed'),
          t('beeKingdom.toast.hiveClosedText', { count: event.needed, done: event.done }),
          'bad',
        );
        sfx.hurt();
        break;
      case 'over':
        setScreen({ kind: 'over' });
        break;
      case 'cleared':
        sfx.good();
        timeouts.after(sfx.flag, 300);
        if (event.result.world + 1 > finished) saveWorlds.mutate(event.result.world + 1);
        setScreen({ kind: 'clear', result: event.result });
        break;
      case 'bossCreature':
        tone(520, 0.08, 'triangle', 0.05);
        break;
      case 'bossHit':
        sfx.flag();
        break;
      case 'bossStronger':
        sayLater(content.boss.stronger);
        break;
      case 'bossPhase':
        sayLater(event.phase === 2 ? content.boss.secondPhase : content.boss.lastPhase);
        break;
      case 'bossDefeated':
        sfx.good();
        timeouts.after(sfx.flag, 250);
        break;
      case 'zapWarning':
        tone(200, 0.3, 'sine', 0.05);
        break;
      case 'zap':
        tone(90, 0.25, 'sawtooth', 0.1);
        break;
      case 'orbLanded':
        tone(880, 0.1, 'triangle', 0.08);
        break;
    }
  };
  const [game] = useState(() => new KingdomGame({ plan, level }));
  /* The game is made once; it calls the newest handler, given on every render */
  useLayoutEffect(() => {
    game.listen(onEvent);
  });
  /* The content's language changed: the next world plays its messages */
  useLayoutEffect(() => {
    game.setPlan(plan);
  }, [game, plan]);

  const scanOf = useCallback(
    (message: KingdomMessage) => scanMessage(message, { impersonationSign: content.impersonationSign }),
    [content],
  );

  /* ===== The map and the worlds ===== */
  const choose = (world: WorldIndex) => {
    setChosen(world);
    tone(660 + world * 90, 0.06, 'triangle', 0.06);
  };
  const toMap = () => {
    game.toMap();
    setScreen({ kind: 'map' });
    setLine(null);
    choose(lastOpenWorld(finished, allOpen));
  };
  const isOpen = (world: WorldIndex) => isWorldOpen(world, finished, allOpen);
  const play = (world: WorldIndex) => {
    game.startWorld(world);
    lens.start();
    setLensOn(true);
    setScreen({ kind: 'play' });
    const intro = plan.introOf(world);
    say(intro.title, intro.text, 'good', INTRO_MS);
    sfx.flag();
  };
  const onMapKey = (key: MapKey) => {
    if (key === 'play') {
      if (isOpen(chosen)) play(chosen);
    } else choose(Math.max(0, Math.min(WORLD_COUNT - 1, chosen + (key === 'next' ? 1 : -1))) as WorldIndex);
  };
  const toggleLens = () => {
    lens.toggle();
    setLensOn(lens.on);
  };

  const start = () => {
    game.newRun(level);
    resetXp();
    setResult(null);
    setPhase('game');
    toMap();
    if (!supported) say(t('beeKingdom.no3d.title'), t('beeKingdom.no3d.text'), 'bad', NO_3D_MS);
    requestAnimationFrame(() => {
      const top = gameRef.current?.getBoundingClientRect().top ?? 0;
      window.scrollTo({
        top: top + window.scrollY - 8,
        behavior: prefersReducedMotion() ? 'auto' : 'smooth',
      });
    });
  };
  const finish = () => {
    saveXp(addXp(END_XP + game.nectarTotal));
    setResult({
      nectar: game.nectarTotal,
      blocked: game.blocked,
      accepted: game.accepted,
      mistakes: [...game.mistakes],
    });
    setPhase('end');
    window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
  };

  const world = content.worlds[chosen];
  const cleared = screen.kind === 'clear' ? screen.result : null;
  const nextWorld = cleared && cleared.world + 1 < WORLD_COUNT ? content.worlds[cleared.world + 1] : null;

  return (
    <>
      <title>{t('beeKingdom.pageTitle')}</title>
      <Sky />
      <StageHeader unit={unit} stage={stage} xp={xp} onHelp={setHelpOpen} />
      <main className="stage">
        {phase === 'brief' && (
          <KingdomBrief
            stage={stage}
            text={content.brief}
            lang={lang}
            level={level}
            onLevel={setLevel}
            onStart={start}
          />
        )}

        {/* Always there: the game's time runs from the page's start */}
        <section className={phase === 'game' ? 'game on' : 'game'} id="game" ref={gameRef}>
          <div className="screen" id="screen" ref={screenRef}>
            <KingdomArena
              game={game}
              lens={lens}
              shown={phase === 'game'}
              paused={helpOpen}
              chosen={chosen}
              finished={finished}
              allOpen={allOpen}
              pictures={pictures}
              scanOf={scanOf}
              messagesLang={messagesLang}
              onMapKey={onMapKey}
              onLensKey={toggleLens}
              onScanned={() => {
                tone(1400, 0.05, 'sine', 0.04);
              }}
              supported={supported}
            />
            <GameMessage line={line} />
            {phase === 'game' && screen.kind === 'play' && (
              <button
                type="button"
                id="lensBtn"
                className="lensBtn"
                aria-pressed={lensOn}
                onClick={toggleLens}
              >
                {lensOn ? t('beeKingdom.lens.on') : t('beeKingdom.lens.off')}
              </button>
            )}
            {phase === 'game' && screen.kind === 'map' && (
              <WorldMapBar
                chosen={chosen}
                name={world.name}
                open={isOpen(chosen)}
                onChoose={choose}
                onPlay={() => {
                  play(chosen);
                }}
              />
            )}
            {screen.kind === 'over' && (
              <GameCard title={t('beeKingdom.over.title')}>
                <p>{t('beeKingdom.over.text')}</p>
                <button
                  type="button"
                  className="btn"
                  id="retry"
                  onClick={() => {
                    play(game.world);
                  }}
                >
                  {t('beeKingdom.over.retry')}
                </button>
              </GameCard>
            )}
            {cleared && (
              <GameCard title={content.worlds[cleared.world].completed}>
                <div className="row">
                  <span>{t('beeKingdom.hud.nectar', { count: cleared.nectar })}</span>
                  <span>
                    {t('beeKingdom.world.correct', { good: cleared.correct, total: cleared.total })}
                  </span>
                </div>
                {nextWorld && <p>{t('beeKingdom.world.newWorld', { name: nextWorld.name })}</p>}
                <div className="row">
                  {nextWorld && (
                    <button
                      type="button"
                      className="btn"
                      id="nextW"
                      onClick={() => {
                        const next = game.nextWorld;
                        if (next !== null) play(next);
                      }}
                    >
                      {t('beeKingdom.world.next')}
                    </button>
                  )}
                  <button
                    type="button"
                    className="btn"
                    id="fin"
                    style={nextWorld ? { background: '#fff', color: '#2D2545' } : undefined}
                    onClick={finish}
                  >
                    {t('beeKingdom.world.summary')}
                  </button>
                </div>
              </GameCard>
            )}
          </div>
          <TouchPad game={game} />
        </section>

        {phase === 'end' && result && (
          <KingdomEnd
            unitId={unit.id}
            stage={stage}
            result={result}
            lesson={plan.lesson}
            xp={xp}
            messagesLang={messagesLang}
            lessonLang={lessonLang}
            onPlayAgain={start}
          />
        )}
      </main>
      <BeePictureSheet look={look} onChange={setPictures} />
      {unlocked.length > 0 && <UnlockDialog items={unlocked} onClose={closeUnlocked} />}
    </>
  );
}
