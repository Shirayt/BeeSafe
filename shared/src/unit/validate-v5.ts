import { kingdomForLevel, kingdomWindow } from './kingdom-pools.ts';
/**
 * The check of a version 5 unit: what is missing or wrong in it, and where. Nothing throws, and every problem is
 * found in one pass, so a teacher sees everything to fix at once. An empty list means the unit is playable.
 *
 * Three layers, in the order a person reads the unit:
 * 1. The shape of each part: fields, types, lengths (the `FIELDS` below).
 * 2. The phone case against the catalog: each item in an app that accepts its type, with the fields its type has.
 * 3. The references: every ID points at something that is there, a clue can be reached, a connection is valid.
 *
 * What it cannot check, a teacher checks in the preview: that each right explanation follows from its two clues,
 * that the wrong ones are believable, and that nothing blames the owner.
 */
import { isRecord, type JsonRecord } from '../records.ts';
import { closestName } from './closest-name.ts';
import { FIXED_STRINGS_V5, translationProblems, type TranslationProblem } from './translation.ts';
import {
  APP_IDS,
  APPS,
  CALL_DIRECTIONS,
  CONNECTION_RULES,
  HOURS_IN_DAY,
  ITEM_FIELD_NAMES,
  ITEM_TYPE_IDS,
  ITEM_TYPES,
  OWN_FIELDS,
  PICTURE_IDS,
  SHARED_FIELDS,
  THREAD_KINDS,
  fieldsOfType,
  isAppId,
  isItemTypeId,
  isPictureId,
  type FieldKind,
  type ItemTypeId,
} from './phone-catalog.ts';
import {
  PROBLEM_CODES_V5,
  type AdviceV5,
  type ProblemCodeV5,
  type ProblemParamsV5,
  type ProblemV5,
  type ReferenceTarget,
} from './problems-v5.ts';
import {
  FRIEND_GENDERS,
  LIMITS_V5,
  SCREENS_V5,
  SCRIPT_KINDS,
  VERSION_V5,
  WORLD_IDS,
  type PhoneCase,
  type UnitV5,
} from './unit-v5.ts';

export { PROBLEM_CODES_V5 };

type Out = ProblemV5[];

function add<Code extends ProblemCodeV5>(
  out: Out,
  path: string,
  code: Code,
  params: ProblemParamsV5[Code],
): void {
  out.push({ path, code, params } as ProblemV5);
}

const at = (path: string, key: string | number): string => (path ? `${path}.${String(key)}` : String(key));
const lengthOf = (value: string): number => Array.from(value).length;
const normal = (value: string): string => value.trim().replace(/\s+/g, ' ').toLowerCase();
const recordsOf = (value: unknown): JsonRecord[] => (Array.isArray(value) ? value.filter(isRecord) : []);

/* ===== Fields: what each kind of value must be ===== */

/** A field: how to check a value that is there, and the problem to report when it is missing */
interface Field {
  missing: ProblemCodeV5;
  check: (out: Out, value: unknown, path: string) => void;
}
interface Entry extends Field {
  required: boolean;
}
const req = (field: Field): Entry => ({ ...field, required: true });
const opt = (field: Field): Entry => ({ ...field, required: false });

/** Steps 3-4 and docs/todo.md temporarily keep stored unit colours readable: the validator accepts and ignores them. */
const DEPRECATED_PHONE_COLOR_FIELDS: Readonly<Record<'thread' | 'event', ReadonlySet<string>>> = {
  thread: new Set(['color']),
  event: new Set(['color']),
};

const text = (max: number = LIMITS_V5.text): Field => ({
  missing: 'missing-text',
  check: (out, value, path) => {
    if (typeof value !== 'string') add(out, path, 'wrong-type', { expected: 'text' });
    else if (!/\S/.test(value)) add(out, path, 'missing-text', {});
    else if (lengthOf(value) > max) add(out, path, 'too-long', { max, length: lengthOf(value) });
  },
});

/** A short name in English, which saved boards and translations refer to */
const ID_PATTERN = /^[A-Za-z][A-Za-z0-9_-]*$/;
const identifier: Field = {
  missing: 'missing-text',
  check: (out, value, path) => {
    if (typeof value !== 'string') add(out, path, 'wrong-type', { expected: 'text' });
    else if (!ID_PATTERN.test(value) || value.length > LIMITS_V5.id)
      add(out, path, 'bad-format', { expected: 'id' });
  },
};

const bool: Field = {
  missing: 'missing-value',
  check: (out, value, path) => {
    if (typeof value !== 'boolean') add(out, path, 'wrong-type', { expected: 'boolean' });
  },
};

const whole = (min: number, max: number): Field => ({
  missing: 'missing-value',
  check: (out, value, path) => {
    if (typeof value !== 'number' || !Number.isInteger(value))
      add(out, path, 'wrong-type', { expected: 'integer' });
    else if (value < min || value > max) add(out, path, 'out-of-range', { min, max });
  },
});

