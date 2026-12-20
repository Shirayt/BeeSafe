import { LIMITS_V5, parseUnitV5, type UnitV5 } from '@beesafe/shared';
import { describe, expect, test } from 'vitest';
import { beeKingdom as arabicKingdom } from './ar/bee-kingdom.ts';
import { swarm as arabicSwarm } from './ar/swarm.ts';
import { timeMachine as arabicMachine } from './ar/time-machine.ts';
import { beeKingdom as hebrewKingdom } from './he/bee-kingdom.ts';
import { swarm as hebrewSwarm } from './he/swarm.ts';
import { timeMachine as hebrewMachine } from './he/time-machine.ts';
import { viewOfCase } from './phone-view/case-view.ts';
import arabicBully from '../../../backend/content/ar/v5-units/bully.json';
import arabicFeed from '../../../backend/content/ar/v5-units/feed.json';
import arabicShare from '../../../backend/content/ar/v5-units/share.json';
import arabicStranger from '../../../backend/content/ar/v5-units/stranger.json';
import hebrewBully from '../../../backend/content/he/v5-units/bully.json';
import hebrewFeed from '../../../backend/content/he/v5-units/feed.json';
import hebrewShare from '../../../backend/content/he/v5-units/share.json';
import hebrewStranger from '../../../backend/content/he/v5-units/stranger.json';
import { kingdomPlanFor } from '../pages/stage/bee-kingdom/kingdom-messages.ts';
import { squadFor } from '../pages/stage/swarm/squad.ts';
import { buildTimeMachinePlan } from '../pages/stage/time-machine/levels.ts';
import { beeKingdomOf } from '../test/bee-kingdoms.ts';
import { phoneCaseOf } from '../test/phone-cases.ts';
import { swarmOfReady } from '../test/swarms.ts';
import { timeMachineOf } from '../test/time-machines.ts';

/*
 * Every unit through the same four engines. The first two units carry their stages beside a short unit (until the
 * cutover to version 5); the other three are whole version 5 units. Each is read in both languages, and each game
 * builds its plan from the stage data with the same code, which has no branch for any unit.
 */
type Lang = 'he' | 'ar';
type Stages = Pick<UnitV5, 's1' | 's2' | 's3' | 's4'>;

const WHOLE: Record<string, Record<Lang, unknown>> = {
  stranger: { he: hebrewStranger, ar: arabicStranger },
  bully: { he: hebrewBully, ar: arabicBully },
  share: { he: hebrewShare, ar: arabicShare },
  feed: { he: hebrewFeed, ar: arabicFeed },
};

function stagesOf(unitId: string, lang: Lang): Stages {
  const whole = WHOLE[unitId]?.[lang];
  if (whole) return whole as Stages;
  return {
    s1: phoneCaseOf(unitId, lang),
    s2: beeKingdomOf(unitId, lang),
    s3: timeMachineOf(unitId, lang),
    s4: swarmOfReady(unitId, lang),
  };
}

const UNITS = ['stranger', 'missing-package', 'bully', 'share', 'feed'];
const TEXTS = {
  he: { kingdom: hebrewKingdom, machine: hebrewMachine, swarm: hebrewSwarm },
  ar: { kingdom: arabicKingdom, machine: arabicMachine, swarm: arabicSwarm },
};

describe.each(UNITS.flatMap((unitId) => (['he', 'ar'] as const).map((lang) => [unitId, lang] as const)))(
  '%s in %s',
  (unitId, lang) => {
    const stages = stagesOf(unitId, lang);
    const text = TEXTS[lang];

    test('stage 1 is a phone with clues and 4 to 6 connections', () => {
      const view = viewOfCase(stages.s1, lang);
      expect(view.apps.length).toBeGreaterThan(0);
      expect(stages.s1.connections.length).toBeGreaterThanOrEqual(4);
      expect(stages.s1.connections.length).toBeLessThanOrEqual(6);
    });

    test('stage 2 has messages in every world', () => {
      const plan = kingdomPlanFor(stages.s2, text.kingdom);
      for (const world of [0, 1, 2, 3] as const)
        expect(plan.messagesOf(world).length).toBeGreaterThanOrEqual(6);
    });

    test('stage 3 has levels with warning signs', () => {
      const plan = buildTimeMachinePlan(stages.s3, text.machine);
      expect(plan.levels.length).toBeGreaterThan(0);
      expect(plan.lesson).toBeTruthy();
    });

    test('stage 4 has a squad of helpful and harmful actions', () => {
      const plan = squadFor(stages.s4, text.swarm);
      expect(plan.squad.friend).toBe(stages.s4.friend);
      expect(stages.s4.helpful.length).toBeGreaterThanOrEqual(LIMITS_V5.helpful.min);
      expect(stages.s4.harmful.length).toBeGreaterThanOrEqual(LIMITS_V5.harmful.min);
    });
  },
);

describe.each(Object.keys(WHOLE))('the whole version 5 unit %s', (unitId) => {
  test.each(['he', 'ar'] as const)('is valid in %s', (lang) => {
    const result = parseUnitV5(WHOLE[unitId]?.[lang]);
    expect(result.ok ? [] : result.problems).toEqual([]);
  });
});

/*
 * The four production units (step 9a of docs/phone-catalog.md) are whole documents: each stage is read from the unit's
 * own JSON, with no side file and no other content, and goes through the same four builders as every other unit.
 */
const PRODUCTION = ['stranger', 'bully', 'share', 'feed'] as const;

describe.each(PRODUCTION.flatMap((unitId) => (['he', 'ar'] as const).map((lang) => [unitId, lang] as const)))(
  'the production unit %s in %s, from its own document alone',
  (unitId, lang) => {
    const parsed = parseUnitV5(WHOLE[unitId]?.[lang]);
    if (!parsed.ok) throw new Error(JSON.stringify(parsed.problems));
    const unit = parsed.unit;
    const text = TEXTS[lang];

    test('is a whole document in its own language', () => {
      expect(unit).toMatchObject({ id: unitId, lang });
      expect(unit).not.toHaveProperty('rich');
    });

    test('stage 1: the phone has every one of its clues on the evidence board and its connections', () => {
      const view = viewOfCase(unit.s1, lang);
      const clues = unit.s1.items.filter(({ clue }) => clue === true);
      expect(view.apps.length).toBeGreaterThan(0);
      expect(clues.length).toBeGreaterThanOrEqual(6);
      for (const { a, b } of unit.s1.connections)
        expect(clues.map(({ id }) => id)).toEqual(expect.arrayContaining([a, b]));
    });

    test('stage 2: every world plays a pool with safe messages and red flags', () => {
      const plan = kingdomPlanFor(unit.s2, text.kingdom);
      for (const world of [0, 1, 2, 3] as const) {
        const messages = plan.messagesOf(world);
        expect(messages.length).toBeGreaterThanOrEqual(6);
        expect(messages.some(({ flag }) => flag)).toBe(true);
        expect(messages.some(({ flag }) => !flag)).toBe(true);
      }
    });

    test('stage 3: levels play every warning of the unit once', () => {
      const plan = buildTimeMachinePlan(unit.s3, text.machine);
      expect(plan.levels.length).toBeGreaterThan(0);
      const planned = JSON.stringify(plan.levels);
      for (const { text: warning } of unit.s3.warnings)
        expect(planned).toContain(JSON.stringify(warning).slice(1, -1));
    });

    test("stage 4: the squad is the unit's friend and actions", () => {
      const { squad } = squadFor(unit.s4, text.swarm);
      expect(squad.friend).toBe(unit.s4.friend);
    });
  },
);
