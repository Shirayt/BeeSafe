import { useCallback, useEffect, useEffectEvent, useMemo, useRef, useState, type PointerEvent } from 'react';
import { useTranslation } from 'react-i18next';
import type { KingdomMessage } from '../../../content/types.ts';
import { useArrows } from '../../../i18n/arrows.ts';
import type { LangAttributes } from '../../../i18n/lang-attributes.ts';
import type { BeePictures } from './bee-model.ts';
import { FixedStep } from './fixed-step.ts';
import { FrameStore, useFrameStore } from './frame-store.ts';
import type { HeldKeys, KingdomGame } from './kingdom-game.ts';
import { KingdomHud, type HudView } from './KingdomHud.tsx';
import { KingdomView } from './kingdom-view.ts';
import type { LensScan } from './lens-scan.ts';
import { MessageBubble, type BubbleView } from './MessageBubble.tsx';
import type { TruthLens } from './truth-lens.ts';
import { isWorldOpen } from './world-progress.ts';
import type { WorldIndex } from './worlds.ts';

/** The keys that move QueenB: arrows, WASD, space and Z */
const KEY_MOVES: Readonly<Record<string, keyof HeldKeys>> = {
  ArrowLeft: 'L',
  a: 'L',
  A: 'L',
  ArrowRight: 'R',
  d: 'R',
  D: 'R',
  ArrowUp: 'J',
  w: 'J',
  W: 'J',
  ' ': 'J',
  z: 'J',
  Z: 'J',
};
/* On another keyboard layout (Hebrew, Arabic…) the same keys, by their place on the keyboard */
const CODE_MOVES: Readonly<Record<string, keyof HeldKeys>> = { KeyA: 'L', KeyD: 'R', KeyW: 'J', KeyZ: 'J' };
const moveOf = (event: KeyboardEvent): keyof HeldKeys | undefined =>
  KEY_MOVES[event.key] ?? CODE_MOVES[event.code];

/** The bubble keeps this far from the screen's sides, and this far under its top (in CSS pixels) */
const BUBBLE_MARGIN = 6;
const BUBBLE_TOP = 40;
/** The bubble stands this high over its creature, in the world's units */
const BUBBLE_LIFT = 0.55;

export type MapKey = 'play' | 'next' | 'back';

export interface KingdomArenaProps {
  game: KingdomGame;
  lens: TruthLens;
  /** The game's section is shown: not the brief, not the end */
  shown: boolean;
  /** "How to play" is open over the game: its time stands */
  paused: boolean;
  /** The world chosen on the map */
  chosen: WorldIndex;
  /** How many worlds are finished, and whether the map's switch opens them all */
  finished: number;
  allOpen: boolean;
  pictures: BeePictures | null;
  /** What the lens shows in a message */
  scanOf: (message: KingdomMessage) => LensScan;
  /** lang and dir of the messages */
  messagesLang: LangAttributes;
  /** Enter and the arrows on the map */
  onMapKey: (key: MapKey) => void;
  /** L in a world */
  onLensKey: () => void;
  /** The lens came onto a bubble */
  onScanned: () => void;
  /** The browser can draw the 3D (KingdomView.isSupported()) */
  supported: boolean;
}

/**
 * The 3D screen of stage 2 and what is over it: the lens's ring, the HUD and the message bubble. The game steps
 * here 60 times a second from the moment the page opens; it is drawn only while it is shown
 */
