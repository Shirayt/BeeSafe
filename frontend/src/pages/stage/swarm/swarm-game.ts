/* Stage 4's game, Bee Squad, without React, the DOM or a canvas: the page draws it
   (swarm-draw.ts), runs its frames (SwarmArena.tsx), and turns what happens in it into text, sound and XP.
   Everything is measured in CSS pixels. U = the arena's short side (clamped): sizes and bubble speeds use it;
   QueenB's speed uses the arena's width.
   A game loop changes its state in place on every frame, so this is a class with methods, not a reducer. */
import type { Squad, SquadAction } from '../../../content/types.ts';
import { shuffle } from '../../../lib/shuffle.ts';

export interface GameRules {
  /** QueenB's top speed, in arena widths per second */
  speed: number;
  /** The seconds a new bubble cannot be touched */
  grace: number;
  /** A bubble's speed, px/s */
  drift: number;
  /** The length of the round */
  seconds: number;
  /** The share of harmful bubbles */
  harmfulShare: number;
  /** The seconds a bubble stays */
  life: number;
  /** The seconds between two bubbles */
  gap: number;
}

/** The game's rules: slow bubbles that can be read, most of them helpful. There are no levels to choose from */
export const RULES: GameRules = {
  speed: 0.6,
  grace: 1.1,
  drift: 14,
  seconds: 80,
  harmfulShare: 0.25,
  life: 22,
  gap: 2.2,
};

/** Bubbles stay below the HUD */
export const TOP = 52;
/** Bee i follows QueenB's position (i+1)*LAG frames ago */
const LAG = 9;
/** The honey reaches bubbles this close to QueenB */
export const HONEY_RANGE = 130;
/** The honey's flight, in seconds: a little longer for far bubbles. The shot counts only when it lands */
const HONEY_FLIGHT = { min: 0.28, max: 0.42, perPx: 0.0011 };
/** The shortest time between two shots */
const SHOT_GAP = 0.4;
/** How long a popped bubble takes to go, and a floating "+2" */
export const POP_SECONDS = 0.45;
/** How long a statement hit by honey takes to go, with its splash. It is out of play from the hit */
export const HONEY_POP_SECONDS = 0.8;
/** How long honey takes to slide off a helpful bubble, which stays in play */
export const HONEY_SLIDE_SECONDS = 0.6;
export const FLOATER_SECONDS = 0.9;
export const GONE_SECONDS = 1.2;
/** The longest frame counted: a slow frame is not a jump */
export const MAX_FRAME = 0.05;

export const clamp = (value: number, low: number, high: number) => Math.max(low, Math.min(high, value));

/** ready = before "fly!" · play = the clock runs · pause · over = the game ended */
export type GameState = 'ready' | 'play' | 'pause' | 'over';
/** What part of the game it is */
export type GamePhase = 'collect' | 'friend' | 'circle' | 'done';
export type Direction = 'L' | 'R' | 'U' | 'D';

export interface Point {
  x: number;
  y: number;
}

/** An action as dealt: its place in its list too */
export interface DealtAction extends SquadAction {
  i: number;
}

/** A bubble's text, wrapped, and its size */
export interface BubbleLayout {
  lines: string[];
  /** The font size */
  fs: number;
  w: number;
  h: number;
}

export interface Bubble extends BubbleLayout {
  item: DealtAction;
  good: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  age: number;
  /** Its wobble's phase */
  ph: number;
  st: 'live' | 'pop';
  /** Time since it popped */
  pt: number;
  /** It popped by itself (its time ran out, or the friend came): it fades without a colour */
  fade?: boolean;
  /** Honey popped it */
  honey?: boolean;
  /** Honey is flying to it */
  incoming?: boolean;
  /** Time since honey landed on it, while the honey slides off: it helps, so it stays */
  slide?: number | undefined;
}

export interface Bee extends Point {
  ang: number;
  /** Its age: a new bee flies in from its bubble for half a second */
  j: number;
}

/** A bee flying away after a harmful touch */
export interface GoneBee extends Bee {
  vx: number;
  vy: number;
  t: number;
}

export interface HoneyShot {
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  bubble: Bubble;
  t: number;
  dur: number;
}

