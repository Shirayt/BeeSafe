/* The game of stage 2, The Bee Kingdom, as stage-2.js played it (build, collide, decide and update), without
   three.js, React or the DOM. One step is 1/60 s (fixed-step.ts). Distances are in the game's pixels, TILE to a
   tile, y down. What happened is told through events; the page turns them into lines, sounds and XP */
import type { KingdomMessage } from '../../../content/types.ts';
import { shuffle } from '../../../lib/shuffle.ts';
import type { Level } from '../kit/LevelButtons.tsx';
import { CloudBoss, type BossPhase } from './cloud-boss.ts';
import { forLevel, pickWorldMessages, type KingdomPlan } from './kingdom-messages.ts';
import {
  COLUMNS,
  CREATURE_KINDS,
  FALL_Y,
  LEVEL_RULES,
  ROWS,
  TILE,
  WORLD_COUNT,
  WORLDS,
  type CreatureKind,
  type PlatformLayout,
  type WorldIndex,
  type WorldLayout,
} from './worlds.ts';

/** What is in a tile: nothing, a roof, the ground under it, a block, a mushroom */
export const Cell = { Empty: 0, Roof: 1, Ground: 2, Block: 3, Mushroom: 4 } as const;
export type Cell = (typeof Cell)[keyof typeof Cell];

/** The keys held: left, right, jump (held = glide) */
export interface HeldKeys {
  L: boolean;
  R: boolean;
  J: boolean;
}

export type GameState = 'map' | 'play' | 'over' | 'clear';

export interface Player {
  x: number;
  y: number;
  vx: number;
  vy: number;
  face: 1 | -1;
  /** Standing on something */
  on: boolean;
  /** Steps left to jump after walking off an edge */
  coyote: number;
  /** Jump was held in the last step: a new jump needs a new press */
  jumpWasHeld: boolean;
  /** The platform she stands on, which carries her */
  platform: Platform | null;
  /** She landed on a mushroom */
  bounce: boolean;
}

/** How a creature leaves: squashed (blocked), happy (accepted), sad (a safe one blocked), laughing (a flag let in) */
export type CreatureExit = 'squash' | 'happy' | 'sad' | 'laugh';

export interface Creature {
  kind: CreatureKind;
  message: KingdomMessage;
  x: number;
  y: number;
  /** A fly's height, which it bobs about; 0 for those that walk */
  base: number;
  /** The row it walks on */
  row: number;
  /** It turns back at these */
  x0: number;
  x1: number;
  dir: 1 | -1;
  w: number;
  h: number;
  state: 'live' | 'gone';
  /** Steps since it was decided */
  age: number;
  speed: number;
  /** It stopped to talk to QueenB (the basic level) */
  talking: boolean;
  exit?: CreatureExit;
  /** The boss's creatures fall in from the sky first */
  falling: boolean;
  fallSpeed: number;
  landY: number;
  landBase: number;
}

export interface Drop {
  x: number;
  y: number;
  got: boolean;
}

export interface Particle {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  color: string;
}

export interface Platform extends PlatformLayout {
  x: number;
  y: number;
  /** Its width, in the game's pixels */
  w: number;
  /** How far it moved in the last step */
  dx: number;
  dy: number;
}

/** The four decisions: two right, two wrong */
export type Decision = 'blockedFlag' | 'acceptedSafe' | 'blockedSafe' | 'acceptedFlag';
export const isRight = (decision: Decision) => decision === 'blockedFlag' || decision === 'acceptedSafe';

export interface Mistake {
  /** Its place among the stage's mistakes */
  id: number;
  message: KingdomMessage;
  world: WorldIndex;
  decision: 'blockedSafe' | 'acceptedFlag';
}

/** The numbers of a world when it is finished */
export interface WorldResult {
  world: WorldIndex;
  nectar: number;
  correct: number;
  /** The decisions made in it; in the boss's world, also the mistakes of earlier tries */
  total: number;
}

