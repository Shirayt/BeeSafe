/* Stage 4's honey: the drop in flight, and its splash on a statement. Only drawing: every shape comes from the shot's or
   the bubble's own time, so a pause freezes it, and nothing here is kept between frames or changes the game */
import {
  clamp,
  HONEY_POP_SECONDS,
  HONEY_SLIDE_SECONDS,
  type Bubble,
  type HoneyShot,
  type Point,
} from './swarm-game.ts';

/** The honey's colours, from theme.css (--honey-fluid-…) */
export interface HoneyColours {
  light: string;
  body: string;
  amber: string;
  rim: string;
  shine: string;
  glow: string;
  shadow: string;
  spark: string;
  /** The body's colour with no alpha, for the trail's end: a canvas fades to `transparent` through grey */
  clear: string;
}

type Context = CanvasRenderingContext2D;
type Span = readonly [from: number, to: number];

const TAU = Math.PI * 2;

/** The splash's timeline, in seconds after the hit. It ends with HONEY_POP_SECONDS */
const SPIKES_OUT: Span = [0, 0.09];
const SPIKES_BACK: Span = [0.1, 0.36];
const STATEMENT_FADE: Span = [0.34, 0.56];
const DROPS_FADE: Span = [0.34, 0.58];
const HONEY_FADE: Span = [0.42, 0.64];
const SPARKS_IN: Span = [0.42, 0.54];
const SPARKS_OUT: Span = [0.62, HONEY_POP_SECONDS];
/** The honey that slides off a helpful bubble, in seconds after it landed */
const SLIDE_DOWN: Span = [0.1, HONEY_SLIDE_SECONDS];
const SLIDE_FADE: Span = [0.32, HONEY_SLIDE_SECONDS];
/** The honey is already a little spread on the first frame, and covers the statement after SPREAD_SECONDS */
const SPREAD_START = 0.02;
const SPREAD_SECONDS = 0.22;
const DRIP_START = 0.1;
const DRIP_SECONDS = 0.6;

const SPIKE_COUNT = 11;
const DRIP_COUNT = 4;
const DROP_COUNT = 11;
const SPARK_COUNT = 7;
const BEAD_COUNT = 3;
/** The splash's drops fall, px/s² */
const GRAVITY = 520;
/** The distance between two points of the splash's edge, px */
const EDGE_STEP = 2;

/** Where each measure's chance starts. A measure has room for as many numbers as things it is for */
const SEED = {
  spikeAt: 0,
  spikeLong: 20,
  spikeWide: 40,
  dripAt: 60,
  dripLong: 70,
  dripWide: 80,
  dropAngle: 100,
  dropSpeed: 120,
  dropSize: 140,
  sparkX: 160,
  sparkY: 180,
  sparkSpeed: 200,
  sparkSize: 220,
} as const;

/** 0 → 1 while `t` goes over the span, slowing at both ends */
function ramp(t: number, [from, to]: Span) {
  const k = clamp((t - from) / (to - from), 0, 1);
  return k * k * (3 - 2 * k);
}
/** 0 → 1, fast at first: thick honey that slows down */
function easeOut(t: number, seconds: number) {
  return 1 - (1 - clamp(t / seconds, 0, 1)) ** 3;
}
/** A bump with a round top and steep sides, 1 at its middle */
const bump = (distance: number, width: number) => Math.exp(-((distance / width) ** 4));

/** Chance that is the same on every frame of one splash; the game's own random numbers are not used up */
function chance(seed: number, n: number) {
  const v = Math.sin(seed * 127.1 + n * 311.7) * 43758.5453;
  return v - Math.floor(v);
}

/** How much of the statement is still seen, `t` seconds after the honey hit it */
export const statementAlpha = (t: number) => 1 - ramp(t, STATEMENT_FADE);

/* ===== A drop ===== */

interface Drop extends Point {
  /** Its head's radius */
  r: number;
  /** Where it flies, in radians */
  angle: number;
  /** How far behind the head its tail ends */
  tail: number;
}