/** "+2" or "−2", floating up from a bubble */
export interface Floater extends Point {
  txt: string;
  good: boolean;
  t: number;
}

export interface Queen extends Point {
  vx: number;
  vy: number;
  facing: 1 | -1;
}

export interface Friend extends Point {
  t: number;
  /** 0 → 1: her face turns happy */
  joy: number;
}

/** How the game ended */
export interface SwarmResult {
  bees: number;
  maxSwarm: number;
  got: DealtAction[];
  avoid: DealtAction[];
  jars: 1 | 2 | 3;
  xp: number;
}

/** What happened, for the page to show and play */
export type SwarmEvent =
  | { type: 'collected'; action: DealtAction; count: number }
  | { type: 'touchedHarmful'; action: DealtAction; lost: number }
  | { type: 'honeyShot' }
  | { type: 'honeyLanded'; action: DealtAction; right: boolean }
  | { type: 'noBubble' }
  | { type: 'friendAppears' }
  | { type: 'arrived'; bees: number }
  | { type: 'hud' }
  | { type: 'finished'; result: SwarmResult };

export interface SwarmOptions {
  random?: () => number;
  /** The width of `text` in the canvas font `font` */
  measure: (text: string, font: string) => number;
  /** Read on every frame, so a change in the system's setting counts at once */
  reducedMotion?: () => boolean;
  onEvent?: (event: SwarmEvent) => void;
}

/* ===== XP and jars: collecting is worth 80 shared over the helpful actions, reaching the friend 15, the circle up
   to 45 by the swarm's size, and 15 a jar. At most 185 ===== */
export const COLLECT_XP = 80;
export const ARRIVE_XP = 15;
export const CIRCLE_XP = 45;
export const JAR_XP = 15;

export const collectXp = (collected: number, helpful: number) =>
  Math.round((COLLECT_XP * collected) / helpful);

/** 3 jars from 90% of the largest swarm, 2 from 70% */
export function jarsFor(bees: number, maxSwarm: number): 1 | 2 | 3 {
  const share = bees / maxSwarm;
  return share >= 0.9 ? 3 : share >= 0.7 ? 2 : 1;
}

export function resultOf(
  bees: number,
  got: DealtAction[],
  avoid: DealtAction[],
  helpful: number,
): SwarmResult {
  const maxSwarm = helpful * 2;
  const jars = jarsFor(bees, maxSwarm);
  const xp =
    collectXp(got.length, helpful) + ARRIVE_XP + Math.round((CIRCLE_XP * bees) / maxSwarm) + jars * JAR_XP;
  return { bees, maxSwarm, got, avoid, jars, xp };
}

/** The flowers under the arena: one more opens as the helpful actions are collected */
export const BLOOMS = 5;

/** How many flowers are open when `collected` of `helpful` actions are */
export const bloomsOpen = (collected: number, helpful: number) => Math.ceil((collected * BLOOMS) / helpful);

/** The font of the bubbles' text */
export const bubbleFont = (fs: number) => `700 ${String(fs)}px Rubik, Nunito, sans-serif`;

export class SwarmGame {
  readonly squad: Squad;
  readonly rules: GameRules;
  readonly random: () => number;
  readonly reducedMotion: () => boolean;
  private readonly measure: (text: string, font: string) => number;
  private readonly onEvent: (event: SwarmEvent) => void;

  /* The arena */
  width = 0;
  height = 0;
  /** Its short side, clamped */
  u = 400;
  /** Bubbles stay above the feedback line (taller on phones: it wraps to 3 lines) */
  bottom = 64;

  state: GameState = 'ready';
  phase: GamePhase = 'collect';
  /** Seconds played */
  t = 0;
  /** Seconds left to collect */
  time: number;
  q: Queen = { x: 0, y: 0, vx: 0, vy: 0, facing: -1 };
  /** QueenB's recent positions, oldest first: the trail */
  path: Point[] = [];
  bees: Bee[] = [];
  gone: GoneBee[] = [];
  bubbles: Bubble[] = [];
  fx: Floater[] = [];
  shots: HoneyShot[] = [];
  shake = 0;
  f: Friend | null = null;
  /** Time since QueenB reached the friend */
  ct = 0;
  /** The helpful actions still to come */
  deck: DealtAction[];
  /** The harmful actions still to come in this round of them: each comes once before any comes again */
  harmfulDeck: DealtAction[] = [];
  /** The harmful action that appeared last: its place in its list */
  private lastHarmful = -1;
  /** Helpful actions collected, harmful ones touched */
  got: DealtAction[] = [];
  avoid: DealtAction[] = [];
  /** Where QueenB flies to: the pointer, or ahead of her with the keys */
  target: Point | null = null;
  private readonly keys: Record<Direction, boolean> = { L: false, R: false, U: false, D: false };
  private lastShot = -1;
  private spawnT = 0.4;