export type KingdomEvent =
  | { type: 'decided'; decision: Decision; message: KingdomMessage }
  | { type: 'hurt' }
  | { type: 'jump' }
  | { type: 'bounce' }
  | { type: 'bump' }
  | { type: 'nectar' }
  | { type: 'jar' }
  | { type: 'checkpoint' }
  /** `out`: it was her last heart */
  | { type: 'fell'; out: boolean }
  | { type: 'hiveClosed'; needed: number; done: number }
  | { type: 'over' }
  | { type: 'cleared'; result: WorldResult }
  | { type: 'bossCreature' }
  | { type: 'bossHit' }
  | { type: 'bossStronger' }
  | { type: 'bossPhase'; phase: BossPhase }
  | { type: 'bossDefeated' }
  | { type: 'zapWarning' }
  | { type: 'zap' }
  | { type: 'orbLanded' };

export interface KingdomOptions {
  plan: KingdomPlan;
  level: Level;
  /** Chance, 0 ≤ n < 1 */
  random?: () => number;
  /** Who hears what happens; also set later with listen() */
  onEvent?: (event: KingdomEvent) => void;
}

/* The player's box inside her 16 × 16 tile, and her moves */
const BOX = { x: 2, y: 5, w: 12, h: 10 } as const;
const MOVE = {
  accel: 0.24,
  maxSpeed: 1.9,
  friction: 0.78,
  gravity: 0.3,
  maxFall: 5,
  jump: -5.4,
  bounce: -7.6,
  coyote: 6,
} as const;
/** Steps she blinks, safe, after a hit and after a fall */
const HIT_SAFE = 100;
const FALL_SAFE = 80;
/** Steps from her last heart lost by a hit to "try again" (600 ms on the old page) */
const OVER_DELAY = 36;
/** A world's hive opens after this many decisions (or all of them, if there are fewer) */
const HIVE_NEEDS = 7;
/** Steps between two "the hive is closed" lines */
const HIVE_LINE_EVERY = 120;
/** A creature closer than this talks (the basic level) */
const TALK_RANGE = 70;
/** The nearest creature closer than this shows its message */
const BUBBLE_RANGE = 130;
/** Nectar for accepting a safe message */
const SAFE_NECTAR = 3;

export class KingdomGame {
  plan: KingdomPlan;
  level: Level;
  readonly random: () => number;
  private onEvent: (event: KingdomEvent) => void;

  /** Steps since the game was made: the time of every animation */
  t = 0;
  state: GameState = 'map';
  readonly keys: HeldKeys = { L: false, R: false, J: false };

  /* ===== The whole stage ===== */
  /** The messages decided right, and the mistakes, in every world and every try */
  readonly right: KingdomMessage[] = [];
  readonly mistakes: Mistake[] = [];
  blocked = 0;
  accepted = 0;
  /** The nectar of the worlds finished */
  nectarTotal = 0;

  /* ===== The world played ===== */
  world: WorldIndex = 0;
  layout: WorldLayout = WORLDS[0];
  grid: Cell[][] = [];
  player: Player = KingdomGame.playerAt(0, 0);
  creatures: Creature[] = [];
  drops: Drop[] = [];
  jars: Drop[] = [];
  particles: Particle[] = [];
  platforms: Platform[] = [];
  respawn = { x: 0, y: 0 };
  checkpoint = { x: 0, on: false };
  /** The hive's x */
  goal = 0;
  boss: CloudBoss | null = null;
  /** How many times a world was started: the drawing builds the world again when it changes */
  builds = 0;
  hearts = 0;
  /** Steps she is still safe, blinking */
  safe = 0;
  nectar = 0;
  private rightAtStart = 0;
  private overIn = 0;
  private lastHiveLine = -Infinity;

  constructor({ plan, level, random = Math.random, onEvent = () => undefined }: KingdomOptions) {
    this.plan = plan;
    this.level = level;
    this.random = random;
    this.onEvent = onEvent;
  }

  get rules() {
    return LEVEL_RULES[this.level];
  }

  private static playerAt(x: number, y: number): Player {
    return {
      x,
      y,
      vx: 0,
      vy: 0,
      face: 1,
      on: false,
      coyote: 0,
      jumpWasHeld: false,
      platform: null,
      bounce: false,
    };
  }

  private shuffle<T>(list: readonly T[]): T[] {
    return shuffle(list, this.random);
  }

  /** The roof's row at column `c`, or the bottom where there is none */
  roofAt(c: number): number {
    for (const [start, end, roof] of this.layout.buildings) if (c >= start && c <= end) return roof;
    return ROWS;
  }

