/* Stage 4's drawing: the arena on every frame, and the small scene at the end. Nothing here
   changes the game */
import { drawHoneyShot, drawSlideOff, drawSplash, statementAlpha, type HoneyColours } from './honey-draw.ts';
import {
  clamp,
  FLOATER_SECONDS,
  GONE_SECONDS,
  POP_SECONDS,
  type Bubble,
  type SwarmGame,
} from './swarm-game.ts';

/** The theme's colours, read from the page's CSS, so light and dark both work */
export interface Palette {
  card: string;
  ink: string;
  line: string;
  soft: string;
  honey: string;
  honeyFluid: HoneyColours;
  dark: boolean;
}

/** Two wing positions of a drawing; a frame not drawn yet is missing */
export type SpriteFrames = readonly (CanvasImageSource | undefined)[];

export interface Sprites {
  queen: SpriteFrames;
  friendSad: SpriteFrames;
  friendJoy: SpriteFrames;
}

/** A sprite's height for its width: QueenB's drawing is 200 × 215 */
export const SPRITE_RATIO = 215 / 200;

type Context = CanvasRenderingContext2D;

function roundRect(ctx: Context, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

/** How much wider and lower a bubble is `t` seconds after something soft hit it: it wobbles as jelly, and settles */
const jelly = (t: number) => 0.09 * Math.sin(t * 24) * Math.exp(-6 * t);

function drawBubble(
  ctx: Context,
  game: SwarmGame,
  b: Bubble,
  palette: Palette,
  now: number,
  selected: boolean,
  dir: CanvasDirection,
) {
  const { grace, life } = game.rules;
  let alpha = 1;
  let scale = 1;
  /* It fades in during the grace time */
  if (b.st !== 'pop') alpha = Math.min(1, b.age / Math.max(0.15, grace));
  if (b.st === 'pop') {
    const k = b.pt / POP_SECONDS;
    alpha = b.honey ? statementAlpha(b.pt) : 1 - k;
    scale = b.fade || b.honey ? 1 : 1 + k * 0.25;
  }
  /* And out at the end of its life */
  if (b.st !== 'pop' && b.age > life - 0.8) alpha = Math.min(alpha, (life - b.age) / 0.8);
  const still = game.reducedMotion();
  const wob = still ? 0 : Math.sin(now * 1.7 + b.ph);
  const squash = still || b.slide === undefined ? 0 : jelly(b.slide);
  ctx.save();
  ctx.globalAlpha = clamp(alpha, 0, 1);
  ctx.translate(b.x, b.y + wob * 3);
  ctx.rotate(wob * 0.025);
  ctx.scale(scale + squash, scale - squash);
  /* Helpful and harmful look the same until touched; the colour comes after. Under honey it stays as it was */
  const popped = b.st === 'pop' && !b.fade && !b.honey;
  const fill = popped ? (b.good ? '#CFF5EE' : '#FFE1D6') : palette.card;
  const edge = popped ? (b.good ? '#1C8379' : '#C2410C') : palette.line;
  const ink = popped ? '#2D2545' : palette.ink;
  ctx.shadowColor = palette.dark ? 'rgba(0,0,0,.45)' : 'rgba(80,60,160,.18)';
  ctx.shadowBlur = 10;
  ctx.shadowOffsetY = 4;
  roundRect(ctx, -b.w / 2, -b.h / 2, b.w, b.h, b.h / 2);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.shadowColor = 'transparent';
  roundRect(ctx, -b.w / 2, -b.h / 2, b.w, b.h, b.h / 2);
  ctx.lineWidth = 2;
  ctx.strokeStyle = edge;
  ctx.stroke();
  if (selected) {
    ctx.save();
    ctx.setLineDash([5, 4]);
    ctx.lineWidth = 3;
    ctx.strokeStyle = palette.honey;
    roundRect(ctx, -b.w / 2 - 5, -b.h / 2 - 5, b.w + 10, b.h + 10, b.h / 2 + 5);
    ctx.stroke();
    ctx.restore();
  }
  ctx.fillStyle = ink;
  ctx.font = `700 ${String(b.fs)}px Rubik, Nunito, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.direction = dir;
  const lh = b.fs * 1.3;
  const y0 = (-(b.lines.length - 1) * lh) / 2;
  b.lines.forEach((line, i) => {
    ctx.fillText(line, 0, y0 + i * lh);
  });
  if (b.honey) {
    ctx.globalAlpha = 1;
    drawSplash(ctx, b, palette.honeyFluid, still);
  }
  if (b.slide !== undefined && b.st === 'live') drawSlideOff(ctx, b, b.slide, palette.honeyFluid, still);
  ctx.restore();
}

/**
 * A small bee seen from the front, `2.5 * s` px wide, centred on x, y. Its wings flap every .18 s, squashing toward
 * the bottom of the picture
 */
export function drawBee(
  ctx: Context,
  x: number,
  y: number,
  s: number,
  now: number,
  i: number,
  { still = false, reducedMotion = false }: { still?: boolean; reducedMotion?: boolean } = {},
) {
  const d = s * 2.5;
  const k = d / 64;
  ctx.save();
  ctx.translate(x, y + (reducedMotion || still ? 0 : Math.sin(now * 9 + i) * 1.5));
  ctx.scale(k, k);
  ctx.translate(-32, -32);
  const ph = ((now + i * 0.073) / 0.18) % 1;
  const flap = reducedMotion ? 1 : 1 - 0.45 * (1 - Math.abs(1 - 2 * ph));
  ctx.save();
  /* The wings squash toward the bottom of the picture */
  ctx.translate(0, 64);
  ctx.scale(1, flap);
  ctx.translate(0, -64);
  ctx.fillStyle = 'rgba(255,255,255,.85)';
  ctx.strokeStyle = '#6F819F';
  ctx.lineWidth = 1.5;
  for (const wx of [22, 42]) {
    ctx.beginPath();
    ctx.ellipse(wx, 18, 11, 14, 0, 0, 7);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
  ctx.fillStyle = '#FFC73A';
  ctx.strokeStyle = '#402712';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(32, 38, 18, 16, 0, 0, 7);
  ctx.fill();
  ctx.stroke();
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(18, 36);
  ctx.lineTo(46, 36);
  ctx.moveTo(16, 44);
  ctx.lineTo(48, 44);
  ctx.stroke();
  ctx.fillStyle = '#2C1E13';
  for (const ex of [26, 38]) {
    ctx.beginPath();
    ctx.arc(ex, 31, 2.6, 0, 7);
    ctx.fill();
  }
  ctx.globalAlpha *= 0.8;
  ctx.fillStyle = '#F197C2';
  for (const cx of [22, 42]) {
    ctx.beginPath();
    ctx.arc(cx, 36, 2.4, 0, 7);
    ctx.fill();
  }
  ctx.restore();
}

/** One of two wing frames, `size` wide, its middle a little above x, y. False when the picture is not ready */
export function drawSprite(
  ctx: Context,
  frames: SpriteFrames,
  x: number,
  y: number,
  size: number,
  now: number,
  { facing = 1, reducedMotion = false }: { facing?: 1 | -1; reducedMotion?: boolean } = {},
): boolean {
  const image = frames[reducedMotion ? 0 : Math.floor(now / 0.07) % 2] ?? frames[0];
  if (!image) return false;
  ctx.save();
  ctx.translate(x, y);
  if (facing < 0) ctx.scale(-1, 1);
  ctx.drawImage(image, -size / 2, -size * SPRITE_RATIO * 0.55, size, size * SPRITE_RATIO);
  ctx.restore();
  return true;
}

function drawFriend(
  ctx: Context,
  game: SwarmGame,
  palette: Palette,
  sprites: Sprites,
  now: number,
  dir: CanvasDirection,
) {
  const f = game.f;
  if (!f) return;
  const reducedMotion = game.reducedMotion();
  const fs = game.fSize;
  const bob = reducedMotion ? 0 : Math.sin(now * 2.2) * 2;
  /* A soft pulsing ring, so she is easy to find */
  if (game.phase === 'friend') {
    const p = reducedMotion ? 0.5 : (Math.sin(now * 4) + 1) / 2;
    ctx.save();
    ctx.strokeStyle = '#3FC0B2';
    ctx.globalAlpha = 0.35 + p * 0.4;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(f.x, f.y, fs * (0.7 + p * 0.12), 0, 7);
    ctx.stroke();
    ctx.restore();
  }
  ctx.save();
  ctx.globalAlpha = Math.min(1, f.t / 0.5);
  const sad = drawSprite(ctx, sprites.friendSad, f.x, f.y + bob, fs, now * 0.6, { reducedMotion });
  /* Her face turns happy */
  if (f.joy > 0) {
    ctx.globalAlpha = f.joy;
    drawSprite(ctx, sprites.friendJoy, f.x, f.y + bob, fs, now * 0.6, { reducedMotion });
  }
  if (!sad) {
    ctx.fillStyle = '#B9A6FF';
    ctx.beginPath();
    ctx.arc(f.x, f.y, fs * 0.4, 0, 7);
    ctx.fill();
  }
  /* Her name on a pill under her */
  const name = game.squad.friend;
  ctx.globalAlpha = Math.min(1, f.t / 0.5);
  ctx.font = '800 15px Rubik, Nunito, sans-serif';
  ctx.direction = dir;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const tw = ctx.measureText(name).width + 18;
  const ny = f.y + fs * 0.62;
  roundRect(ctx, f.x - tw / 2, ny - 12, tw, 24, 12);
  ctx.fillStyle = palette.card;
  ctx.fill();
  ctx.strokeStyle = palette.line;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = palette.ink;
  ctx.fillText(name, f.x, ny + 1);
  ctx.restore();
}

/** The arena, at `now` seconds */
export function drawArena(
  ctx: Context,
  game: SwarmGame,
  palette: Palette,
  sprites: Sprites,
  now: number,
  dir: CanvasDirection,
) {
  const reducedMotion = game.reducedMotion();
  ctx.clearRect(0, 0, game.width, game.height);
  ctx.save();
  if (game.shake > 0) {
    const m = game.shake * 20;
    ctx.translate((game.random() - 0.5) * m, (game.random() - 0.5) * m);
  }
  const selected = game.honeyTarget();
  for (const b of game.bubbles) if (!b.honey) drawBubble(ctx, game, b, palette, now, b === selected, dir);
  /* The splashes last, over the bubbles next to them */
  for (const b of game.bubbles) if (b.honey) drawBubble(ctx, game, b, palette, now, false, dir);
  drawFriend(ctx, game, palette, sprites, now, dir);
  /* A small bee is 26 px next to a 56 px QueenB */
  const bs = (game.qSize * 26) / 56 / 2.5;
  game.bees.forEach((b, i) => {
    drawBee(ctx, b.x, b.y, bs, now, i, { still: game.phase !== 'circle', reducedMotion });
  });
  for (const g of game.gone) {
    ctx.save();
    ctx.globalAlpha = 1 - g.t / GONE_SECONDS;
    drawBee(ctx, g.x, g.y, bs, now, 9, { reducedMotion });
    ctx.restore();
  }
  const q = game.q;
  if (!drawSprite(ctx, sprites.queen, q.x, q.y, game.qSize, now, { facing: q.facing, reducedMotion })) {
    ctx.fillStyle = '#FFD23F';
    ctx.beginPath();
    ctx.arc(q.x, q.y, game.qSize * 0.4, 0, 7);
    ctx.fill();
  }
  for (const shot of game.shots) drawHoneyShot(ctx, shot, game.qSize, palette.honeyFluid);
  /* "+2" and "−2" */
  for (const f of game.fx) {
    ctx.save();
    ctx.globalAlpha = 1 - f.t / FLOATER_SECONDS;
    ctx.font = `800 ${String(game.bubbleFontSize + 4)}px Nunito, Rubik, sans-serif`;
    ctx.textAlign = 'center';
    ctx.direction = 'ltr';
    ctx.lineWidth = 4;
    ctx.strokeStyle = palette.card;
    ctx.fillStyle = f.good ? (palette.dark ? '#5FD8C8' : '#1C8379') : palette.dark ? '#FF9466' : '#C2410C';
    ctx.strokeText(f.txt, f.x, f.y - f.t * 30);
    ctx.fillText(f.txt, f.x, f.y - f.t * 30);
    ctx.restore();
  }
  ctx.restore();
}

/** The end's scene, `size` px square: the happy friend and her bees going round her */
export function drawEndScene(
  ctx: Context,
  size: number,
  bees: number,
  happyFriend: SpriteFrames,
  now: number,
  reducedMotion: boolean,
) {
  ctx.clearRect(0, 0, size, size);
  const mid = size / 2;
  const count = Math.min(16, Math.max(6, bees));
  drawSprite(ctx, happyFriend, mid, mid, size * 0.44, now, { reducedMotion });
  for (let i = 0; i < count; i++) {
    const angle = (i * Math.PI * 2) / count + (reducedMotion ? 0 : (now * Math.PI * 2) / 9);
    const radius = size * (i % 2 ? 0.41 : 0.35);
    drawBee(ctx, mid + Math.cos(angle) * radius, mid + Math.sin(angle) * radius, size * 0.045, now, i, {
      reducedMotion,
    });
  }
}