  constructor(squad: Squad, rules: GameRules, options: SwarmOptions) {
    this.squad = squad;
    this.rules = rules;
    this.random = options.random ?? Math.random;
    this.measure = options.measure;
    this.reducedMotion = options.reducedMotion ?? (() => false);
    this.onEvent = options.onEvent ?? (() => undefined);
    this.time = rules.seconds;
    this.deck = shuffle(
      squad.helpful.map((action, i) => ({ ...action, i })),
      this.random,
    );
  }

  /** The most bees: two for every helpful action */
  get maxSwarm() {
    return this.squad.helpful.length * 2;
  }
  /** QueenB's drawn width, her touch radius, and the friend's size */
  get qSize() {
    return clamp(this.u * 0.11, 46, 70);
  }
  get qR() {
    return this.qSize * 0.36;
  }
  get fSize() {
    return this.qSize * 1.25;
  }
  get bubbleFontSize() {
    return clamp(Math.round(this.u * 0.028), 15, 19);
  }

  /** The arena's size. The first one places QueenB where she starts; later ones keep everything inside */
  resize(width: number, height: number) {
    const first = this.width === 0;
    this.width = width;
    this.height = height;
    this.u = Math.max(320, Math.min(720, Math.min(width, height)));
    this.bottom = width < 520 ? 96 : 64;
    if (first) {
      this.q.x = width * 0.7;
      this.q.y = height * 0.45;
      this.path = [{ x: this.q.x, y: this.q.y }];
      return;
    }
    this.q.x = clamp(this.q.x, this.qR, width - this.qR);
    this.q.y = clamp(this.q.y, TOP + this.qR, height - this.qR);
    for (const bubble of this.bubbles) this.keepIn(bubble);
    if (this.f) {
      this.f.x = clamp(this.f.x, this.fSize, width - this.fSize);
      this.f.y = clamp(this.f.y, TOP + this.fSize, height - this.bottom - this.fSize * 0.4);
    }
  }

  /* ===== The player ===== */

  /** "Fly!": the clock starts */
  go() {
    if (this.state === 'ready') this.state = 'play';
  }
  pause() {
    if (this.state !== 'play') return false;
    this.state = 'pause';
    this.keys.L = this.keys.R = this.keys.U = this.keys.D = false;
    return true;
  }
  resume() {
    if (this.state === 'pause') this.state = 'play';
  }
  /** The pointer, where QueenB flies to */
  pointAt(point: Point) {
    this.target = point;
  }
  /** An arrow key pressed (only while playing) or let go */
  press(direction: Direction, down: boolean) {
    if (down && this.state !== 'play') return;
    this.keys[direction] = down;
  }

  /** The bubble the honey would reach: the nearest live one in range */
  honeyTarget(): Bubble | null {
    if (this.state !== 'play' || this.phase !== 'collect') return null;
    let nearest: Bubble | null = null;
    let distance = HONEY_RANGE;
    for (const b of this.bubbles) {
      if (b.st !== 'live' || b.age < this.rules.grace || b.incoming) continue;
      const d = this.distanceTo(b);
      if (d < distance) {
        nearest = b;
        distance = d;
      }
    }
    return nearest;
  }

  shootHoney() {
    if (this.state !== 'play' || this.phase !== 'collect' || this.t - this.lastShot < SHOT_GAP) return;
    this.lastShot = this.t;
    const b = this.honeyTarget();
    if (!b) {
      this.onEvent({ type: 'noBubble' });
      return;
    }
    /* Reduced motion: no flight, the hit counts at once */
    if (this.reducedMotion()) {
      this.landHoney(b);
      return;
    }
    const distance = Math.hypot(b.x - this.q.x, b.y - this.q.y);
    b.incoming = true;
    this.shots.push({
      fromX: this.q.x,
      fromY: this.q.y,
      toX: b.x,
      toY: b.y,
      bubble: b,
      t: 0,
      dur: clamp(distance * HONEY_FLIGHT.perPx, HONEY_FLIGHT.min, HONEY_FLIGHT.max),
    });
    this.onEvent({ type: 'honeyShot' });
  }

