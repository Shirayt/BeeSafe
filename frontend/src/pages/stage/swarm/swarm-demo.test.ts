import { expect, test } from 'vitest';
import { SwarmDemo, type DemoAction } from './swarm-demo.ts';

const FRAME = 1 / 60;
const TEXTS = { helps: 'בועה שעוזרת', avoid: 'בועה שלא עוזרת' };

/* The width of the demo on a small phone, a phone and a computer */
test.each([260, 320, 500])('at %i px: a touch, then honey, with no bees, again and again', (width) => {
  const demo = new SwarmDemo(width, TEXTS, (text) => text.length * 8);
  for (let round = 0; round < 2; round++) {
    const { game } = demo;
    const seen: string[] = [];
    const note = (what: string) => {
      if (!seen.includes(what)) seen.push(what);
    };
    const actions = new Set<DemoAction>();
    let bubbles = 0;
    while (demo.game === game) {
      actions.add(demo.action);
      demo.step(FRAME);
      for (const b of game.bubbles) {
        if (b.good && b.st === 'pop') note('collected');
        if (!b.good && b.honey) note('honey');
        expect(b.x - b.w / 2).toBeGreaterThanOrEqual(0);
        expect(b.x + b.w / 2).toBeLessThanOrEqual(width);
      }
      if (game.shots.length) note('shot');
      bubbles = Math.max(bubbles, game.bubbles.length);
      expect(game.bees).toHaveLength(0);
      expect(game.phase).toBe('collect');
    }
    expect(seen).toEqual(['collected', 'shot', 'honey']);
    expect([...actions]).toEqual(['collect', 'honey']);
    /* One at a time: the engine sends none of its own */
    expect(bubbles).toBe(1);
    expect(game.avoid).toHaveLength(0);
    expect(game.bubbles).toHaveLength(0);
  }
});