  solid(c: number, r: number): boolean {
    return r >= 0 && r < ROWS && c >= 0 && c < COLUMNS && (this.grid[r]?.[c] ?? Cell.Empty) !== Cell.Empty;
  }

  /** The messages to play from the next world on (the content's language changed) */
  setPlan(plan: KingdomPlan) {
    this.plan = plan;
  }

  /** From now on `onEvent` hears what happens */
  listen(onEvent: (event: KingdomEvent) => void) {
    this.onEvent = onEvent;
  }

  /** A key held (`held`) or let go */
  press(key: keyof HeldKeys, held: boolean) {
    this.keys[key] = held;
  }

  /** Every key let go: the window lost the focus */
  releaseKeys() {
    this.keys.L = false;
    this.keys.R = false;
    this.keys.J = false;
  }

  /** A new play of the stage, at `level`: back to the map, with nothing decided yet. The time goes on */
  newRun(level: Level) {
    this.level = level;
    this.right.length = 0;
    this.mistakes.length = 0;
    this.blocked = 0;
    this.accepted = 0;
    this.nectarTotal = 0;
    this.state = 'map';
  }

  /* ===== Worlds ===== */

  /** Starts world `world` from its beginning, with all hearts */
  startWorld(world: WorldIndex) {
    this.world = world;
    const layout = WORLDS[world];
    this.layout = layout;
    this.grid = Array.from({ length: ROWS }, () => new Array<Cell>(COLUMNS).fill(Cell.Empty));
    const set = (c: number, r: number, cell: Cell) => {
      const row = this.grid[r];
      if (row && c >= 0 && c < COLUMNS) row[c] = cell;
    };
    for (const [start, end, roof] of layout.buildings)
      for (let c = start; c <= end; c++)
        for (let r = roof; r < ROWS; r++) set(c, r, r === roof ? Cell.Roof : Cell.Ground);
    for (const [c, r, count] of layout.blocks) for (let i = 0; i < count; i++) set(c + i, r, Cell.Block);
    for (const [c, r] of layout.mushrooms) set(c, r, Cell.Mushroom);
    for (const [c, r] of layout.singles) set(c, r, Cell.Block);

    this.drops = [];
    for (const [c0, count, r0] of layout.arcs)
      for (let i = 0; i < count; i++)
        this.drops.push({
          x: (c0 + i) * TILE + 5,
          y: (r0 - Math.round(Math.sin((i / (count - 1)) * Math.PI) * 2)) * TILE + 4,
          got: false,
        });
    for (const [c, from, to] of layout.dropColumns)
      for (let r = from; r >= to; r--) this.drops.push({ x: c * TILE + 5, y: r * TILE + 4, got: false });
    this.jars = layout.jars.map(([c, r]) => ({ x: c * TILE + 3, y: r * TILE - 11, got: false }));

    /* The boss world's creatures come with the boss; the others walk where the layout puts them */
    const messages =
      layout.theme === 'boss'
        ? []
        : pickWorldMessages(this.plan.messagesOf(world), this.level, layout.creatures.length, (list) =>
            this.shuffle(list),
          );
    this.creatures = messages.map((message, i) => {
      const kind = CREATURE_KINDS[i] ?? 'lady';
      const fly = kind === 'fly';
      const c = layout.creatures[i] ?? 0;
      const x = c * TILE;
      const roof = this.roofAt(c);
      return KingdomGame.creature(kind, message, {
        x,
        y: fly ? (roof - 2) * TILE : roof * TILE - 12,
        base: fly ? (roof - 2) * TILE : 0,
        row: roof,
        x0: x - 3 * TILE,
        x1: x + 3 * TILE,
        dir: -1,
        speed: fly ? 0.45 : kind === 'snail' ? 0.18 : 0.32,
      });
    });
    this.platforms = layout.platforms.map((platform) => ({
      ...platform,
      x: platform.c * TILE,
      y: platform.r * TILE,
      w: platform.width * TILE,
      dx: 0,
      dy: 0,
    }));
    const startRoof = this.roofAt(3);
    this.player = KingdomGame.playerAt(3 * TILE, (startRoof - 2) * TILE);
    this.respawn = { x: 3 * TILE, y: (startRoof - 2) * TILE };
    this.checkpoint = { x: layout.checkpoint * TILE, on: false };
    this.goal = layout.hive * TILE;
    this.boss =
      layout.theme === 'boss'
        ? new CloudBoss(this.shuffle(forLevel(this.plan.messagesOf(world), this.level)), this.t)
        : null;
    this.particles = [];
    this.hearts = this.rules.hearts;
    this.safe = 0;
    this.nectar = 0;
    this.overIn = 0;
    this.rightAtStart = this.right.length;
    this.builds++;
    this.state = 'play';
  }