  /* ===== One frame ===== */

  /** Moves the game on by `dt` seconds, while it is played */
  step(dt: number) {
    if (this.state !== 'play') return;
    this.t += dt;
    if (this.phase === 'collect') this.time = Math.max(0, this.rules.seconds - this.t);
    this.moveQueen(dt);
    this.moveBees(dt);
    this.gone = this.gone.filter((g) => {
      g.t += dt;
      g.x += g.vx * dt;
      g.y += g.vy * dt;
      g.vy -= 60 * dt;
      return g.t < GONE_SECONDS;
    });
    /* Bubbles: new ones while collecting; they drift, bounce and age out */
    if (this.phase === 'collect') {
      this.spawnT -= dt;
      if (this.spawnT <= 0) {
        this.spawn();
        this.spawnT = this.rules.gap;
      }
    }
    for (const b of this.bubbles) {
      if (b.st === 'pop') {
        b.pt += dt;
        continue;
      }
      b.age += dt;
      if (b.slide !== undefined) b.slide = b.slide + dt < HONEY_SLIDE_SECONDS ? b.slide + dt : undefined;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      this.keepIn(b);
      /* A missed helpful bubble goes back in the deck */
      if (b.age > this.rules.life && !b.incoming) {
        this.popAlone(b);
        if (b.good) this.deck.push(b.item);
        continue;
      }
      if (b.age >= this.rules.grace && this.touching(b)) this.hit(b);
    }
    this.separate();
    this.bubbles = this.bubbles.filter(
      (b) => b.st !== 'pop' || b.pt < (b.honey ? HONEY_POP_SECONDS : POP_SECONDS),
    );
    this.fx = this.fx.filter((f) => (f.t += dt) < FLOATER_SECONDS);
    /* Honey in flight follows its bubble, and counts when it lands */
    this.shots = this.shots.filter((shot) => {
      shot.t += dt;
      shot.toX = shot.bubble.x;
      shot.toY = shot.bubble.y;
      if (shot.t < shot.dur) return true;
      this.landHoney(shot.bubble);
      return false;
    });
    this.shake = Math.max(0, this.shake - dt);
    this.nextPhase(dt);
    if (Math.floor(this.t * 4) !== Math.floor((this.t - dt) * 4)) this.onEvent({ type: 'hud' });
  }

  /** QueenB flies straight at her target at top speed and stops on it; she faces where she flies */
  private moveQueen(dt: number) {
    const q = this.q;
    const top = this.rules.speed * this.width;
    const oldX = q.x;
    const oldY = q.y;
    const fly = (tx: number, ty: number, stop: number) => {
      const ex = tx - q.x;
      const ey = ty - q.y;
      const d = Math.hypot(ex, ey);
      if (d > stop) {
        const st = Math.min(d, top * dt);
        q.x += (ex / d) * st;
        q.y += (ey / d) * st;
        if (Math.abs(ex) > 4) q.facing = ex > 0 ? 1 : -1;
      }
    };
    if (this.phase === 'circle' && this.f) {
      /* She lands next to her friend */
      fly(this.f.x + this.fSize * 0.75, this.f.y + this.fSize * 0.15, 2);
    } else {
      /* The keys put the target 4 steps of .55 widths/s ahead; she keeps flying to it after they are let go */
      const kx = Number(this.keys.R) - Number(this.keys.L);
      const ky = Number(this.keys.D) - Number(this.keys.U);
      const sp = this.width * 0.55 * dt;
      if (kx || ky) this.target = { x: q.x + kx * sp * 4, y: q.y + ky * sp * 4 };
      if (this.target) {
        this.target.x = clamp(this.target.x, 30, this.width - 30);
        this.target.y = clamp(this.target.y, 70, this.height - 110);
        fly(this.target.x, this.target.y, 1);
      }
    }
    q.vx = (q.x - oldX) / dt;
    q.vy = (q.y - oldY) / dt;
    /* The trail remembers where she was on every frame, newest last */
    this.path.push({ x: q.x, y: q.y });
    const keep = Math.max(400, (this.bees.length + 2) * LAG);
    if (this.path.length > keep) this.path.splice(0, this.path.length - keep);
  }