/** A drop's outline: a round head at 0, 0 of radius `r`, and a tail that ends `tail` px behind it, to the left */
function traceDrop(ctx: Context, r: number, tail: number) {
  ctx.beginPath();
  ctx.moveTo(-tail, 0);
  ctx.bezierCurveTo(-tail * 0.55, -r * 0.18, -r * 0.95, -r * 0.94, 0, -r * 0.94);
  ctx.bezierCurveTo(r * 0.62, -r * 0.94, r * 1.12, -r * 0.5, r * 1.12, 0);
  ctx.bezierCurveTo(r * 1.12, r * 0.5, r * 0.62, r * 0.94, 0, r * 0.94);
  ctx.bezierCurveTo(-r * 0.95, r * 0.94, -tail * 0.55, r * 0.18, -tail, 0);
  ctx.closePath();
}

/** One drop of honey, lit from the top left whichever way it flies */
function drawDrop(ctx: Context, { x, y, r, angle, tail }: Drop, colours: HoneyColours) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  traceDrop(ctx, r, tail);
  ctx.rotate(-angle);
  const fill = ctx.createRadialGradient(-r * 0.35, -r * 0.4, r * 0.1, 0, 0, Math.max(r * 1.3, tail * 0.8));
  fill.addColorStop(0, colours.light);
  fill.addColorStop(0.45, colours.body);
  fill.addColorStop(1, colours.amber);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.lineWidth = Math.max(0.7, r * 0.13);
  ctx.strokeStyle = colours.rim;
  ctx.stroke();
  /* The light that comes out on the far side, and the reflection on the near one */
  ctx.lineCap = 'round';
  ctx.lineWidth = r * 0.2;
  ctx.strokeStyle = colours.glow;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.64, 0.15, 1.35);
  ctx.stroke();
  ctx.fillStyle = colours.shine;
  ctx.beginPath();
  ctx.ellipse(-r * 0.32, -r * 0.42, r * 0.33, r * 0.18, -0.6, 0, TAU);
  ctx.fill();
  ctx.restore();
}

/* ===== In flight ===== */

/** The thin strand behind a drop, `length` px long */
function drawStrand(ctx: Context, { x, y, r, angle }: Drop, length: number, colours: HoneyColours) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  const fill = ctx.createLinearGradient(-length, 0, -r, 0);
  fill.addColorStop(0, colours.clear);
  fill.addColorStop(1, colours.body);
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.moveTo(-r, -r * 0.42);
  ctx.quadraticCurveTo(-length * 0.5, -r * 0.1, -length, 0);
  ctx.quadraticCurveTo(-length * 0.5, r * 0.1, -r, r * 0.42);
  ctx.fill();
  ctx.restore();
}

/** The honey in flight: a drop stretched along its way, and a short trail that thins out behind it */
export function drawHoneyShot(ctx: Context, shot: HoneyShot, queenSize: number, colours: HoneyColours) {
  const k = Math.min(1, shot.t / shot.dur);
  const dx = shot.toX - shot.fromX;
  const dy = shot.toY - shot.fromY;
  const flown = Math.hypot(dx, dy) * k;
  const r = queenSize * 0.15;
  const drop: Drop = {
    x: shot.fromX + dx * k,
    y: shot.fromY + dy * k,
    r,
    angle: Math.atan2(dy, dx),
    /* It leaves round and stretches as it goes */
    tail: r * (1.2 + 1.5 * ramp(k, [0, 0.45])),
  };

  const trail = Math.min(flown, r * 6.5);
  if (trail > drop.tail) drawStrand(ctx, drop, trail, colours);
  /* Beads left on the trail, smaller the older they are, sagging a little */
  const cos = Math.cos(drop.angle);
  const sin = Math.sin(drop.angle);
  for (let i = 0; i < BEAD_COUNT; i++) {
    const back = r * (3.7 + i * 1.7);
    if (back > flown) break;
    const side = (i % 2 ? 1 : -1) * r * 0.16;
    ctx.save();
    ctx.globalAlpha *= 0.9 - i * 0.22;
    const bead: Drop = {
      x: drop.x - cos * back - sin * side,
      y: drop.y - sin * back + cos * side + i,
      r: r * (0.34 - i * 0.07),
      angle: drop.angle,
      tail: r * 0.6,
    };
    drawDrop(ctx, bead, colours);
    ctx.restore();
  }
  drawDrop(ctx, drop, colours);
}