const oneOf = (allowed: readonly (string | number)[]): Field => ({
  missing: 'missing-value',
  check: (out, value, path) => {
    if (!allowed.some((entry) => entry === value)) add(out, path, 'not-allowed', { allowed: [...allowed] });
  },
});

/** A list. `min` and `max` are limits, `exact` is a count it must have. A `max` keeps one unit from being huge */
function list(
  item: Field['check'],
  { min, max, exact }: { min?: number; max?: number; exact?: number } = {},
): Field {
  return {
    missing: 'missing-list',
    check: (out, value, path) => {
      if (!Array.isArray(value)) {
        add(out, path, 'wrong-type', { expected: 'list' });
        return;
      }
      const count = value.length;
      if (exact !== undefined && count !== exact) add(out, path, 'wrong-count', { expected: exact, count });
      else if (min !== undefined && count < min) add(out, path, 'too-few', { min, count });
      else if (max !== undefined && count > max) add(out, path, 'too-many', { max, count });
      value.forEach((entry: unknown, i) => {
        item(out, entry, at(path, i));
      });
    },
  };
}

/** An object whose fields are exactly these: another field is reported, with the closest name when there is one */
function shape(fields: Record<string, Entry>, ignored: ReadonlySet<string> = new Set()): Field {
  return {
    missing: 'missing-part',
    check: (out, value, path) => {
      if (!isRecord(value)) {
        add(out, path, 'wrong-type', { expected: 'object' });
        return;
      }
      checkFields(out, value, path, fields, ignored);
    },
  };
}

function checkFields(
  out: Out,
  record: JsonRecord,
  path: string,
  fields: Record<string, Entry>,
  ignored: ReadonlySet<string>,
): void {
  for (const [name, entry] of Object.entries(fields)) {
    const value = record[name];
    if (value === undefined) {
      if (entry.required) add(out, at(path, name), entry.missing, {});
    } else entry.check(out, value, at(path, name));
  }
  for (const name of Object.keys(record)) {
    if (Object.hasOwn(fields, name) || ignored.has(name)) continue;
    const suggestion = closestName(name, Object.keys(fields));
    add(out, at(path, name), 'unknown-field', suggestion ? { suggestion } : {});
  }
}

const textList = (exact?: number): Field =>
  list(
    (out, value, path) => {
      text().check(out, value, path);
    },
    exact === undefined ? { max: LIMITS_V5.max.hints } : { exact },
  );

/* ===== The parts that are not the phone case ===== */

const queenb = {
  opening: opt(text()),
  hints: opt(textList()),
};

const kingdomMark = shape({ sign: req(text()), words: req(text()) });

const sortMessage = shape({
  from: req(text()),
  text: req(text()),
  flag: req(bool),
  why: req(text()),
  sign: opt(text()),
  words: opt(text()),
  marks: opt(list(kingdomMark.check, { max: LIMITS_V5.max.marks })),
  realFrom: opt(text()),
  hardOnly: opt(bool),
});

/** A red flag needs a sign, and the words that show it must be in the message */
function checkMessages(out: Out, messages: unknown, path: string): void {
  if (!Array.isArray(messages)) return;
  messages.forEach((message: unknown, i) => {
    if (!isRecord(message)) return;
    const here = at(path, i);
    if (message.flag === true && message.sign === undefined) add(out, at(here, 'sign'), 'missing-text', {});
    if (
      typeof message.words === 'string' &&
      typeof message.text === 'string' &&
      !message.text.includes(message.words)
    )
      add(out, at(here, 'words'), 'not-in-text', { of: 'text' });
    if (Array.isArray(message.marks))
      message.marks.forEach((mark: unknown, j) => {
        if (isRecord(mark) && typeof mark.words === 'string' && typeof message.text === 'string')
          if (!message.text.includes(mark.words))
            add(out, at(at(here, 'marks'), j) + '.words', 'not-in-text', { of: 'text' });
      });
  });
}

const swarmAction = shape({
  text: req(text(LIMITS_V5.actionLength)),
  why: req(text()),
});

const S2 = shape({
  messages: opt(list(sortMessage.check, { min: LIMITS_V5.messages.min, max: LIMITS_V5.max.messages })),
  worlds: opt(
    list(
      (out, world, path) => {
        shape({
          world: req(oneOf(WORLD_IDS)),
          opening: opt(text()),
          messages: opt(
            list(sortMessage.check, { min: LIMITS_V5.messages.min, max: LIMITS_V5.max.messages }),
          ),
        }).check(out, world, path);
      },
      { max: WORLD_IDS.length },
    ),
  ),
  lesson: opt(text()),
  ...queenb,
});

const warningFields = {
  id: req(identifier),
  from: opt(text()),
  app: opt(text()),
  screen: opt(oneOf(SCREENS_V5)),
  text: req(text()),
};