  /**
   * The followers: on the trail, or on a circle around the friend. The trail is shifted half of QueenB's size right
   * and down, with a small fixed offset per bee, so the swarm trails from her lower side and gathers there
   */
  private moveBees(dt: number) {
    const n = this.bees.length;
    const o = this.qSize * 0.5;
    /* Half a bee: the bees stay inside the arena */
    const hb = (this.qSize * 13) / 56;
    const circle = this.phase === 'circle' && this.f;
    this.bees.forEach((b, i) => {
      let p: Point;
      if (circle) {
        const ring = i < 12 ? 0 : 1;
        const count = ring ? n - 12 : Math.min(n, 12);
        const j = ring ? i - 12 : i;
        const r = this.fSize * (0.85 + ring * 0.38);
        const a =
          (j / count) * Math.PI * 2 + this.ct * (ring ? -0.9 : 1.2) * (this.reducedMotion() ? 0.3 : 1);
        p = { x: circle.x + Math.cos(a) * r, y: circle.y + Math.sin(a) * r * 0.8 };
      } else {
        const t = this.path[Math.max(0, this.path.length - 1 - (i + 1) * LAG)] ?? this.q;
        p = {
          x: clamp(t.x + o, hb, this.width - hb),
          y: clamp(t.y + o + Math.sin(i * 1.7) * 6, TOP, this.height - hb),
        };
      }
      b.j += dt;
      const f = circle ? 1 - Math.exp(-6 * dt) : b.j < 0.5 ? 1 - Math.exp(-10 * dt) : 1;
      const ox = b.x;
      const oy = b.y;
      b.x += (p.x - b.x) * f;
      b.y += (p.y - b.y) * f;
      const mx = b.x - ox;
      const my = b.y - oy;
      /* Each bee faces where it flies, not all at once */
      if (circle) {
        if (Math.hypot(mx, my) > 0.3) b.ang = Math.atan2(my, mx);
      } else if (Math.abs(mx) > 0.5) b.ang = mx > 0 ? 0 : Math.PI;
    });
  }

  private nextPhase(dt: number) {
    if (this.phase === 'collect') {
      const left = this.deck.length + this.bubbles.filter((b) => b.good && b.st !== 'pop').length;
      if (this.time <= 0 || left === 0) this.startFriend();
    } else if (this.phase === 'friend' && this.f) {
      this.f.t += dt;
      if (Math.hypot(this.q.x - this.f.x, this.q.y - this.f.y) < this.qR + this.fSize * 0.45) this.arrive();
    } else if (this.phase === 'circle' && this.f) {
      this.ct += dt;
      this.f.t += dt;
      if (this.ct > 1.4) this.f.joy = Math.min(1, this.f.joy + dt * 3);
      if (this.ct > 3.6) {
        this.phase = 'done';
        this.state = 'over';
        this.onEvent({
          type: 'finished',
          result: resultOf(this.bees.length, this.got, this.avoid, this.squad.helpful.length),
        });
      }
    }
  }

  /* ===== Bubbles ===== */

  /** Wraps a bubble's text into at most 2 lines that fit, and its size */
  layout(text: string): BubbleLayout {
    const fs = this.bubbleFontSize;
    const font = bubbleFont(fs);
    const width = (line: string) => this.measure(line, font);
    const maxW = Math.min(200, this.width * 0.44);
    const lines: string[] = [];
    let cur = '';
    for (const word of text.split(' ')) {
      const t = cur ? `${cur} ${word}` : word;
      if (width(t) > maxW && cur) {
        lines.push(cur);
        cur = word;
      } else cur = t;
    }
    if (cur) lines.push(cur);
    if (lines.length > 2) {
      lines.length = 2;
      let last = lines[1] ?? '';
      while (last.length > 1 && width(`${last}…`) > maxW) last = last.slice(0, -1);
      lines[1] = `${last}…`;
    }
    const tw = Math.max(...lines.map(width));
    return { lines, fs, w: tw + 28, h: lines.length * fs * 1.3 + 18 };
  }