/* ===== The splash: everything is around 0, 0, the middle of the statement ===== */

/** Honey that landed: its size, the time since it landed, and what makes its shape its own */
interface Splat extends Pick<Bubble, 'w' | 'h' | 'pt' | 'ph'> {
  /** How hard it hit: 1, the default, throws out whole spikes and 0 none */
  force?: number;
}

/** A pill: two half circles of radius `radius`, `2 * flat` px apart */
interface Pill {
  flat: number;
  radius: number;
}

/** The pill the honey covers: it grows from the middle to the whole statement */
function spreadPill(b: Splat, still: boolean): Pill {
  const spread = still ? 1 : easeOut(b.pt + SPREAD_START, SPREAD_SECONDS);
  return {
    flat: Math.max(0, (b.w - b.h) / 2) * spread,
    radius: (b.h / 2) * (0.5 + 0.5 * spread),
  };
}

/** The point `s` px along a pill's edge, clockwise from its top left, and the way out of the pill there */
function pillPoint({ flat, radius }: Pill, s: number): Point & { out: number } {
  const arc = Math.PI * radius;
  if (s < 2 * flat) return { x: -flat + s, y: -radius, out: -Math.PI / 2 };
  if (s < 2 * flat + arc) {
    const out = -Math.PI / 2 + (s - 2 * flat) / radius;
    return { x: flat + Math.cos(out) * radius, y: Math.sin(out) * radius, out };
  }
  if (s < 4 * flat + arc) return { x: flat - (s - 2 * flat - arc), y: radius, out: Math.PI / 2 };
  const out = Math.PI / 2 + (s - 4 * flat - arc) / radius;
  return { x: -flat + Math.cos(out) * radius, y: Math.sin(out) * radius, out };
}

/** The edge of the honey: its pill with an uneven edge, spikes thrown out by the hit that pull back, and drips */
export function splashEdge(b: Splat, still: boolean): Point[] {
  const t = b.pt;
  const seed = b.ph;
  const pill = spreadPill(b, still);
  const around = 4 * pill.flat + TAU * pill.radius;
  const { force = 1 } = b;
  const thrown = force * (still ? 0.3 : ramp(t, SPIKES_OUT) * (1 - 0.72 * ramp(t, SPIKES_BACK)));
  const run = still ? 0.6 : easeOut(t - DRIP_START, DRIP_SECONDS);
  const spikes = Array.from({ length: SPIKE_COUNT }, (_, i) => ({
    at: ((i + 0.2 + chance(seed, SEED.spikeAt + i) * 0.6) / SPIKE_COUNT) * around,
    long: (5 + chance(seed, SEED.spikeLong + i) * 17) * thrown,
    wide: 5.5 + chance(seed, SEED.spikeWide + i) * 5,
  }));
  const drips = Array.from({ length: DRIP_COUNT }, (_, i) => ({
    x:
      (((i + 0.25 + chance(seed, SEED.dripAt + i) * 0.5) / DRIP_COUNT) * 2 - 1) *
      (pill.flat + pill.radius * 0.45),
    long: (8 + chance(seed, SEED.dripLong + i) * 20) * run,
    wide: 6 + chance(seed, SEED.dripWide + i) * 3,
  }));

  const count = Math.ceil(around / EDGE_STEP);
  return Array.from({ length: count }, (_, i) => {
    const s = (i / count) * around;
    const base = pillPoint(pill, s);
    const turn = (s / around) * TAU;
    let far = 3.5 + 2.4 * Math.sin(turn * 5 + seed) + 1.7 * Math.sin(turn * 11 + seed * 2.3);
    for (const spike of spikes) {
      const d = Math.abs(s - spike.at);
      far += spike.long * bump(Math.min(d, around - d), spike.wide);
    }
    const x = base.x + Math.cos(base.out) * far;
    const y = base.y + Math.sin(base.out) * far;
    if (y <= 0) return { x, y };
    /* The longest drip here pulls the edge down: thin at its neck, with a heavy round end */
    let fall = 0;
    let pull = 0;
    for (const drip of drips) {
      const k = bump(x - drip.x, drip.wide);
      if (drip.long * k <= fall) continue;
      fall = drip.long * k;
      pull = (x - drip.x) * 1.5 * k * (k - 0.6) * run;
    }
    return { x: x + pull, y: y + fall };
  });
}