const S3 = shape({
  chatName: opt(text()),
  groupName: opt(text()),
  warnings: req(
    list(shape({ ...warningFields, sign: req(text()), why: req(text()), reply: req(text()) }).check, {
      min: LIMITS_V5.warnings.min,
      max: LIMITS_V5.max.warnings,
    }),
  ),
  tricky: opt(list(shape({ ...warningFields, why: req(text()) }).check, { max: LIMITS_V5.max.warnings })),
  story: opt(
    shape({
      alerts: opt(list(text().check, { min: 1, max: 5 })),
      plea: opt(text()),
      thanks: opt(text()),
      afterReplay: opt(text()),
      captions: opt(
        list(
          (out, value, path) => {
            text().check(out, value, path);
          },
          { exact: LIMITS_V5.captions },
        ),
      ),
    }),
  ),
  script: opt(
    list(
      shape({
        screen: req(oneOf(SCREENS_V5)),
        picture: opt(picture()),
        name: opt(text()),
        sub: opt(text()),
        day: req(whole(LIMITS_V5.days.min, LIMITS_V5.days.max)),
        messages: req(
          list(
            shape({
              kind: req(oneOf(SCRIPT_KINDS)),
              ref: opt(identifier),
              text: opt(text()),
              from: opt(text()),
              app: opt(text()),
              picture: opt(picture()),
            }).check,
            { min: 1, max: LIMITS_V5.max.scriptMessages },
          ),
        ),
      }).check,
    ),
  ),
  lesson: opt(text()),
  /* Stage 3 opens with `story.plea`, so it takes no `opening`: a field the game ignores is refused */
  hints: queenb.hints,
});

const S4 = shape({
  friend: req(text()),
  friendGender: opt(oneOf(FRIEND_GENDERS)),
  scenario: req(text()),
  helpful: req(list(swarmAction.check, { min: LIMITS_V5.helpful.min, max: LIMITS_V5.max.actions })),
  harmful: req(list(swarmAction.check, { min: LIMITS_V5.harmful.min, max: LIMITS_V5.max.actions })),
  lesson: opt(text()),
  ...queenb,
});

/** A picture from the approved library; a name that is not in it comes with the closest one */
function picture(): Field {
  return {
    missing: 'missing-text',
    check: (out, value, path) => {
      if (typeof value !== 'string') add(out, path, 'wrong-type', { expected: 'text' });
      else if (!isPictureId(value)) {
        const suggestion = closestName(value, PICTURE_IDS);
        add(out, path, 'unknown-picture', suggestion ? { suggestion } : {});
      }
    },
  };
}

/** Everything in s3 that points at another part: a scripted message at a warning or a tricky message */
function checkScript(out: Out, s3: JsonRecord): void {
  uniqueIds(out, s3.warnings, 's3.warnings');
  uniqueIds(out, s3.tricky, 's3.tricky');
  if (!Array.isArray(s3.script)) return;
  const scripted = s3.script.length > 0;
  if (scripted && s3.script.length !== 3)
    add(out, 's3.script', 'wrong-count', { expected: 3, count: s3.script.length });
  const ids = (list: unknown): Set<string> =>
    new Set(recordsOf(list).flatMap(({ id }) => (typeof id === 'string' ? [id] : [])));
  const warnings = ids(s3.warnings);
  const tricky = ids(s3.tricky);
  const used = new Set<string>();
  const screens = new Map<string, string>();
  const shownWarnings = new Map<string, string>();
  let previousDay = 0;

  s3.script.forEach((screen: unknown, i) => {
    if (!isRecord(screen)) return;
    const here = at('s3.script', i);
    if (
      typeof screen.day === 'number' &&
      Number.isInteger(screen.day) &&
      screen.day >= 1 &&
      screen.day <= LIMITS_V5.days.max
    ) {
      const max = LIMITS_V5.days.max - (SCREENS_V5.length - 1 - i);
      if (screen.day <= previousDay || screen.day > max)
        add(out, at(here, 'day'), 'out-of-range', { min: previousDay + 1, max });
      else previousDay = screen.day;
    }
    if (typeof screen.screen === 'string') {
      const first = screens.get(screen.screen);
      if (first === undefined) screens.set(screen.screen, here);
      else add(out, at(here, 'screen'), 'duplicate-id', { id: screen.screen, first });
    }
    if (!Array.isArray(screen.messages)) return;
    screen.messages.forEach((message: unknown, j) => {
      if (!isRecord(message)) return;
      const place = at(at(here, 'messages'), j);
      if (message.kind === 'plain') {
        if (message.text === undefined) add(out, at(place, 'text'), 'missing-text', {});
        if (message.ref !== undefined) add(out, at(place, 'ref'), 'not-for-kind', { kind: 'plain' });
      } else if (message.kind === 'warning' || message.kind === 'tricky') {
        const target: ReferenceTarget = message.kind === 'warning' ? 'warnings' : 'tricky';
        const known = message.kind === 'warning' ? warnings : tricky;
        if (message.ref === undefined) add(out, at(place, 'ref'), 'missing-text', {});
        else if (typeof message.ref === 'string') {
          if (message.kind === 'warning' && known.has(message.ref)) {
            const first = shownWarnings.get(message.ref);
            if (first !== undefined) add(out, at(place, 'ref'), 'duplicate-id', { id: message.ref, first });
            else shownWarnings.set(message.ref, at(place, 'ref'));
          }
          if (known.has(message.ref)) used.add(`${message.kind}:${message.ref}`);
          else add(out, at(place, 'ref'), 'unknown-reference', { to: target, id: message.ref });
        }
        /* The text comes from the warning or the tricky message it points at */
        if (message.text !== undefined) add(out, at(place, 'text'), 'not-for-kind', { kind: message.kind });
      }
    });
  });

  /* A scripted week that never shows a warning means the student can never stop it */
  if (scripted) {
    const unused = (list: unknown, kind: 'warning' | 'tricky', name: 'warnings' | 'tricky') => {
      if (!Array.isArray(list)) return;
      list.forEach((entry: unknown, i) => {
        if (isRecord(entry) && typeof entry.id === 'string' && !used.has(`${kind}:${entry.id}`))
          add(out, at(at(`s3.${name}`, i), 'id'), 'not-used', { id: entry.id });
      });
    };
    unused(s3.warnings, 'warning', 'warnings');
    unused(s3.tricky, 'tricky', 'tricky');
  }
}