  /** Slower and fewer bubbles, so each one can be read */
  private maxOnScreen() {
    return clamp(Math.round((this.width * this.height) / 115000), 3, 5);
  }

  private spawn() {
    const live = this.bubbles.filter((b) => b.st !== 'pop');
    if (live.length >= this.maxOnScreen()) return;
    let good = this.random() >= this.rules.harmfulShare;
    if (good && !this.deck.length) good = false;
    const item = good ? this.deck.shift() : this.dealHarmful();
    if (!item) return;
    const lay = this.layout(item.text);
    const far = Math.max(170, this.u * 0.35);
    /* Never near QueenB, never on another bubble */
    for (let tries = 0; tries < 30; tries++) {
      const x = lay.w / 2 + 8 + this.random() * (this.width - lay.w - 16);
      const y = TOP + lay.h / 2 + 8 + this.random() * (this.height - TOP - this.bottom - lay.h - 16);
      if (Math.hypot(x - this.q.x, y - this.q.y) < far) continue;
      if (
        live.some(
          (b) => Math.abs(b.x - x) < (b.w + lay.w) / 2 + 14 && Math.abs(b.y - y) < (b.h + lay.h) / 2 + 14,
        )
      )
        continue;
      const a = this.random() * Math.PI * 2;
      const sp = this.rules.drift * (0.6 + this.random() * 0.6);
      this.bubbles.push({
        ...lay,
        item,
        good,
        x,
        y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        age: 0,
        ph: this.random() * 6.3,
        st: 'live',
        pt: 0,
      });
      if (!good) this.lastHarmful = item.i;
      return;
    }
    /* No free spot this time: it goes to the back of its deck */
    (good ? this.deck : this.harmfulDeck).push(item);
  }

  /**
   * Takes the next harmful action out of its deck: one that is not on the screen, even fading, and not the one that
   * came last. With none left in the deck, a new round is shuffled in behind it. Undefined when there is none to show now
   */
  private dealHarmful(): DealtAction | undefined {
    const shown = new Set(this.bubbles.filter((b) => !b.good).map((b) => b.item.i));
    const fresh = (action: DealtAction) => !shown.has(action.i) && action.i !== this.lastHarmful;
    if (!this.harmfulDeck.some(fresh)) {
      const all = this.squad.harmful.map((action, i) => ({ ...action, i }));
      /* A round that has none to show now would only make the deck longer */
      if (!all.some(fresh)) return undefined;
      this.harmfulDeck.push(...shuffle(all, this.random));
    }
    const next = this.harmfulDeck.findIndex(fresh);
    return this.harmfulDeck.splice(next, 1)[0];
  }

  private keepIn(b: Bubble) {
    if (b.x < b.w / 2 + 4) {
      b.x = b.w / 2 + 4;
      b.vx = Math.abs(b.vx);
    }
    if (b.x > this.width - b.w / 2 - 4) {
      b.x = this.width - b.w / 2 - 4;
      b.vx = -Math.abs(b.vx);
    }
    if (b.y < TOP + b.h / 2) {
      b.y = TOP + b.h / 2;
      b.vy = Math.abs(b.vy);
    }
    if (b.y > this.height - this.bottom - b.h / 2) {
      b.y = this.height - this.bottom - b.h / 2;
      b.vy = -Math.abs(b.vy);
    }
  }

  /** From QueenB to the nearest point of a bubble */
  private distanceTo(b: Bubble) {
    const x = clamp(this.q.x, b.x - b.w / 2, b.x + b.w / 2);
    const y = clamp(this.q.y, b.y - b.h / 2, b.y + b.h / 2);
    return Math.hypot(this.q.x - x, this.q.y - y);
  }

  private touching(b: Bubble) {
    return this.distanceTo(b) < this.qR;
  }