  private static creature(
    kind: CreatureKind,
    message: KingdomMessage,
    place: Pick<Creature, 'x' | 'y' | 'base' | 'row' | 'x0' | 'x1' | 'dir' | 'speed'>,
  ): Creature {
    return {
      kind,
      message,
      ...place,
      w: 16,
      h: 12,
      state: 'live',
      age: 0,
      talking: false,
      falling: false,
      fallSpeed: 0,
      landY: 0,
      landBase: 0,
    };
  }

  /** Back to the world map */
  toMap() {
    this.state = 'map';
  }

  /** The creature whose message shows: the nearest one still waiting, if near enough */
  nearestCreature(): Creature | null {
    let best: Creature | null = null;
    let bestDistance = BUBBLE_RANGE;
    for (const creature of this.creatures) {
      if (creature.state !== 'live') continue;
      const distance = Math.abs(creature.x + 8 - (this.player.x + 8));
      if (distance < bestDistance) {
        bestDistance = distance;
        best = creature;
      }
    }
    return best;
  }

  /** How many decisions open the hive, and how many are made */
  hiveProgress() {
    return {
      needed: Math.min(HIVE_NEEDS, this.creatures.length),
      done: this.creatures.filter((creature) => creature.state !== 'live').length,
    };
  }

  /* ===== One step ===== */

