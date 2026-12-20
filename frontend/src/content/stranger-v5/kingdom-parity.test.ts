/* Moving Noa's stage 2 into her unit lost nothing: every message, opening and lesson of the old content is in the data
   the game plays, in both languages, and the truth lens shows what it showed. Goes with the legacy content (docs/phone-catalog.md) */
import { describe, expect, test } from 'vitest';
import { beeKingdom as arabicText } from '../ar/bee-kingdom.ts';
import { beeKingdom as hebrewText } from '../he/bee-kingdom.ts';
import { forLevel, kingdomPlanFor } from '../../pages/stage/bee-kingdom/kingdom-messages.ts';
import { scanMessage } from '../../pages/stage/bee-kingdom/lens-scan.ts';
import { beeKingdomOf } from '../../test/bee-kingdoms.ts';
import { beeKingdom as oldArabic } from '../../../../backend/legacy/story/kingdom.ar.ts';
import { beeKingdom as oldHebrew } from '../../../../backend/legacy/story/kingdom.he.ts';
import { oldLens } from '../../../../backend/legacy/story/kingdom-scan.ts';
import type { BeeKingdomText } from '../../../../backend/legacy/story/kingdom-types.ts';

const WORLDS = [0, 1, 2, 3] as const;
const unmarked = (parts: { text: string; marked: boolean }[]) =>
  parts
    .filter((part) => part.marked)
    .map((part) => part.text)
    .join('')
    .replace(/\s/g, '');

describe.each([
  ['he', oldHebrew, hebrewText],
  ['ar', oldArabic, arabicText],
] as const)('Noa’s Bee Kingdom in %s', (lang, old: BeeKingdomText, text) => {
  const plan = kingdomPlanFor(beeKingdomOf('stranger', lang), text);
  const everyOld = old.worlds.flatMap((world) => world.messages);

  test('each world plays every message it played, in order, with the same text, flag, reason, sender and level', () => {
    for (const world of [0, 1, 2] as const) {
      const played = plan.messagesOf(world);
      const was = old.worlds[world].messages;
      expect(played).toHaveLength(was.length);
      was.forEach((message, i) => {
        expect(played[i], `${String(world)}.${String(i)}`).toMatchObject({
          from: message.from,
          text: message.text,
          flag: message.flag,
          why: message.why,
          ...(message.realSender !== undefined && { realSender: message.realSender }),
          ...(message.hardOnly !== undefined && { hardOnly: message.hardOnly }),
        });
        expect(Boolean(played[i]?.hardOnly)).toBe(Boolean(message.hardOnly));
        expect(Boolean(played[i]?.realSender)).toBe(Boolean(message.realSender));
      });
    }
  });

  test('the boss rains the messages of every world, as before', () => {
    expect(plan.messagesOf(3).map(({ text: each }) => each)).toEqual(everyOld.map(({ text: each }) => each));
    for (const level of ['easy', 'hard'] as const)
      expect(forLevel(plan.messagesOf(3), level)).toHaveLength(
        everyOld.filter((message) => level === 'hard' || !message.hardOnly).length,
      );
  });

  test('every world opens with the line it opened with, and the end has the lesson it had', () => {
    for (const world of WORLDS) expect(plan.introOf(world)).toEqual(old.worlds[world].intro);
    expect(plan.lesson).toBe(old.end.key);
  });

  test('the truth lens marks the same phrases and names the same signs in every message', () => {
    for (const world of [0, 1, 2] as const)
      plan.messagesOf(world).forEach((message, i) => {
        const was = old.worlds[world].messages[i];
        if (!was) throw new Error('No old message');
        const before = oldLens(was, old);
        const now = scanMessage(message, { impersonationSign: text.impersonationSign });
        expect(now.signs, was.text).toEqual(before.signs);
        expect(unmarked(now.parts), was.text).toBe(
          before.marked
            .map(({ words }) => words)
            .join('')
            .replace(/\s/g, ''),
        );
      });
  });
});
