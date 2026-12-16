// Units as they were saved in older versions of the template, for the migration tests.
import { bully } from './ready-units.ts';

/** "bully" as it was saved in version 1 of the template, before the fields were renamed */
export function bullyInVersion1(): Record<string, unknown> {
  const { templateVersion: _version, skills, s1, s2, s3, s4, ...rest } = bully();
  const { warnings, ...s3WithoutWarnings } = s3;
  return {
    ...rest,
    s1: { ...s1, clues: s1.clues.map(({ text, ...clue }) => ({ ...clue, evidence: text })) },
    s2: { items: s2.messages.map(({ realFrom, ...message }) => ({ ...message, realSender: realFrom })) },
    s3: {
      ...s3WithoutWarnings,
      opener: 'מצב פתיחה',
      rounds: warnings.map(({ text, reply, app, ...warning }) => ({
        ...warning,
        them: text,
        good: reply,
        where: app,
        bad: 'x',
      })),
    },
    squad: { friendName: s4.friend, scenario: s4.scenario, helpful: s4.helpful, harmful: s4.harmful },
    s4: { friend: s4.friend, signs: [], best: 'x', avoid: 'x' },
    /* The memory game, which had its own part, and the skills of the certificate */
    s5: { pairs: [{ situation: 'מצב', response: 'תגובה', lesson: 'שיעור', stage: 1 }], skills },
  };
}