  step() {
    this.t++;
    for (const p of this.particles) {
      p.x += p.vx;
      p.y += p.vy;
      p.z += p.vz;
      p.vy += 0.12;
      p.life--;
    }
    this.particles = this.particles.filter((p) => p.life > 0);
    if (this.state !== 'play') return;
    if (this.overIn > 0 && --this.overIn === 0) {
      this.over();
      return;
    }
    const pl = this.player;
    const { keys, rules } = this;

    const axis = (keys.R ? 1 : 0) - (keys.L ? 1 : 0);
    if (axis) {
      pl.vx += axis * MOVE.accel;
      pl.face = axis > 0 ? 1 : -1;
    } else pl.vx *= MOVE.friction;
    pl.vx = Math.max(-MOVE.maxSpeed, Math.min(MOVE.maxSpeed, pl.vx));
    pl.vy += MOVE.gravity;
    if (keys.J && pl.vy > 0) pl.vy = Math.min(pl.vy, rules.glide);
    pl.vy = Math.min(pl.vy, MOVE.maxFall);
    if (pl.on) pl.coyote = MOVE.coyote;
    else pl.coyote--;
    if (keys.J && !pl.jumpWasHeld && pl.coyote > 0) {
      pl.vy = MOVE.jump;
      pl.coyote = 0;
      this.onEvent({ type: 'jump' });
      this.puff(pl.x + 8, pl.y + 15, '#FFFFFF', 6, 0.8);
    }
    pl.jumpWasHeld = keys.J;

    for (const p of this.platforms) {
      const k = 0.5 - 0.5 * Math.cos((this.t * Math.PI * 2) / p.period);
      const nx = p.axis === 'x' ? (p.c + (p.to - p.c) * k) * TILE : p.c * TILE;
      const ny = p.axis === 'y' ? (p.r + (p.to - p.r) * k) * TILE : p.r * TILE;
      p.dx = nx - p.x;
      p.dy = ny - p.y;
      p.x = nx;
      p.y = ny;
    }
    if (pl.platform) {
      pl.x += pl.platform.dx;
      pl.y += pl.platform.dy;
    }
    const wasOn = pl.on;
    this.collide(pl);
    if (pl.bounce) {
      pl.bounce = false;
      pl.vy = MOVE.bounce;
      pl.on = false;
      pl.coyote = 0;
      this.onEvent({ type: 'bounce' });
      this.puff(pl.x + 8, pl.y + 15, '#FF5CA8', 10, 1.4);
    }
    pl.platform = null;
    if (pl.vy >= 0)
      for (const p of this.platforms) {
        const feet = pl.y + 15;
        if (
          pl.x + 14 > p.x &&
          pl.x + 2 < p.x + p.w &&
          feet >= p.y - 1 &&
          feet - pl.vy - Math.abs(p.dy) - 1 <= p.y
        ) {
          pl.y = p.y - 15;
          pl.vy = 0;
          pl.on = true;
          pl.platform = p;
          break;
        }
      }
    if (!wasOn && pl.on) this.puff(pl.x + 8, pl.y + 15, '#FFFFFF', 5, 0.6);
    if (pl.x < 0) pl.x = 0;
    if (pl.y > FALL_Y) {
      this.hearts--;
      const out = this.hearts <= 0;
      this.onEvent({ type: 'fell', out });
      if (out) {
        this.over();
        return;
      }
      pl.x = this.respawn.x;
      pl.y = this.respawn.y;
      pl.vx = 0;
      pl.vy = 0;
      this.safe = FALL_SAFE;
    }
    if (this.safe > 0) this.safe--;

    const box = { x: pl.x + BOX.x, y: pl.y + BOX.y, w: BOX.w, h: BOX.h };
    for (const drop of this.drops) {
      if (
        !drop.got &&
        box.x < drop.x + 6 &&
        box.x + box.w > drop.x &&
        box.y < drop.y + 8 &&
        box.y + box.h > drop.y
      ) {
        drop.got = true;
        this.nectar++;
        this.onEvent({ type: 'nectar' });
        this.puff(drop.x + 3, drop.y, '#FFD95A', 6, 1);
      }
    }
    for (const jar of this.jars) {
      if (
        !jar.got &&
        box.x < jar.x + 10 &&
        box.x + box.w > jar.x &&
        box.y < jar.y + 11 &&
        box.y + box.h > jar.y
      ) {
        jar.got = true;
        if (this.hearts < rules.hearts + 1) this.hearts++;
        this.onEvent({ type: 'jar' });
        this.puff(jar.x + 5, jar.y, '#8A6EE8', 10, 1.4);
      }
    }
    if (!this.checkpoint.on && pl.x > this.checkpoint.x) {
      this.checkpoint.on = true;
      this.respawn = { x: this.checkpoint.x, y: (this.roofAt(this.layout.checkpoint) - 3) * TILE };
      this.onEvent({ type: 'checkpoint' });
    }
    if (this.boss) this.stepBoss(this.boss);

    for (const creature of this.creatures) this.stepCreature(creature, box);

    if (pl.x > this.goal) {
      const { needed, done } = this.hiveProgress();
      if (done >= needed) this.clear();
      else {
        pl.x = this.goal - 4;
        pl.vx = -2;
        if (this.t - this.lastHiveLine > HIVE_LINE_EVERY) {
          this.lastHiveLine = this.t;
          this.onEvent({ type: 'hiveClosed', needed, done });
        }
      }
    }
  }

  private stepCreature(creature: Creature, box: { x: number; y: number; w: number; h: number }) {
    const pl = this.player;
    if (creature.falling && creature.state === 'live') {
      creature.y += creature.fallSpeed;
      creature.fallSpeed = Math.min(creature.fallSpeed + 0.12, 2.6);
      if (creature.y >= creature.landY) {
        creature.y = creature.landY;
        creature.falling = false;
        creature.base = creature.landBase;
        this.puff(creature.x + 8, creature.y + 12, '#FFFFFF', 6, 0.8);
      }
      return;
    }
    if (creature.state === 'gone') {
      creature.age++;
      if (creature.exit === 'happy' || creature.exit === 'sad') {
        creature.y -= 1.2;
        creature.x += creature.dir * 0.6;
      } else if (creature.exit === 'laugh') creature.x += creature.dir * 1.2;
      return;
    }
    const near =
      Math.abs(creature.x + 8 - (pl.x + 8)) < TALK_RANGE && Math.abs(creature.y - pl.y) < TALK_RANGE;
    if (this.rules.stop && near) {
      creature.dir = pl.x > creature.x ? 1 : -1;
      creature.talking = true;
    } else {
      creature.talking = false;
      creature.x += creature.dir * creature.speed;
      if (creature.x < creature.x0 || creature.x > creature.x1) creature.dir = creature.dir === 1 ? -1 : 1;
      if (!creature.base) {
        const c = Math.floor((creature.x + (creature.dir > 0 ? 16 : 0)) / TILE);
        if (!this.solid(c, creature.row) || this.solid(c, creature.row - 1))
          creature.dir = creature.dir === 1 ? -1 : 1;
      }
    }
    if (creature.base) creature.y = creature.base + Math.sin(this.t / 20 + creature.x) * 5;
    if (
      box.x < creature.x + creature.w &&
      box.x + box.w > creature.x + 1 &&
      box.y < creature.y + creature.h &&
      box.y + box.h > creature.y + 1
    ) {
      const stomp = pl.vy > 0 && box.y + box.h - pl.vy <= creature.y + 5;
      this.decide(creature, stomp);
    }
  }

