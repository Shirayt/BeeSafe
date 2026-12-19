/**
 * Converting a unit from an older version of the template.
 *
 * migrations[n] converts a unit from version n - 1 to version n. It gets a copy and returns it. It never throws,
 * even on a broken unit: a broken item stays as it is, and problems() reports it.
 */
import { isRecord, type JsonRecord } from '../records.ts';

type Migration = (unit: JsonRecord) => JsonRecord;

const withoutEmpty = (record: JsonRecord): JsonRecord =>
  Object.fromEntries(Object.entries(record).filter(([, value]) => value !== undefined));

const eachRecord = (items: unknown[], change: (item: JsonRecord) => JsonRecord): unknown[] =>
  items.map((item) => (isRecord(item) ? change(item) : item));

/* The sign's name in a unit from version 1, which had no `sign` field. Content: every version 1 unit is Hebrew */
const DEFAULT_SIGN = 'סימן אזהרה';

export const migrations: Readonly<Record<number, Migration>> = {
  /* 1 → 2 (2026-12-12): the same field names in every stage, squad moved into s4, and fields the games never
     showed were removed. A unit with no version counts as version 1. Units saved after the template changed and
     before there were versions are already in the new shape, so this step only renames old fields that are
     there, and a unit in the new shape passes through it unchanged */
  2(u) {
    if (isRecord(u.s1) && Array.isArray(u.s1.clues))
      u.s1.clues = eachRecord(u.s1.clues, ({ evidence, where, ...clue }) =>
        withoutEmpty({
          ...clue,
          text: clue.text ?? evidence,
          screen: clue.screen ?? (where === 'notif' ? 'alerts' : where),
        }),
      );
    /* Version 1 had no sign, so only a red flag gets the general sign name. In a unit in the new shape a missing
       sign stays missing, so that problems() reports it */
    if (isRecord(u.s2) && Array.isArray(u.s2.items)) {
      u.s2.messages ??= eachRecord(u.s2.items, (message) =>
        withoutEmpty({ ...message, sign: message.sign ?? (message.flag ? DEFAULT_SIGN : undefined) }),
      );
      delete u.s2.items;
    }
    if (isRecord(u.s2) && Array.isArray(u.s2.messages))
      u.s2.messages = eachRecord(u.s2.messages, ({ realSender, ...message }) =>
        withoutEmpty({ ...message, realFrom: message.realFrom ?? realSender }),
      );
    if (isRecord(u.s3)) {
      if (!u.s3.warnings && Array.isArray(u.s3.rounds))
        u.s3.warnings = eachRecord(u.s3.rounds, (round) =>
          withoutEmpty({
            from: round.from,
            app: round.where,
            screen: round.screen,
            text: round.them,
            sign: round.sign ?? DEFAULT_SIGN,
            why: round.why,
            reply: round.good,
          }),
        );
      /* opener and bad never showed in the game */
      delete u.s3.rounds;
      delete u.s3.opener;
    }
    if (isRecord(u.squad) || isRecord(u.s4)) {
      const squad = isRecord(u.squad) ? u.squad : {};
      const s4 = isRecord(u.s4) ? { ...u.s4 } : {};
      /* signs, best and avoid never showed in the game */
      delete s4.signs;
      delete s4.best;
      delete s4.avoid;
      u.s4 = withoutEmpty({
        ...s4,
        friend: s4.friend ?? squad.friendName,
        scenario: s4.scenario ?? squad.scenario,
        helpful: s4.helpful ?? squad.helpful,
        harmful: s4.harmful ?? squad.harmful,
      });
      delete u.squad;
    }
    return u;
  },
  /* 2 → 3 (2026-12-13): every unit is written in one language, in `lang`. Until version 3 every unit was Hebrew */
  3(u) {
    u.lang ??= 'he';
    return u;
  },
  /* 3 → 4 (2026-12-16): the memory game (stage 5) is gone. Its skills for the certificate belong to the unit now,
     and its pairs are dropped */
  4(u) {
    if (isRecord(u.s5) && Array.isArray(u.s5.skills) && u.skills === undefined) u.skills = u.s5.skills;
    delete u.s5;
    return u;
  },
  /* 4 → 5 (2026-12-19): stage 1 is played in the phone of the unit "stranger". Its clues may say where in the phone
     they are (more screens), who wrote them and when, and have IDs; the unit may add decoys and the links between the
     clues. All of it is new and optional, so a unit from version 4 is already a unit of version 5 */
  5: (u) => u,
};
