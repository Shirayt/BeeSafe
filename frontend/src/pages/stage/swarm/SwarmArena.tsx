import { useEffect, useEffectEvent, useRef, type PointerEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { drawArena, type Palette, type Sprites } from './swarm-draw.ts';
import { MAX_FRAME, type Direction, type SwarmGame } from './swarm-game.ts';

/** The keys that move QueenB: arrows, WASD, and the same keys on a Hebrew keyboard */
const KEY_DIRECTIONS: Readonly<Record<string, Direction>> = {
  ArrowLeft: 'L',
  a: 'L',
  A: 'L',
  ש: 'L',
  ArrowRight: 'R',
  d: 'R',
  D: 'R',
  ג: 'R',
  ArrowUp: 'U',
  w: 'U',
  W: 'U',
  "'": 'U',
  ArrowDown: 'D',
  s: 'D',
  S: 'D',
  ד: 'D',
};
/* On another keyboard layout (Arabic…) WASD by their place on the keyboard */
const CODE_DIRECTIONS: Readonly<Record<string, Direction>> = { KeyA: 'L', KeyD: 'R', KeyW: 'U', KeyS: 'D' };
const directionOf = (event: KeyboardEvent): Direction | undefined =>
  KEY_DIRECTIONS[event.key] ?? CODE_DIRECTIONS[event.code];

/** The sharpest the canvas is drawn */
const MAX_PIXEL_RATIO = 2.5;

/** The theme's colours, as the page's CSS computes them now */
function readPalette(dark: boolean): Palette {
  const probe = document.createElement('span');
  document.body.append(probe);
  const colour = (value: string) => {
    probe.style.color = value;
    return getComputedStyle(probe).color;
  };
  const palette = {
    card: colour('var(--card)'),
    ink: colour('var(--ink)'),
    line: colour('var(--line)'),
    soft: colour('var(--soft)'),
    honey: colour('light-dark(#8A5700,#FFD95A)'),
    dark,
  };
  probe.remove();
  return palette;
}

/** The fonts of the friend's name and of the floating numbers, so the canvas measures its texts right */
async function loadCanvasFonts(friend: string) {
  try {
    await document.fonts.load('700 18px Rubik', friend);
    await document.fonts.load('800 15px Rubik', friend);
    await document.fonts.load('800 22px Nunito', '+2');
  } catch {
    /* The browser draws in another font */
  }
}

export interface SwarmArenaProps {
  game: SwarmGame;
  sprites: Sprites | null;
  dark: boolean;
  /** The width the pictures of QueenB and the friend should have, in device pixels, when the arena's size changes */
  onSpriteWidth: (width: number) => void;
  /** P or Escape */
  onPauseKey: () => void;
  /** The tab was hidden, or the window lost focus */
  onAway: () => void;
}

/**
 * The canvas of stage 4: its size, the pointer and the keys, and a frame of the game on every frame of the screen,
 * all started here and stopped when the game or the page closes
 */
export function SwarmArena({ game, sprites, dark, onSpriteWidth, onPauseKey, onAway }: SwarmArenaProps) {
  const { t, i18n } = useTranslation();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  /* The loop reads the newest of these on every frame */
  const spritesRef = useRef<Sprites | null>(sprites);
  const paletteRef = useRef<Palette | null>(null);
  const dirRef = useRef<CanvasDirection>(i18n.dir());
  const spriteWidth = useEffectEvent(onSpriteWidth);
  const pauseKey = useEffectEvent(onPauseKey);
  const away = useEffectEvent(onAway);

  useEffect(() => {
    spritesRef.current = sprites;
  }, [sprites]);
  useEffect(() => {
    dirRef.current = i18n.dir();
  });
  /* The page sets the theme in its own effect, after this one: the loop reads the colours on its next frame */
  const darkRef = useRef(dark);
  useEffect(() => {
    darkRef.current = dark;
    paletteRef.current = null;
  }, [dark]);

  /* The size: drawn in CSS pixels, sharp on screens with more pixels */
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const resize = () => {
      if (!canvas.clientWidth) return;
      const ratio = Math.min(MAX_PIXEL_RATIO, window.devicePixelRatio || 1);
      canvas.width = Math.round(canvas.clientWidth * ratio);
      canvas.height = Math.round(canvas.clientHeight * ratio);
      canvas.getContext('2d')?.setTransform(ratio, 0, 0, ratio, 0, 0);
      game.resize(canvas.clientWidth, canvas.clientHeight);
      spriteWidth(Math.round(game.fSize * ratio * 1.5));
    };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    return () => {
      observer.disconnect();
    };
  }, [game]);

  /* The loop: one step of the game on every frame, with the frame's real time (at most MAX_FRAME), and a drawing */
  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    let frame = 0;
    let last = 0;
    let stopped = false;
    const loop = (ms: number) => {
      const now = ms / 1000;
      /* The first frame after "fly!" or a pause only starts the count, as a pause is not a long frame */
      if (game.state !== 'play') last = 0;
      else if (last) {
        const dt = Math.min(MAX_FRAME, now - last);
        if (dt > 0) game.step(dt);
      }
      last = game.state === 'play' ? now : 0;
      paletteRef.current ??= readPalette(darkRef.current);
      if (ctx && game.width)
        drawArena(ctx, game, paletteRef.current, spritesRef.current ?? NO_SPRITES, now, dirRef.current);
      if (game.state !== 'over') frame = requestAnimationFrame(loop);
    };
    void loadCanvasFonts(game.squad.friend).then(() => {
      if (!stopped) frame = requestAnimationFrame(loop);
    });
    return () => {
      stopped = true;
      cancelAnimationFrame(frame);
    };
  }, [game]);

  /* The keys: on the whole page while the game is shown */
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target instanceof Element ? event.target : null;
      if (target?.closest('input, textarea')) return;
      /* The code, not the key: P on any keyboard layout (on a Hebrew one it is פ) */
      if (event.code === 'KeyP' || event.key === 'Escape') {
        if (game.state === 'play' || game.state === 'pause') {
          pauseKey();
          event.preventDefault();
        }
        return;
      }
      const direction = directionOf(event);
      if (direction && game.state === 'play') {
        game.press(direction, true);
        event.preventDefault();
      }
      if (event.key === ' ' && game.state === 'play' && !target?.closest('button')) {
        event.preventDefault();
        if (!event.repeat) game.shootHoney();
      }
    };
    const onKeyUp = (event: KeyboardEvent) => {
      const direction = directionOf(event);
      if (direction) game.press(direction, false);
    };
    const onVisibility = () => {
      if (document.hidden) away();
    };
    const onBlur = () => {
      away();
    };
    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('keyup', onKeyUp);
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('blur', onBlur);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('keyup', onKeyUp);
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('blur', onBlur);
    };
  }, [game]);

  /** The point under the pointer or the finger, in the arena */
  const pointAt = (event: PointerEvent<HTMLCanvasElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    return { x: event.clientX - box.left, y: event.clientY - box.top };
  };

  return (
    <canvas
      ref={canvasRef}
      id="arena"
      role="img"
      aria-label={t('swarm.game.label')}
      onPointerMove={(event) => {
        /* A finger moves QueenB only while it touches */
        if (event.pointerType !== 'mouse' && event.buttons === 0) return;
        game.pointAt(pointAt(event));
      }}
      onPointerDown={(event) => {
        game.pointAt(pointAt(event));
        event.currentTarget.setPointerCapture(event.pointerId);
      }}
    />
  );
}

const NO_SPRITES: Sprites = { queen: [], friendSad: [], friendJoy: [] };