/**
 * A pool the game plays must be playable at the basic level, which is the harder test: the game takes the first
 * `use` messages, and then the basic level leaves out the `hardOnly` ones (kingdom-pools.ts). What is left needs
 * enough of each kind, or the level has nothing to block or nothing to let in
 */
function checkPlayablePool(out: Out, messages: unknown, path: string): void {
  if (!Array.isArray(messages)) return;
  const easy = kingdomForLevel(recordsOf(kingdomWindow(messages)), false);
  const flags = easy.filter(({ flag }) => flag === true).length;
  const safe = easy.filter(({ flag }) => flag === false).length;
  if (flags < LIMITS_V5.redFlags)
    add(out, path, 'too-few-matching', { min: LIMITS_V5.redFlags, count: flags, what: 'redFlags' });
  if (safe < LIMITS_V5.safeMessages)
    add(out, path, 'too-few-matching', { min: LIMITS_V5.safeMessages, count: safe, what: 'safeMessages' });
}

function checkS2(out: Out, s2: JsonRecord, path = 's2'): void {
  const messages = at(path, 'messages');
  checkMessages(out, s2.messages, messages);
  checkPlayablePool(out, s2.messages, messages);
  /* Without a common pool, every world that plays one needs its own */
  if (s2.messages === undefined) {
    const own = new Set(
      recordsOf(s2.worlds).flatMap(({ world, messages: list }) =>
        typeof world === 'string' && Array.isArray(list) ? [world] : [],
      ),
    );
    if (!(['garden', 'city', 'night'] as const).every((world) => own.has(world)))
      add(out, messages, 'missing-list', {});
  }
  if (!Array.isArray(s2.worlds)) return;
  const seen = new Map<string, string>();
  s2.worlds.forEach((world: unknown, i) => {
    if (!isRecord(world)) return;
    const here = at(at(path, 'worlds'), i);
    checkMessages(out, world.messages, at(here, 'messages'));
    checkPlayablePool(out, world.messages, at(here, 'messages'));
    if (typeof world.world === 'string') {
      const first = seen.get(world.world);
      if (first === undefined) seen.set(world.world, here);
      else add(out, at(here, 'world'), 'duplicate-id', { id: world.world, first });
    }
  });
}

/* ===== The phone case ===== */

const FIELD_CHECKS: Record<FieldKind, Field> = {
  text: text(),
  id: identifier,
  picture: picture(),
  direction: oneOf(CALL_DIRECTIONS),
  hours: {
    missing: 'missing-list',
    check: (out, value, path) => {
      if (!Array.isArray(value)) {
        add(out, path, 'wrong-type', { expected: 'list' });
        return;
      }
      if (value.length !== HOURS_IN_DAY)
        add(out, path, 'wrong-count', { expected: HOURS_IN_DAY, count: value.length });
      value.forEach((minutes: unknown, i) => {
        const here = at(path, i);
        if (typeof minutes !== 'number' || !Number.isFinite(minutes))
          add(out, here, 'wrong-type', { expected: 'number' });
        else if (minutes < 0 || minutes > LIMITS_V5.minutesInHour)
          add(out, here, 'out-of-range', { min: 0, max: LIMITS_V5.minutesInHour });
      });
    },
  },
  clock: {
    missing: 'missing-text',
    check: (out, value, path) => {
      if (typeof value !== 'string') add(out, path, 'wrong-type', { expected: 'text' });
      else {
        const match = /^(\d{1,2}):(\d{2})$/.exec(value);
        if (!match || Number(match[1]) > 23 || Number(match[2]) > 59)
          add(out, path, 'bad-format', { expected: 'time' });
      }
    },
  },
  flag: bool,
  count: whole(0, LIMITS_V5.count),
  isoDate: {
    missing: 'missing-text',
    check: (out, value, path) => {
      if (typeof value !== 'string') add(out, path, 'wrong-type', { expected: 'text' });
      else {
        const parts = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
        const date = parts
          ? new Date(Date.UTC(Number(parts[1]), Number(parts[2]) - 1, Number(parts[3])))
          : null;
        /* A day that does not exist (2026-02-30) rolls over to another, so the date read back differs */
        if (date?.toISOString().slice(0, 10) !== value)
          add(out, path, 'bad-format', { expected: 'iso-date' });
      }
    },
  },
  day: {
    missing: 'missing-text',
    check: (out, value, path) => {
      if (typeof value !== 'string') add(out, path, 'wrong-type', { expected: 'text' });
      else {
        const match = /^(\d{1,2})\.(\d{1,2})$/.exec(value);
        if (
          !match ||
          Number(match[1]) < 1 ||
          Number(match[1]) > 31 ||
          Number(match[2]) < 1 ||
          Number(match[2]) > 12
        )
          add(out, path, 'bad-format', { expected: 'date' });
      }
    },
  },
};