  /** Moves `o` by its speed, stopping at what is solid: first across, then up or down */
  private collide(o: Player) {
    const { x: ox, y: oy, w, h } = BOX;
    o.x += o.vx;
    let left = Math.floor((o.x + ox) / TILE);
    let right = Math.floor((o.x + ox + w - 1) / TILE);
    let top = Math.floor((o.y + oy) / TILE);
    let bottom = Math.floor((o.y + oy + h - 1) / TILE);
    for (let row = top; row <= bottom; row++) {
      if (o.vx > 0 && this.solid(right, row)) {
        o.x = right * TILE - w - ox;
        o.vx = 0;
      }
      if (o.vx < 0 && this.solid(left, row)) {
        o.x = (left + 1) * TILE - ox;
        o.vx = 0;
      }
    }
    o.y += o.vy;
    o.on = false;
    left = Math.floor((o.x + ox) / TILE);
    right = Math.floor((o.x + ox + w - 1) / TILE);
    top = Math.floor((o.y + oy) / TILE);
    bottom = Math.floor((o.y + oy + h - 1) / TILE);
    for (let c = left; c <= right; c++) {
      if (o.vy > 0 && this.solid(c, bottom)) {
        if (this.grid[bottom]?.[c] === Cell.Mushroom) o.bounce = true;
        o.y = bottom * TILE - h - oy;
        o.vy = 0;
        o.on = true;
      }
      if (o.vy < 0 && this.solid(c, top)) {
        o.y = (top + 1) * TILE - oy;
        o.vy = 0;
        this.onEvent({ type: 'bump' });
      }
    }
  }

  /** A little burst of `count` specks of `color` */
  puff(x: number, y: number, color: string, count: number, speed = 1.5) {
    for (let i = 0; i < count; i++)
      this.particles.push({
        x,
        y,
        z: (this.random() - 0.5) * 12,
        vx: (this.random() - 0.5) * speed * 2,
        vy: -this.random() * speed * 1.6,
        vz: (this.random() - 0.5) * 1.2,
        life: 28 + this.random() * 14,
        color,
      });
  }

  /** A hit: a heart less, pushed away, and a moment safe. With the last heart, "try again" a moment later */
  private hurt(dir: number) {
    if (this.safe > 0) return;
    this.hearts--;
    this.safe = HIT_SAFE;
    this.player.vx = dir * 2.2;
    this.player.vy = -3.5;
    this.onEvent({ type: 'hurt' });
    if (this.hearts <= 0 && !this.overIn) this.overIn = OVER_DELAY;
  }

  /** A decision on a creature: landed on it from above (`stomp`, blocked) or touched it from the side (accepted) */
  private decide(creature: Creature, stomp: boolean) {
    creature.state = 'gone';
    creature.age = 0;
    const { message } = creature;
    const cx = creature.x + 8;
    const pl = this.player;
    let decision: Decision;
    if (stomp && message.flag) {
      decision = 'blockedFlag';
      this.blocked++;
      this.right.push(message);
      this.puff(cx, creature.y, '#FFD95A', 14, 2);
      this.puff(cx, creature.y, '#FFFFFF', 8, 2);
      pl.vy = -4.2;
      creature.exit = 'squash';
    } else if (!stomp && !message.flag) {
      decision = 'acceptedSafe';
      this.accepted++;
      this.right.push(message);
      this.nectar += SAFE_NECTAR;
      this.puff(cx, creature.y, '#8A6EE8', 10, 1.4);
      creature.exit = 'happy';
    } else if (stomp) {
      decision = 'blockedSafe';
      this.mistakes.push({ id: this.mistakes.length, message, world: this.world, decision });
      pl.vy = -4;
      creature.exit = 'sad';
    } else {
      decision = 'acceptedFlag';
      this.mistakes.push({ id: this.mistakes.length, message, world: this.world, decision });
      creature.exit = 'laugh';
    }
    this.onEvent({ type: 'decided', decision, message });
    if (decision === 'blockedSafe') this.hurt(0);
    if (decision === 'acceptedFlag') this.hurt(pl.x < creature.x ? -1 : 1);
    if (this.boss && !this.boss.defeated) this.hitBoss(this.boss, creature, isRight(decision));
  }

