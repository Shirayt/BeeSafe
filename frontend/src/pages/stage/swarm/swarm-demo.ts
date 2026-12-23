/* The brief's demo: the real game (swarm-game.ts), flown by a script instead of the player. QueenB touches a helpful
   bubble, then shoots honey at a harmful one, and flies back to where she started. No bees join and nothing is counted.
   Without React, the DOM or a canvas */
import { RULES, SwarmGame, type GameRules, type SwarmOptions } from './swarm-game.ts';

/** What the demo shows now: one of the two actions */
export type DemoAction = 'collect' | 'honey';

export interface DemoTexts {
  helps: string;
  avoid: string;
}

/** The engine's arena is this high; the demo shows only DEMO_VIEW of it, from DEMO_VIEW_TOP: it has no bar or notes */
const ARENA_HEIGHT = 220;
export const DEMO_VIEW_TOP = 28;
export const DEMO_VIEW = 136;

/** The game's rules, slower, for a game that never ends and sends no bubbles of its own: it may send only harmful
    ones, and the demo's squad has none */
const DEMO_RULES: GameRules = {
  ...RULES,
  speed: 0.34,
  drift: 0,
  harmfulShare: 2,
  seconds: Infinity,
  life: Infinity,
};

/* The script, in seconds */
const FLY_AT = 1.3;
const HARMFUL_AT = 3;
const NEAR_AT = 4.1;
const SHOOT_AT = 5.3;
const BACK_AT = 6.7;
const DEMO_SECONDS = 8.6;
/** A moment with the honey on the harmful bubble: the one picture shown to who asked for less motion */
export const STILL_AT = 5.75;

/** How far from the bubble's edge QueenB shoots: inside HONEY_RANGE, and too far to touch */
const SHOOT_FROM = 52;

export class SwarmDemo {
  game: SwarmGame;
  action: DemoAction = 'collect';
  private t = 0;
  private readonly width: number;
  private readonly texts: DemoTexts;
  private readonly measure: SwarmOptions['measure'];

  constructor(width: number, texts: DemoTexts, measure: SwarmOptions['measure']) {
    this.width = width;
    this.texts = texts;
    this.measure = measure;
    this.game = this.newGame();
  }

  /** Moves the demo on by `dt` seconds; at its end it starts again */
  step(dt: number) {
    const before = this.t;
    this.t += dt;
    const reached = (at: number) => before < at && this.t >= at;
    const { game, width } = this;
    if (reached(FLY_AT)) this.flyTo(width * 0.27);
    if (reached(HARMFUL_AT)) {
      this.action = 'honey';
      this.addBubble(false);
    }
    const harmful = game.bubbles.find((bubble) => !bubble.good);
    if (reached(NEAR_AT) && harmful) this.flyTo(harmful.x - harmful.w / 2 - SHOOT_FROM);
    if (reached(SHOOT_AT)) game.shootHoney();
    if (reached(BACK_AT)) this.flyTo(this.startX);
    game.step(dt);
    if (this.t >= DEMO_SECONDS) {
      this.t = 0;
      this.action = 'collect';
      this.game = this.newGame();
    }
  }

  private get startX() {
    return this.width * 0.84;
  }

  private newGame(): SwarmGame {
    const game = new SwarmGame(
      /* One helpful action that never comes keeps the game collecting */
      { friend: '', scenario: '', helpful: [{ text: this.texts.helps, why: '' }], harmful: [] },
      DEMO_RULES,
      {
        measure: this.measure,
        onEvent: (event) => {
          if (event.type !== 'collected') return;
          game.bees = [];
          game.fx = [];
        },
      },
    );
    game.resize(this.width, ARENA_HEIGHT);
    game.q.x = this.startX;
    game.q.y = ARENA_HEIGHT / 2 - 14;
    game.path = [{ x: game.q.x, y: game.q.y }];
    game.go();
    this.addBubble(true, game);
    return game;
  }

  private flyTo(x: number) {
    this.game.pointAt({ x, y: this.game.q.y });
  }

  /** The helpful one on the left, the harmful one on the right */
  private addBubble(good: boolean, game = this.game) {
    const text = good ? this.texts.helps : this.texts.avoid;
    const layout = game.layout(text);
    game.bubbles.push({
      ...layout,
      item: { text, why: '', i: 0 },
      good,
      x: good ? this.width * 0.27 : this.width - layout.w / 2 - Math.max(10, this.width * 0.07),
      y: game.q.y,
      vx: 0,
      vy: 0,
      age: 0,
      ph: 1,
      st: 'live',
      pt: 0,
    });
  }
}