const ALL_FIELDS: Readonly<Record<string, { kind: FieldKind }>> = { ...SHARED_FIELDS, ...OWN_FIELDS };
/** The kind of an item field by its name; undefined for a name the catalog does not have (`constructor` included) */
const kindOfField = (name: string): FieldKind | undefined =>
  Object.hasOwn(ALL_FIELDS, name) ? ALL_FIELDS[name]?.kind : undefined;

/** One item against the catalog: its app and type, then the fields its type has and no others */
function checkItem(out: Out, item: unknown, path: string): void {
  if (!isRecord(item)) {
    add(out, path, 'wrong-type', { expected: 'object' });
    return;
  }
  if (item.id === undefined) add(out, at(path, 'id'), 'missing-text', {});
  else identifier.check(out, item.id, at(path, 'id'));
  if (item.clue !== undefined) bool.check(out, item.clue, at(path, 'clue'));

  const { app, type } = item;
  if (app === undefined) add(out, at(path, 'app'), 'missing-value', {});
  else if (!isAppId(app)) add(out, at(path, 'app'), 'not-allowed', { allowed: [...APP_IDS] });
  if (type === undefined) add(out, at(path, 'type'), 'missing-value', {});
  else if (!isItemTypeId(type)) add(out, at(path, 'type'), 'not-allowed', { allowed: [...ITEM_TYPE_IDS] });

  if (isAppId(app) && isItemTypeId(type)) {
    const accepted: readonly ItemTypeId[] = APPS[app].types;
    if (!accepted.includes(type))
      add(out, at(path, 'type'), 'wrong-app-type', { app, type, allowed: [...accepted] });
  }

  const base = new Set(['id', 'app', 'type', 'clue']);
  if (!isItemTypeId(type)) {
    /* The type is not known, so what the fields should be is not known either */
    for (const name of Object.keys(item)) {
      if (base.has(name)) continue;
      if (!ITEM_FIELD_NAMES.includes(name)) {
        const suggestion = closestName(name, ITEM_FIELD_NAMES);
        add(out, at(path, name), 'unknown-field', suggestion ? { suggestion } : {});
      }
    }
    return;
  }

  /* What is ordinary life (a calendar event, a setting) is never collected */
  if (item.clue === true && !ITEM_TYPES[type].collectible)
    add(out, at(path, 'clue'), 'not-collectible', { type });

  const { required, optional } = fieldsOfType(type);
  const allowed = [...required, ...optional];
  for (const name of required) {
    if (item[name] === undefined) {
      const kind = kindOfField(name);
      add(out, at(path, name), kind ? FIELD_CHECKS[kind].missing : 'missing-value', {});
    }
  }
  for (const [name, value] of Object.entries(item)) {
    if (base.has(name)) continue;
    if (type === 'event' && DEPRECATED_PHONE_COLOR_FIELDS.event.has(name)) continue;
    const kind = kindOfField(name);
    if (!allowed.includes(name)) {
      if (kind) add(out, at(path, name), 'not-for-type', { type });
      else {
        const suggestion = closestName(name, allowed);
        add(out, at(path, name), 'unknown-field', suggestion ? { suggestion } : {});
      }
    } else if (kind && value !== undefined) FIELD_CHECKS[kind].check(out, value, at(path, name));
  }
  /* A post needs a text or a picture, and either one is enough, so neither is required above */
  if (type === 'post' && item.text === undefined && item.picture === undefined)
    add(out, at(path, 'text'), 'missing-text', {});
}

const thread = shape(
  {
    id: req(identifier),
    name: req(text()),
    kind: req(oneOf(THREAD_KINDS)),
    initial: opt(text(LIMITS_V5.initial)),
    picture: opt(picture()),
    status: opt(text()),
    unread: opt(FIELD_CHECKS.count),
    lastText: opt(text()),
    lastTime: opt(text()),
  },
  DEPRECATED_PHONE_COLOR_FIELDS.thread,
);

const notebook = shape({
  id: req(identifier),
  name: req(text()),
  preview: opt(text()),
});