export function KingdomArena({
  game,
  lens,
  shown,
  paused,
  chosen,
  finished,
  allOpen,
  pictures,
  scanOf,
  messagesLang,
  onMapKey,
  onLensKey,
  onScanned,
  supported,
}: KingdomArenaProps) {
  const { t } = useTranslation();
  const arrows = useArrows();
  const hostRef = useRef<HTMLDivElement>(null);
  const ringRef = useRef<HTMLDivElement>(null);
  const viewRef = useRef<KingdomView | null>(null);
  const [hudStore] = useState(() => new FrameStore<HudView | null>(null));
  const [bubbleStore] = useState(() => new FrameStore<BubbleView | null>(null));
  const bubble = useFrameStore(bubbleStore);
  /* Where the bubble's creature is, in the game; and the bubble itself, when it is shown */
  const bubbleTargetRef = useRef<{ x: number; y: number } | null>(null);
  const bubbleElementRef = useRef<HTMLDivElement | null>(null);

  /* The loop reads the newest of these on every frame */
  const shownRef = useRef(shown);
  const pausedRef = useRef(paused);
  const chosenRef = useRef(chosen);
  useEffect(() => {
    shownRef.current = shown;
    pausedRef.current = paused;
    chosenRef.current = chosen;
  });
  /* A key held when the game stops is let go on the dialog, or not at all */
  useEffect(() => {
    if (paused) game.releaseKeys();
  }, [game, paused]);
  const mapKey = useEffectEvent(onMapKey);
  const lensKey = useEffectEvent(onLensKey);
  const scanned = useEffectEvent(onScanned);
  const arrowKeys = useEffectEvent(() => arrows);

  /** Puts the bubble over its creature, inside the screen */
  const placeBubble = useCallback((element: HTMLDivElement | null) => {
    bubbleElementRef.current = element;
    const view = viewRef.current;
    const host = hostRef.current;
    const target = bubbleTargetRef.current;
    if (!element || !view || !host || !target) return;
    const { x, y } = view.gameToScreen(target.x, target.y, BUBBLE_LIFT);
    const half = element.offsetWidth / 2;
    const left = Math.max(half + BUBBLE_MARGIN, Math.min(host.clientWidth - half - BUBBLE_MARGIN, x));
    element.style.left = `${String(left)}px`;
    element.style.top = `${String(Math.max(element.offsetHeight + BUBBLE_TOP, y))}px`;
  }, []);

  /* The view, its size and the loop: made with the arena, and everything they hold let go with it */
  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    let view: KingdomView | null = null;
    if (supported)
      try {
        view = new KingdomView(host);
      } catch (error) {
        console.error('Could not start the 3D scene:', error);
      }
    viewRef.current = view;
    const resize = () => {
      view?.resize(host.clientWidth, host.clientHeight);
    };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(host);

    /** After a drawing: the ring, the HUD and the bubble, from the game and the lens */
    const overlay = () => {
      const ring = ringRef.current;
      if (ring) {
        const on = game.state === 'play' && lens.shown;
        ring.style.display = on ? '' : 'none';
        if (on) {
          ring.style.left = `${String(lens.x - lens.r)}px`;
          ring.style.top = `${String(lens.y - lens.r)}px`;
          ring.style.width = `${String(2 * lens.r)}px`;
          ring.style.height = `${String(2 * lens.r)}px`;
        }
      }
      hudStore.set(game.state === 'map' ? null : hudOf(game));
      const creature = game.state === 'play' ? game.nearestCreature() : null;
      if (!creature) {
        bubbleTargetRef.current = null;
        bubbleStore.set(null);
        return;
      }
      const id = game.creatures.indexOf(creature);
      bubbleTargetRef.current = { x: creature.x + 8, y: creature.y };
      const element = bubbleElementRef.current;
      const before = bubbleStore.get();
      /* The lens reads the bubble shown; a new bubble is read from the next frame */
      let reads = false;
      if (element && before?.id === id) {
        placeBubble(element);
        const box = element.getBoundingClientRect();
        const screen = host.getBoundingClientRect();
        reads = lens.reads({
          left: box.left - screen.left,
          top: box.top - screen.top,
          right: box.right - screen.left,
          bottom: box.bottom - screen.top,
        });
        if (reads && !before.scanned) scanned();
      }
      bubbleStore.set({
        id,
        message: creature.message,
        scanned: reads,
        dark: game.layout.theme === 'night' && !reads,
      });
    };

    const clock = new FixedStep();
    let frame = 0;
    const loop = (now: number) => {
      const steps = clock.advance(now);
      if (!pausedRef.current) for (let i = 0; i < steps; i++) game.step();
      if (view && shownRef.current) {
        view.draw(game, chosenRef.current, lens);
        overlay();
      }
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      viewRef.current = null;
      view?.dispose();
    };
  }, [game, lens, supported, hudStore, bubbleStore, placeBubble]);

  /* QueenB's pictures, when they are made and when her look changes */
  useEffect(() => {
    if (pictures) viewRef.current?.setPictures(pictures);
  }, [pictures]);

  /* The open worlds on the map */
  useEffect(() => {
    viewRef.current?.showOpen((world) => isWorldOpen(world, finished, allOpen));
  }, [finished, allOpen]);

  /* The keys: on the whole page while the game is shown */
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (!shownRef.current) return;
      const move = moveOf(event);
      if (move) {
        game.press(move, true);
        event.preventDefault();
      }
      if (game.state === 'map') {
        const { nextKey, backKey } = arrowKeys();
        if (event.key === 'Enter') {
          event.preventDefault();
          mapKey('play');
        }
        if (event.key === nextKey) mapKey('next');
        if (event.key === backKey) mapKey('back');
      }
      /* The code, not the key: L on any keyboard layout */
      if (event.code === 'KeyL' && game.state === 'play') lensKey();
    };
    const onKeyUp = (event: KeyboardEvent) => {
      const move = moveOf(event);
      if (move) game.press(move, false);
    };
    const onBlur = () => {
      game.releaseKeys();
    };
    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, [game]);

  /** The lens goes where the pointer or the finger is */
  const pointLens = (event: PointerEvent<HTMLDivElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    lens.pointAt({ x: event.clientX - box.left, y: event.clientY - box.top });
  };

  const scan = useMemo(() => (bubble ? scanOf(bubble.message) : null), [bubble, scanOf]);

  return (
    <>
      <div
        ref={hostRef}
        id="host"
        role="img"
        aria-label={t('beeKingdom.game.label')}
        style={{ position: 'relative', touchAction: 'none' }}
        onPointerMove={pointLens}
        onPointerDown={pointLens}
      >
        {!supported ? (
          <p style={{ padding: 20, textAlign: 'center' }}>{t('beeKingdom.no3d.unsupported')}</p>
        ) : (
          <div ref={ringRef} className="lensRing" style={{ display: 'none' }}>
            <span>{t('beeKingdom.lens.name')}</span>
          </div>
        )}
      </div>
      <KingdomHud store={hudStore} />
      {bubble && scan && (
        <MessageBubble key={bubble.id} ref={placeBubble} bubble={bubble} scan={scan} lang={messagesLang} />
      )}
    </>
  );
}

/** The HUD of the world played */
function hudOf(game: KingdomGame): HudView {
  const { boss } = game;
  return {
    hearts: game.hearts,
    slots: Math.max(game.hearts, game.rules.hearts),
    nectar: game.nectar,
    decided: game.creatures.filter((creature) => creature.state !== 'live').length,
    creatures: game.creatures.length,
    progress: Math.min(100, (game.player.x / game.goal) * 100),
    boss: boss && {
      hits: boss.max - Math.max(0, boss.hp),
      total: boss.max,
      left: Math.max(0, (boss.hp / boss.max) * 100),
    },
  };
}
