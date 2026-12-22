import { checkDraftV5, parseUnitV5, type UnitV5 } from '@beesafe/shared';
import { describe, expect, test } from 'vitest';
import { beeKingdom as arabicKingdom } from './ar/bee-kingdom.ts';
import { swarm as arabicSwarm } from './ar/swarm.ts';
import { timeMachine as arabicMachine } from './ar/time-machine.ts';
import { beeKingdom as hebrewKingdom } from './he/bee-kingdom.ts';
import { swarm as hebrewSwarm } from './he/swarm.ts';
import { timeMachine as hebrewMachine } from './he/time-machine.ts';
import { viewOfCase } from './phone-view/case-view.ts';
import arabicDraft from '../../../backend/test/fixtures/generated/ar.json';
import hebrewDraft from '../../../backend/test/fixtures/generated/he.json';
import { kingdomPlanFor } from '../pages/stage/bee-kingdom/kingdom-messages.ts';
import { squadFor } from '../pages/stage/swarm/squad.ts';
import { buildTimeMachinePlan } from '../pages/stage/time-machine/levels.ts';

/*
 * Step 10a of docs/phone-catalog.md: a draft the generation endpoint wrote (its mock provider, for a topic no game was built
 * for) goes through the same four builders as the production units, which have no branch for any unit. The drafts are kept
 * in backend/test/fixtures/generated, and the backend's tests fail if the generator stops writing them.
 */
const DRAFTS = { he: hebrewDraft, ar: arabicDraft };
const TEXTS = {
  he: { kingdom: hebrewKingdom, machine: hebrewMachine, swarm: hebrewSwarm },
  ar: { kingdom: arabicKingdom, machine: arabicMachine, swarm: arabicSwarm },
};

describe.each(['he', 'ar'] as const)('a generated draft in %s', (lang) => {
  const raw = DRAFTS[lang];
  const parsed = parseUnitV5(raw);
  if (!parsed.ok) throw new Error(JSON.stringify(parsed.problems));
  const unit: UnitV5 = parsed.unit;
  const text = TEXTS[lang];

  test('passes the validator the server and the editor run', () => {
    expect(checkDraftV5(raw)).toMatchObject({ ok: true, problems: [] });
    expect(unit.lang).toBe(lang);
  });

  test('stage 1: a phone with clues, and connections between them', () => {
    const view = viewOfCase(unit.s1, lang);
    const clues = unit.s1.items.filter(({ clue }) => clue === true).map(({ id }) => id);
    expect(view.apps.length).toBeGreaterThan(0);
    expect(unit.s1.connections.length).toBeGreaterThanOrEqual(4);
    for (const { a, b } of unit.s1.connections) expect(clues).toEqual(expect.arrayContaining([a, b]));
  });

  test('stage 2: every world plays a pool of safe messages and red flags', () => {
    const plan = kingdomPlanFor(unit.s2, text.kingdom);
    for (const world of [0, 1, 2, 3] as const) {
      const messages = plan.messagesOf(world);
      expect(messages.some(({ flag }) => flag)).toBe(true);
      expect(messages.some(({ flag }) => !flag)).toBe(true);
    }
  });

  test('stage 3: levels play every warning of the draft', () => {
    const plan = buildTimeMachinePlan(unit.s3, text.machine);
    expect(plan.levels.length).toBeGreaterThan(0);
    const planned = JSON.stringify(plan.levels);
    for (const { text: warning } of unit.s3.warnings)
      expect(planned).toContain(JSON.stringify(warning).slice(1, -1));
  });

  test('stage 4: a squad of the draft’s own friend and actions', () => {
    const plan = squadFor(unit.s4, text.swarm);
    expect(plan.squad.friend).toBe(unit.s4.friend);
  });
});