/** A closed path through the middles between the points, so it has no corners */
function smoothPath(points: readonly Point[]): Path2D {
  const path = new Path2D();
  const last = points.at(-1);
  const first = points[0];
  if (!last || !first) return path;
  path.moveTo((last.x + first.x) / 2, (last.y + first.y) / 2);
  points.forEach((p, i) => {
    const next = points[i + 1] ?? first;
    path.quadraticCurveTo(p.x, p.y, (p.x + next.x) / 2, (p.y + next.y) / 2);
  });
  path.closePath();
  return path;
}

/** The reflections along the top, broken as on a wet surface */
function drawReflections(ctx: Context, flat: number, h: number, colours: HoneyColours) {
  const top = -h / 2 + 8;
  ctx.strokeStyle = colours.shine;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-flat - h * 0.24, top + h * 0.12);
  ctx.quadraticCurveTo(-flat - h * 0.1, top, -flat * 0.35, top);
  ctx.moveTo(-flat * 0.35 + 11, top);
  ctx.lineTo(-flat * 0.35 + 15, top);
  ctx.stroke();
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(flat * 0.55, top + 1);
  ctx.lineTo(flat * 0.85, top + 1);
  ctx.stroke();
}

/** Honey over a bubble, clear enough to see the text underneath; `seen` of it is still there, and it slid `down` px */
function drawCover(
  ctx: Context,
  b: Splat,
  { seen, down }: { seen: number; down: number },
  colours: HoneyColours,
  still: boolean,
) {
  if (seen <= 0) return;
  const edge = smoothPath(splashEdge(b, still));
  const alpha = ctx.globalAlpha * seen;
  ctx.save();
  if (!still) ctx.translate(0, down);

  ctx.globalAlpha = alpha;
  ctx.save();
  ctx.translate(0, 3);
  ctx.fillStyle = colours.shadow;
  ctx.fill(edge);
  ctx.restore();

  ctx.globalAlpha = alpha * 0.9;
  const fill = ctx.createLinearGradient(0, -b.h / 2 - 6, 0, b.h / 2 + 20);
  fill.addColorStop(0, colours.light);
  fill.addColorStop(0.42, colours.body);
  fill.addColorStop(1, colours.amber);
  ctx.fillStyle = fill;
  ctx.fill(edge);

  ctx.globalAlpha = alpha;
  ctx.clip(edge);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.lineWidth = 3;
  ctx.strokeStyle = colours.rim;
  ctx.stroke(edge);
  /* The light comes from the top left. The same edge, moved up: only its far side stays inside the clip, and glows with
     the light that went through; moved down, its near side shines */
  ctx.save();
  ctx.translate(-1.5, -4);
  ctx.strokeStyle = colours.glow;
  ctx.stroke(edge);
  ctx.restore();
  ctx.save();
  ctx.translate(2, 3.5);
  ctx.globalAlpha = alpha * 0.5;
  ctx.lineWidth = 1.6;
  ctx.strokeStyle = colours.shine;
  ctx.stroke(edge);
  ctx.restore();
  drawReflections(ctx, spreadPill(b, still).flat, b.h, colours);
  ctx.restore();
}