  /** Bubbles push each other apart, so their texts never overlap for long */
  private separate() {
    const live = this.bubbles.filter((b) => b.st !== 'pop');
    for (let i = 0; i < live.length; i++)
      for (let j = i + 1; j < live.length; j++) {
        const a = live[i];
        const b = live[j];
        if (!a || !b) continue;
        const ox = (a.w + b.w) / 2 + 6 - Math.abs(a.x - b.x);
        const oy = (a.h + b.h) / 2 + 6 - Math.abs(a.y - b.y);
        if (ox <= 0 || oy <= 0) continue;
        if (ox < oy) {
          const s = Math.sign(a.x - b.x) || 1;
          a.x += (s * ox) / 2;
          b.x -= (s * ox) / 2;
          [a.vx, b.vx] = [b.vx, a.vx];
        } else {
          const s = Math.sign(a.y - b.y) || 1;
          a.y += (s * oy) / 2;
          b.y -= (s * oy) / 2;
          [a.vy, b.vy] = [b.vy, a.vy];
        }
        this.keepIn(a);
        this.keepIn(b);
      }
  }

  private popAlone(b: Bubble) {
    b.st = 'pop';
    b.pt = 0;
    b.fade = true;
  }

  /** QueenB touched a bubble */
  private hit(b: Bubble) {
    b.st = 'pop';
    b.pt = 0;
    const action = b.item;
    if (b.good) {
      this.got.push(action);
      /* Two new bees fly from the bubble into the trail */
      for (let k = 0; k < 2; k++) this.addBee(b.x + (k ? 10 : -10), b.y);
      this.fx.push({ x: b.x, y: b.y - b.h / 2, txt: '+2', good: true, t: 0 });
      this.onEvent({ type: 'collected', action, count: this.got.length });
    } else {
      if (!this.avoid.some((a) => a.text === action.text)) this.avoid.push(action);
      const lost = Math.min(2, this.bees.length);
      for (let k = 0; k < lost; k++) {
        const bee = this.bees.pop();
        if (!bee) break;
        const a = Math.atan2(bee.y - this.q.y, bee.x - this.q.x) + (this.random() - 0.5);
        this.gone.push({ ...bee, vx: Math.cos(a) * 220, vy: Math.sin(a) * 220 - 80, t: 0 });
      }
      this.fx.push({ x: b.x, y: b.y - b.h / 2, txt: lost ? `−${String(lost)}` : '0', good: false, t: 0 });
      if (!this.reducedMotion()) this.shake = 0.3;
      this.onEvent({ type: 'touchedHarmful', action, lost });
    }
    this.onEvent({ type: 'hud' });
  }

  /** The honey reached its bubble: now it counts */
  private landHoney(b: Bubble) {
    b.incoming = false;
    /* QueenB touched it while the honey was flying: that touch already counted */
    if (b.st !== 'live') return;
    if (b.good) b.slide = 0;
    else {
      b.st = 'pop';
      b.pt = 0;
      b.honey = true;
    }
    this.onEvent({ type: 'honeyLanded', action: b.item, right: !b.good });
  }

  addBee(x: number, y: number) {
    this.bees.push({ x, y, ang: 0, j: 0 });
  }

  /* ===== The friend ===== */

  /** The time to collect is over: the bubbles fade, and the friend appears far from QueenB */
  startFriend() {
    if (this.phase !== 'collect') return;
    /* Honey still flying counts before the bubbles fade */
    for (const shot of this.shots) this.landHoney(shot.bubble);
    this.shots = [];
    this.phase = 'friend';
    for (const b of this.bubbles) if (b.st !== 'pop') this.popAlone(b);
    const fs = this.fSize;
    let best: (Point & { d: number }) | null = null;
    for (let k = 0; k < 40; k++) {
      const x = fs + this.random() * (this.width - 2 * fs);
      const y = TOP + fs + this.random() * (this.height - TOP - this.bottom - fs * 1.4);
      const d = Math.hypot(x - this.q.x, y - this.q.y);
      if (!best || d > best.d) best = { x, y, d };
      if (d > this.u * 0.55) break;
    }
    this.f = { x: best?.x ?? fs, y: best?.y ?? TOP + fs, t: 0, joy: 0 };
    this.onEvent({ type: 'friendAppears' });
    this.onEvent({ type: 'hud' });
  }

  private arrive() {
    this.phase = 'circle';
    this.ct = 0;
    this.target = null;
    this.onEvent({ type: 'arrived', bees: this.bees.length });
  }
}