/** The phone around the case: its clock, home screen, apps' names and badges. The apps' order and the dock are the game's own. Without it the phone shows the defaults */
const phone = shape({
  clock: opt(FIELD_CHECKS.clock),
  today: opt(FIELD_CHECKS.isoDate),
  home: opt(shape({ dateText: opt(text()), temperature: opt(text()), weather: opt(text()) })),
  apps: opt(
    list(
      shape({
        app: req(oneOf(APP_IDS)),
        name: opt(text(LIMITS_V5.appName)),
        badge: opt(FIELD_CHECKS.count),
      }).check,
      { max: APP_IDS.length },
    ),
  ),
  weekdays: opt(textList(7)),
  months: opt(textList(12)),
});

const connection = shape({
  id: req(identifier),
  a: req(identifier),
  b: req(identifier),
  answer: req(text()),
  wrong: req(
    list(
      (out, value, path) => {
        text().check(out, value, path);
      },
      { exact: CONNECTION_RULES.wrongExplanations },
    ),
  ),
  question: opt(text()),
});

const S1_SHAPE = shape({
  brief: req(
    shape({
      tag: opt(text()),
      title: req(text()),
      from: req(text()),
      text: req(text()),
      steps: opt(
        list(
          (out, value, path) => {
            text().check(out, value, path);
          },
          { min: 1, max: LIMITS_V5.max.steps },
        ),
      ),
    }),
  ),
  phone: opt(phone),
  threads: opt(list(thread.check, { max: LIMITS_V5.max.threads })),
  notebooks: opt(list(notebook.check, { max: LIMITS_V5.max.notebooks })),
  items: req({
    missing: 'missing-list',
    check: (out, items, path) => {
      if (!Array.isArray(items)) add(out, path, 'wrong-type', { expected: 'list' });
      else {
        if (items.length > LIMITS_V5.max.items)
          add(out, path, 'too-many', { max: LIMITS_V5.max.items, count: items.length });
        items.forEach((item: unknown, i) => {
          checkItem(out, item, at(path, i));
        });
      }
    },
  }),
  connections: req(list(connection.check)),
  lesson: req(text()),
  endTitle: opt(text()),
  /** What QueenB says when the student has collected one clue of a connection but not the other is `question`; these
      are for the other two cases: a clue whose pair is in another app, and two clues that do not go together */
  fallbackHints: opt(shape({ otherPair: req(text()), noPair: req(text()) })),
  ...queenb,
});

/** The ID of each entry, and an error for an ID already used. Returns where each ID is first */
function uniqueIds(out: Out, entries: unknown, path: string): Map<string, string> {
  const seen = new Map<string, string>();
  if (!Array.isArray(entries)) return seen;
  entries.forEach((entry: unknown, i) => {
    if (!isRecord(entry) || typeof entry.id !== 'string') return;
    const here = at(path, i);
    const first = seen.get(entry.id);
    if (first === undefined) seen.set(entry.id, here);
    else add(out, at(here, 'id'), 'duplicate-id', { id: entry.id, first });
  });
  return seen;
}

