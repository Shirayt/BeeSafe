/* The boss of stage 2, a cloud that rains messages from every world (bossInit, bossSpawn, bossHit and bossUpdate
   in stage-2.js). Each right decision weakens it, each wrong one strengthens it; from its second phase it also
   throws lightning */
import type { KingdomMessage } from '../../../content/types.ts';
import { TILE } from './worlds.ts';

export const BOSS_HP = 10;
/** Its creatures fall in at most this many at a time, per phase */
const LIVE_CAP = { 1: 2, 2: 3, 3: 3 } as const;
/** Steps between creatures, and between bolts of lightning, per phase */
const SPAWN_EVERY = { 1: 170, 2: 130, 3: 100 } as const;
const ZAP_EVERY = { 2: 260, 3: 180 } as const;
/** A bolt strikes this many steps after its ring appears, and is gone this many steps after it appears */
export const ZAP_STRIKE = 70;
const ZAP_GONE = 84;
/** The light of a right decision flies to the cloud in this many steps; at most this many fly at once */
export const ORB_STEPS = 32;
const MAX_ORBS = 6;
/** Steps from its defeat to the end of the world */
const DEFEAT_STEPS = 150;
/** The cloud stays between these columns, and QueenB left of the last */
export const BOSS_RIGHT_EDGE = 29;

export type BossPhase = 1 | 2 | 3;

/** A bolt of lightning: a ring on the ground at `x`, then the strike */
export interface Zap {
  x: number;
  age: number;
}

/** The light of a right decision, from where it was made to the cloud */
export interface Orb {
  x: number;
  y: number;
  age: number;
}

const phaseOf = (hp: number): BossPhase => (hp > 6 ? 1 : hp > 3 ? 2 : 3);

export class CloudBoss {
  hp = BOSS_HP;
  readonly max = BOSS_HP;
  phase: BossPhase = 1;
  /** Its column; it drifts from side to side */
  x: number;
  /** >0: it flashes bright, hit; <0: it darkens, fed by a mistake. Counts back to 0 */
  flash = 0;
  /** 0 while it fights, then the steps since its defeat */
  defeated = 0;
  zaps: Zap[] = [];
  orbs: Orb[] = [];
  private nextCreature = 150;
  private nextZap = 260;
  private next = 0;

  private readonly pool: readonly KingdomMessage[];

  /** `pool`: the messages it rains, in their order (shuffled before). `t`: the game's time */
  constructor(pool: readonly KingdomMessage[], t: number) {
    this.pool = pool;
    this.x = CloudBoss.drift(t);
  }

  static drift = (t: number) => 16 + Math.sin(t / 220) * 8;

  /** The next message it rains; they come round again */
  nextMessage(): KingdomMessage | undefined {
    return this.pool[this.next++ % this.pool.length];
  }

  /**
   * One step while it fights. `live`: how many of its creatures are still waiting. Says what to do: bring a
   * creature, warn of lightning, strike at a place, and whether a light reached it
   */
  step(t: number, live: number, queenX: number, random: () => number) {
    const happened = { spawn: false, zapWarning: false, strikes: [] as number[], orbLanded: false };
    this.x = CloudBoss.drift(t);
    if (--this.nextCreature <= 0) {
      if (live < LIVE_CAP[this.phase]) happened.spawn = true;
      this.nextCreature = SPAWN_EVERY[this.phase];
    }
    if (this.phase > 1 && --this.nextZap <= 0 && this.zaps.length < 2) {
      this.zaps.push({ x: queenX + (random() * 40 - 20), age: 0 });
      this.nextZap = this.phase === 2 ? ZAP_EVERY[2] : ZAP_EVERY[3];
      happened.zapWarning = true;
    }
    for (const zap of this.zaps) {
      zap.age++;
      if (zap.age === ZAP_STRIKE) happened.strikes.push(zap.x);
    }
    this.zaps = this.zaps.filter((zap) => zap.age < ZAP_GONE);
    for (const orb of this.orbs) orb.age++;
    this.orbs = this.orbs.filter((orb) => {
      if (orb.age < ORB_STEPS) return true;
      this.flash = 12;
      happened.orbLanded = true;
      return false;
    });
    if (this.flash > 0) this.flash--;
    if (this.flash < 0) this.flash++;
    return happened;
  }

  /**
   * A decision on one of its creatures, made at (x, y). Says whether its phase went up, and whether it is
   * defeated now
   */
  hit(right: boolean, x: number, y: number): { phaseUp: BossPhase | null; defeated: boolean } {
    if (right) {
      this.hp--;
      if (this.orbs.length < MAX_ORBS) this.orbs.push({ x, y, age: 0 });
    } else {
      this.hp = Math.min(this.max, this.hp + 1);
      this.flash = -14;
    }
    const phase = phaseOf(this.hp);
    const phaseUp = phase > this.phase ? phase : null;
    this.phase = phase;
    const defeated = this.hp <= 0;
    if (defeated) this.defeated = 1;
    return { phaseUp, defeated };
  }

  /** One step after its defeat; true when the world is over */
  stepDefeated(): boolean {
    this.defeated++;
    return this.defeated === DEFEAT_STEPS;
  }

  /** Where a creature it brings lands: about under it, not on QueenB, inside the arena */
  landingColumn(queenColumn: number, random: () => number): number {
    let c = Math.round(this.x + (random() * 6 - 3));
    if (Math.abs(c - queenColumn) < 3) c += c < queenColumn ? -5 : 5;
    return Math.max(2, Math.min(BOSS_RIGHT_EDGE - 1, c));
  }

  /** The arena's right edge, in the game's pixels */
  static readonly rightEdge = BOSS_RIGHT_EDGE * TILE;
}