/** The small drops thrown out by the hit */
function drawThrownDrops(ctx: Context, b: Bubble, colours: HoneyColours) {
  const t = b.pt;
  const seen = 1 - ramp(t, DROPS_FADE);
  if (seen <= 0) return;
  /* They leave the middle with the honey that spreads */
  const out = easeOut(t, 0.14);
  ctx.save();
  ctx.globalAlpha *= seen;
  for (let i = 0; i < DROP_COUNT; i++) {
    const a = ((i + chance(b.ph, SEED.dropAngle + i)) / DROP_COUNT) * TAU;
    const speed = 90 + chance(b.ph, SEED.dropSpeed + i) * 130;
    const vx = Math.cos(a) * speed;
    const startVy = Math.sin(a) * speed - 70;
    const vy = startVy + GRAVITY * t;
    const r = (1.8 + chance(b.ph, SEED.dropSize + i) * 2.8) * (0.5 + 0.5 * seen);
    const drop: Drop = {
      x: Math.cos(a) * b.w * 0.36 * out + vx * t,
      y: Math.sin(a) * b.h * 0.4 * out + startVy * t + (GRAVITY * t * t) / 2,
      r,
      angle: Math.atan2(vy, vx),
      tail: r * (1.2 + Math.hypot(vx, vy) / 160),
    };
    drawDrop(ctx, drop, colours);
  }
  ctx.restore();
}

/** What is left: a few golden sparks, each in a soft halo, that rise and go out */
function drawSparks(ctx: Context, b: Bubble, colours: HoneyColours) {
  const seen = ramp(b.pt, SPARKS_IN) * (1 - ramp(b.pt, SPARKS_OUT));
  if (seen <= 0) return;
  const alpha = ctx.globalAlpha * seen;
  const dot = (x: number, y: number, r: number) => {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    ctx.fill();
  };
  ctx.save();
  ctx.fillStyle = colours.spark;
  for (let i = 0; i < SPARK_COUNT; i++) {
    const rise = (b.pt - 0.4) * (22 + chance(b.ph, SEED.sparkSpeed + i) * 26);
    const x = ((i + chance(b.ph, SEED.sparkX + i)) / SPARK_COUNT - 0.5) * b.w * 0.9;
    const y = (chance(b.ph, SEED.sparkY + i) - 0.5) * b.h * 0.9 - rise;
    const r = 1.4 + chance(b.ph, SEED.sparkSize + i) * 1.6;
    ctx.globalAlpha = alpha * 0.25;
    dot(x, y, r * 2.6);
    ctx.globalAlpha = alpha;
    dot(x, y, r);
  }
  ctx.restore();
}

/**
 * The honey on a statement it hit, `b.pt` seconds after the hit: it spreads over it, drips, and goes with it, leaving a
 * few golden sparks. With reduced motion (`still`) it only covers the statement and fades
 */
export function drawSplash(ctx: Context, b: Bubble, colours: HoneyColours, still: boolean) {
  const seen = 1 - ramp(b.pt, HONEY_FADE);
  /* It slides off a little as it goes */
  drawCover(ctx, b, { seen, down: 9 * (1 - seen) }, colours, still);
  if (still) return;
  drawThrownDrops(ctx, b, colours);
  drawSparks(ctx, b, colours);
}

/**
 * The honey on a helpful bubble, `t` seconds after it landed: a smaller splat that does not hold, slides down off the
 * bubble and is gone. With reduced motion (`still`) it only fades
 */
export function drawSlideOff(ctx: Context, b: Bubble, t: number, colours: HoneyColours, still: boolean) {
  const splat: Splat = { w: Math.max(b.h, b.w * 0.5), h: b.h * 0.7, pt: t, ph: b.ph, force: 0.2 };
  const state = { seen: 1 - ramp(t, SLIDE_FADE), down: b.h * 0.9 * ramp(t, SLIDE_DOWN) };
  drawCover(ctx, splat, state, colours, still);
}