  /* ===== The boss ===== */

  private stepBoss(boss: CloudBoss) {
    if (boss.defeated) {
      if (boss.stepDefeated()) this.clear();
      return;
    }
    const pl = this.player;
    const live = this.creatures.filter((creature) => creature.state === 'live').length;
    const happened = boss.step(this.t, live, pl.x + 8, this.random);
    if (happened.spawn) this.bossCreature(boss);
    if (happened.zapWarning) this.onEvent({ type: 'zapWarning' });
    for (const x of happened.strikes) {
      this.onEvent({ type: 'zap' });
      if (Math.abs(pl.x + 8 - x) < 22 && pl.y > 6 * TILE) this.hurt(pl.x + 8 < x ? -1 : 1);
    }
    if (happened.orbLanded) this.onEvent({ type: 'orbLanded' });
    if (pl.x > CloudBoss.rightEdge) pl.x = CloudBoss.rightEdge;
  }

  /** The boss rains a creature with its next message, about under it */
  private bossCreature(boss: CloudBoss) {
    const message = boss.nextMessage();
    if (!message) return;
    const kinds = ['lady', 'snail', 'fly'] as const;
    const kind = kinds[Math.floor(this.random() * 3)] ?? 'lady';
    const fly = kind === 'fly';
    const c = boss.landingColumn(this.player.x / TILE, this.random);
    let row = 11;
    for (let r = 4; r < ROWS; r++)
      if (this.solid(c, r)) {
        row = r;
        break;
      }
    const x = c * TILE;
    const landY = fly ? (row - 2) * TILE : row * TILE - 12;
    this.creatures.push({
      ...KingdomGame.creature(kind, message, {
        x,
        y: -3 * TILE,
        base: 0,
        row,
        x0: Math.max(TILE, x - 4 * TILE),
        x1: Math.min(CloudBoss.rightEdge, x + 4 * TILE),
        dir: this.random() < 0.5 ? -1 : 1,
        speed: fly ? 0.45 : kind === 'snail' ? 0.2 : 0.34,
      }),
      falling: true,
      landY,
      landBase: fly ? landY : 0,
    });
    this.onEvent({ type: 'bossCreature' });
  }

  private hitBoss(boss: CloudBoss, creature: Creature, right: boolean) {
    const { phaseUp, defeated } = boss.hit(right, creature.x + 8, creature.y);
    this.onEvent({ type: right ? 'bossHit' : 'bossStronger' });
    if (phaseUp) {
      for (const jar of this.jars) jar.got = false;
      this.onEvent({ type: 'bossPhase', phase: phaseUp });
    }
    if (defeated) {
      for (const other of this.creatures)
        if (other.state === 'live') {
          other.state = 'gone';
          other.age = 0;
          other.exit = 'happy';
        }
      this.onEvent({ type: 'bossDefeated' });
    }
  }

  /* ===== The end of a world ===== */

  private over() {
    if (this.state !== 'play') return;
    this.state = 'over';
    this.onEvent({ type: 'over' });
  }

  private clear() {
    this.state = 'clear';
    const correct = this.right.length - this.rightAtStart;
    const total = this.boss
      ? correct + this.mistakes.filter((mistake) => mistake.world === this.world).length
      : this.creatures.length;
    this.nectarTotal += this.nectar;
    this.onEvent({ type: 'cleared', result: { world: this.world, nectar: this.nectar, correct, total } });
  }

  /** The world after this one, if there is one */
  get nextWorld(): WorldIndex | null {
    const next = this.world + 1;
    return next < WORLD_COUNT ? (next as WorldIndex) : null;
  }
}