/** The references of the case, and what the student can reach */
function checkCase(out: Out, s1: JsonRecord): void {
  uniqueIds(out, s1.threads, 's1.threads');
  uniqueIds(out, s1.notebooks, 's1.notebooks');
  uniqueIds(out, s1.items, 's1.items');
  if (isRecord(s1.phone) && Array.isArray(s1.phone.apps)) {
    const shown = new Map<string, string>();
    s1.phone.apps.forEach((entry: unknown, i) => {
      if (!isRecord(entry) || typeof entry.app !== 'string') return;
      const here = at('s1.phone.apps', i);
      const first = shown.get(entry.app);
      if (first === undefined) shown.set(entry.app, here);
      else add(out, at(here, 'app'), 'duplicate-id', { id: entry.app, first });
    });
  }
  uniqueIds(out, s1.connections, 's1.connections');

  const threadKinds = new Map<string, unknown>();
  for (const { id, kind } of recordsOf(s1.threads)) if (typeof id === 'string') threadKinds.set(id, kind);
  const notebookIds = new Set(
    recordsOf(s1.notebooks).flatMap(({ id }) => (typeof id === 'string' ? [id] : [])),
  );
  const items = new Map<string, JsonRecord>();
  for (const item of recordsOf(s1.items))
    if (typeof item.id === 'string' && !items.has(item.id)) items.set(item.id, item);

  /* An item that points at a chat, a post or a photo: the thing must be in the case, or the student cannot reach it */
  const pointsAt = (
    item: JsonRecord,
    field: string,
    path: string,
    to: ReferenceTarget,
    types: readonly string[],
  ): void => {
    const id = item[field];
    if (typeof id !== 'string') return;
    const target = items.get(id);
    if (!target) add(out, at(path, field), 'unknown-reference', { to, id });
    else if (typeof target.type === 'string' && !types.includes(target.type))
      add(out, at(path, field), 'wrong-reference-type', { to, id, found: target.type });
  };
  (Array.isArray(s1.items) ? s1.items : []).forEach((item: unknown, i) => {
    if (!isRecord(item)) return;
    const path = at('s1.items', i);
    if (typeof item.threadId === 'string') {
      if (!threadKinds.has(item.threadId))
        add(out, at(path, 'threadId'), 'unknown-reference', { to: 'threads', id: item.threadId });
      /* In a private chat the other person is the chat; in a group the student cannot tell who wrote it */
      else if (
        item.type === 'message' &&
        item.mine !== true &&
        item.from === undefined &&
        threadKinds.get(item.threadId) === 'group'
      )
        add(out, at(path, 'from'), 'missing-text', {});
    }
    if (typeof item.notebookId === 'string' && !notebookIds.has(item.notebookId))
      add(out, at(path, 'notebookId'), 'unknown-reference', { to: 'notebooks', id: item.notebookId });
    pointsAt(item, 'postId', path, 'posts', ['post']);
    const source = typeof item.of === 'string' ? items.get(item.of) : undefined;
    if (source?.type !== 'profile' || !isPictureId(source.picture))
      pointsAt(item, 'of', path, 'photos', ['photo', 'screenshot']);
  });

  /* What the phone has one place for: a second one would never be shown, and a clue nobody can find is no clue */
  const firstOf = new Map<string, string>();
  (Array.isArray(s1.items) ? s1.items : []).forEach((item: unknown, i) => {
    if (!isRecord(item)) return;
    const path = at('s1.items', i);
    const kind: ProblemParamsV5['only-one']['what'] | undefined =
      item.app === 'instagram' && item.type === 'profile'
        ? 'instagram-profile'
        : item.type === 'usage'
          ? 'screen-time-report'
          : item.type === 'draft'
            ? 'draft-in-chat'
            : item.app === 'pixo' && item.type === 'profile' && item.mine === true
              ? 'own-pixo-profile'
              : undefined;
    if (kind === undefined) return;
    const key = kind === 'draft-in-chat' ? `${kind}:${String(item.threadId)}` : kind;
    const first = firstOf.get(key);
    if (first === undefined) firstOf.set(key, path);
    else add(out, path, 'only-one', { what: kind, first });
  });

  /* The connections */
  const pairs = new Map<string, string>();
  const connections: unknown[] = Array.isArray(s1.connections) ? s1.connections : [];
  /* A missing list, or one that is not a list, was reported by the shape check: no count is added to it */
  if (Array.isArray(s1.connections)) {
    const { min, max } = CONNECTION_RULES.connections;
    if (connections.length < min) add(out, 's1.connections', 'too-few', { min, count: connections.length });
    else if (connections.length > max)
      add(out, 's1.connections', 'too-many', { max, count: connections.length });
  }

  connections.forEach((entry: unknown, i) => {
    if (!isRecord(entry)) return;
    const here = at('s1.connections', i);
    for (const end of ['a', 'b'] as const) {
      const id = entry[end];
      if (typeof id !== 'string') continue;
      const target = items.get(id);
      if (!target) add(out, at(here, end), 'unknown-reference', { to: 'items', id });
      else if (target.clue !== true) add(out, at(here, end), 'not-a-clue', { id });
    }
    if (typeof entry.a === 'string' && entry.a === entry.b) add(out, at(here, 'b'), 'same-clue', {});
    else if (typeof entry.a === 'string' && typeof entry.b === 'string') {
      const key = [entry.a, entry.b].sort().join('\u0000');
      const first = pairs.get(key);
      if (first === undefined) pairs.set(key, here);
      else add(out, here, 'repeated-pair', { first });
    }
    /* The four explanations, as the student sees them: none may repeat another */
    const options: { path: string; value: string }[] = [];
    if (typeof entry.answer === 'string') options.push({ path: at(here, 'answer'), value: entry.answer });
    if (Array.isArray(entry.wrong))
      entry.wrong.forEach((value: unknown, j) => {
        if (typeof value === 'string') options.push({ path: at(at(here, 'wrong'), j), value });
      });
    options.forEach((option, j) => {
      const earlier = options.slice(0, j).find((other) => normal(other.value) === normal(option.value));
      if (earlier && /\S/.test(option.value))
        add(out, option.path, 'repeated-option', { with: earlier.path });
    });
  });
}

/* ===== The unit ===== */

const UNIT_SHAPE = shape({
  templateVersion: req({
    missing: 'missing-value',
    check: (out, value, path) => {
      if (value !== VERSION_V5) add(out, path, 'not-allowed', { allowed: [VERSION_V5] });
    },
  }),
  id: opt({
    ...identifier,
    check(out, value, path) {
      // Teacher copies receive a UUID from the repository, which may start with a digit.
      if (typeof value === 'string' && /^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i.test(value)) return;
      identifier.check(out, value, path);
    },
  }),
  n: opt(whole(0, Number.MAX_SAFE_INTEGER)),
  lang: req(text(LIMITS_V5.id)),
  demo: opt(bool),
  mine: opt({ missing: 'missing-value', check: () => undefined }),
  title: req(text()),
  summary: req(text()),
  skills: opt(
    list(
      (out, value, path) => {
        text(LIMITS_V5.skillLength).check(out, value, path);
      },
      { exact: LIMITS_V5.skills },
    ),
  ),
  s1: req(S1_SHAPE),
  s2: req(S2),
  s3: req(S3),
  s4: req(S4),
});

/**
 * What is missing or wrong in the unit, by the version 5 template. An empty list means it is valid and playable.
 * Never throws, whatever it is given.
 */
export function problemsV5(unit: unknown): ProblemV5[] {
  if (!isRecord(unit)) return [{ path: '', code: 'missing-unit', params: {} }];
  const out: Out = [];
  UNIT_SHAPE.check(out, unit, '');
  if (isRecord(unit.s1)) checkCase(out, unit.s1);
  if (isRecord(unit.s2)) checkS2(out, unit.s2);
  if (isRecord(unit.s3)) checkScript(out, unit.s3);
  return out;
}

/**
 * What is wrong in the Bee Kingdom of a unit alone (stage 2), with the paths the unit would give it (`s2.messages.3.sign`).
 * For stage 2 sent beside the unit, and for the editor of one stage. Never throws
 */
export function problemsOfBeeKingdom(beeKingdom: unknown): ProblemV5[] {
  if (!isRecord(beeKingdom)) return [{ path: 's2', code: 'missing-part', params: {} }];
  const out: Out = [];
  S2.check(out, beeKingdom, 's2');
  checkS2(out, beeKingdom);
  return out;
}

/**
 * What is wrong in the Swarm of a unit alone (stage 4), with the paths the unit would give them (`s4.helpful.2.text`).
 * Never throws. A stage with too few actions is refused here: the game never fills it up with others
 */
export function problemsOfSwarm(swarm: unknown): ProblemV5[] {
  if (!isRecord(swarm)) return [{ path: 's4', code: 'missing-part', params: {} }];
  const out: Out = [];
  S4.check(out, swarm, 's4');
  return out;
}

export function problemsOfTimeMachine(timeMachine: unknown): ProblemV5[] {
  if (!isRecord(timeMachine)) return [{ path: 's3', code: 'missing-part', params: {} }];
  const out: Out = [];
  S3.check(out, timeMachine, 's3');
  checkScript(out, timeMachine);
  return out;
}

/**
 * What is wrong in a phone case alone (stage 1), with the paths the unit would give them (`s1.items.3.app`). For
 * converting one stage at a time, and for the editor of one stage. Never throws
 */
export function problemsOfPhoneCase(phoneCase: unknown): ProblemV5[] {
  if (!isRecord(phoneCase)) return [{ path: 's1', code: 'missing-part', params: {} }];
  const out: Out = [];
  S1_SHAPE.check(out, phoneCase, 's1');
  checkCase(out, phoneCase);
  return out;
}

export type ParseResultV5 = { ok: true; unit: UnitV5 } | { ok: false; problems: ProblemV5[] };

/** Reads a version 5 unit from outside the code: either the unit, typed, or what is wrong with it. Never throws */
export function parseUnitV5(value: unknown): ParseResultV5 {
  const found = problemsV5(value);
  /* No problems, so the unit has the shape UnitV5 describes */
  return found.length ? { ok: false, problems: found } : { ok: true, unit: value as UnitV5 };
}

/**
 * Things a case can do better though it plays as it is: the apps that hold clues (3–4 is recommended), a clue
 * that no connection uses, and a wrong explanation much longer or shorter than the right one. For a valid unit
 */
export function adviceV5(unit: UnitV5): AdviceV5[] {
  return adviceOfPhoneCase(unit.s1);
}

/** The same advice for a phone case alone: a clue no connection uses is a distractor, which a case may want */
export function adviceOfPhoneCase(phoneCase: PhoneCase): AdviceV5[] {
  const advice: AdviceV5[] = [];
  const { items, connections } = phoneCase;
  const clues = items.filter((item) => item.clue === true);
  const apps = [...new Set(clues.map((item) => item.app))];
  const { min, max } = CONNECTION_RULES.appsWithClues;
  if (apps.length < min || apps.length > max)
    advice.push({
      path: 's1.items',
      code: 'apps-with-clues',
      params: { min, max, count: apps.length, apps },
    });

  const used = new Set(connections.flatMap(({ a, b }) => [a, b]));
  items.forEach((item, i) => {
    if (item.clue === true && !used.has(item.id))
      advice.push({ path: at('s1.items', i), code: 'unused-clue', params: { id: item.id } });
  });

  connections.forEach((entry, i) => {
    const right = lengthOf(entry.answer);
    entry.wrong.forEach((wrong, j) => {
      const length = lengthOf(wrong);
      if (length > right * 2 || length * 2 < right)
        advice.push({
          path: at(at(at('s1.connections', i), 'wrong'), j),
          code: 'option-length',
          params: { length, answerLength: right },
        });
    });
  });
  return advice;
}

/**
 * What in `translation` does not keep the original's shape: the same IDs, apps, types, references, numbers, flags
 * and lists, with only the texts changed. Check each unit with problemsV5 as well: this compares the two
 * and does not say whether either is valid. An empty list = a faithful translation
 */
export function translationProblemsV5(original: unknown, translation: unknown): TranslationProblem[] {
  return translationProblems(original, translation, FIXED_STRINGS_V5);
}
