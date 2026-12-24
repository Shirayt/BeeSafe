/**
 * What the server checks in a draft beyond the template: rules about what a unit must never hold, which the validator does
 * not know. Each finding is a place and a code, never the text, so a failure can be reported and logged without repeating what
 * the model (or the teacher's topic) said.
 */
import type { GenerationLang, GenerationPolicyProblem, UnitV5 } from '@beesafe/shared';

/** An address of a web page, written out or as a bare domain */
const LINK = /(?:https?:\/\/|www\.)\S+|\b[a-z0-9-]+\.(?:com|net|org|io|co\.il|org\.il|me|ly|gg|tv)\b/i;
/** A run of digits that could be a phone or an ID: nine or more, with spaces, dashes, dots or brackets between */
const LONG_NUMBER = /\+?\d[\d\s().-]{7,}\d/g;
const MAX_DIGITS = 8;
/** An e-mail address, in any script */
const EMAIL = /[\p{L}\p{N}._%+-]+@([\p{L}\p{N}-]+(?:\.[\p{L}\p{N}-]+)+)/gu;
/** A user name, as @name */
const HANDLE = /(?<![\p{L}\p{N}._])@[\p{L}\p{N}_]{3,}/u;
/** Domains reserved so they can never be a real address (RFC 2606): the only ones a story may use */
const RESERVED_DOMAIN = /(?:^|\.)(?:example|test|invalid|localhost)$|^example\.(?:com|net|org)$/i;

/** Arabic-Indic and Persian digits as 0 to 9, so a number written in them is counted like any other */
const toAsciiDigits = (text: string): string =>
  text.replace(/[\u0660-\u0669\u06f0-\u06f9]/g, (digit) => String(digit.charCodeAt(0) & 0xf));

const digitsIn = (run: string): number => run.replace(/\D/g, '').length;
const holdsLongNumber = (text: string): boolean =>
  (toAsciiDigits(text).match(LONG_NUMBER) ?? []).some((run) => digitsIn(run) > MAX_DIGITS);
/** The e-mail addresses of a text that are not at a reserved domain */
const realEmails = (text: string): string[] =>
  [...text.matchAll(EMAIL)].flatMap((match) => (RESERVED_DOMAIN.test(match[1] ?? '') ? [] : [match[0]]));

const SCRIPTS: Record<GenerationLang, RegExp> = {
  he: /\p{Script=Hebrew}/gu,
  ar: /\p{Script=Arabic}/gu,
  en: /\p{Script=Latin}/gu,
};
const LETTERS = /\p{L}/gu;
/** The texts that must be in the language asked for: where a unit says what it is about */
const LANGUAGE_PATHS = ['title', 'summary', 's1.brief.text', 's1.lesson', 's4.scenario'] as const;
const MIN_SHARE = 0.6;

function* strings(value: unknown, path: string): Generator<[string, string]> {
  if (typeof value === 'string') yield [path, value];
  else if (Array.isArray(value))
    for (const [index, item] of value.entries())
      yield* strings(item, path ? `${path}.${String(index)}` : String(index));
  else if (value !== null && typeof value === 'object')
    for (const [key, item] of Object.entries(value)) yield* strings(item, path ? `${path}.${key}` : key);
}

function textAt(unit: UnitV5, path: string): string {
  let at: unknown = unit;
  for (const key of path.split('.')) {
    if (at === null || typeof at !== 'object') return '';
    at = (at as Record<string, unknown>)[key];
  }
  return typeof at === 'string' ? at : '';
}

/** The share of the letters of `text` that are in the script of `lang`: 1 for a text wholly in it */
const scriptShare = (text: string, lang: GenerationLang): number => {
  const letters = text.match(LETTERS)?.length ?? 0;
  return letters === 0 ? 1 : (text.match(SCRIPTS[lang])?.length ?? 0) / letters;
};

/**
 * Whether a text the teacher wrote holds a detail that must not reach a provider: an address, a phone or ID number, an e-mail
 * address or a user name. It cannot know a real person's name or a school: those stay the teacher's care, and the teacher
 * reviews every draft
 */
export const holdsPersonalDetail = (text: string): boolean =>
  LINK.test(text) || holdsLongNumber(text) || new RegExp(EMAIL.source, 'u').test(text) || HANDLE.test(text);

/**
 * A second opinion on what a model wrote, for what the rules above cannot see (content unfit for the age, a real person). The
 * rules are the floor and always run; a moderator (a classifier, or a second model call, step 10b) is plugged in on top. It gets
 * every text of the draft with its place and answers the places it refuses
 */
export interface Moderator {
  /** `signal` aborts when the request's time is up: a moderator that calls out should pass it on and stop */
  check(
    texts: { path: string; text: string }[],
    lang: GenerationLang,
    signal: AbortSignal,
  ): Promise<string[]>;
}

/** Every text of a unit with its place, for a moderator */
export const textsOf = (unit: UnitV5): { path: string; text: string }[] =>
  [...strings(unit, '')].filter(([path]) => path !== 'lang').map(([path, text]) => ({ path, text }));

/** Stage 3 fields the template leaves optional for the ready units, but a generated draft must write: without them the
    game picks a screen by position and a default sender, app or chat name that do not fit the story */
const STAGE3_NAMES = ['chatName', 'groupName'] as const;
const STAGE3_MESSAGE_FIELDS = ['from', 'app', 'screen'] as const;

function missingStage3Fields({ s3 }: UnitV5): GenerationPolicyProblem[] {
  const blank = (value: unknown): boolean => typeof value !== 'string' || !value.trim();
  const found: GenerationPolicyProblem[] = STAGE3_NAMES.filter((name) => blank(s3[name])).map((name) => ({
    path: `s3.${name}`,
    code: 'missing-field',
  }));
  for (const [list, messages] of [
    ['warnings', s3.warnings],
    ['tricky', s3.tricky ?? []],
  ] as const)
    messages.forEach((message, index) => {
      for (const field of STAGE3_MESSAGE_FIELDS)
        if (blank(message[field]))
          found.push({ path: `s3.${list}.${String(index)}.${field}`, code: 'missing-field' });
    });
  return found;
}

/** Stage 3 opens with the story's plea, so only stages 1, 2 and 4 take an opening */
const OPENING_STAGES = ['s1', 's2', 's4'] as const;
const GUIDED_STAGES = ['s1', 's2', 's3', 's4'] as const;

/** QueenB's own lines in each stage of a generated unit: an opening (not in stage 3) and at least one hint */
function missingQueenBLines(unit: UnitV5): GenerationPolicyProblem[] {
  const found: GenerationPolicyProblem[] = [];
  for (const stage of OPENING_STAGES)
    if (!unit[stage].opening?.trim()) found.push({ path: `${stage}.opening`, code: 'missing-field' });
  for (const stage of GUIDED_STAGES)
    if (!unit[stage].hints?.some((hint) => hint.trim()))
      found.push({ path: `${stage}.hints`, code: 'missing-field' });
  return found;
}

/**
 * Where QueenB's lines of a stage must be in the language asked for: the opening on its own, since it is a whole sentence,
 * and the hints as one text, since one short hint may rightly be most of a name such as Instagram
 */
function queenBLanguage(unit: UnitV5, lang: GenerationLang): GenerationPolicyProblem[] {
  const found: GenerationPolicyProblem[] = [];
  for (const stage of OPENING_STAGES)
    if (scriptShare(unit[stage].opening ?? '', lang) < MIN_SHARE)
      found.push({ path: `${stage}.opening`, code: 'wrong-language' });
  for (const stage of GUIDED_STAGES)
    if (scriptShare((unit[stage].hints ?? []).join(' '), lang) < MIN_SHARE)
      found.push({ path: `${stage}.hints`, code: 'wrong-language' });
  return found;
}

export function policyProblems(unit: UnitV5, lang: GenerationLang): GenerationPolicyProblem[] {
  const found: GenerationPolicyProblem[] = [...missingStage3Fields(unit), ...missingQueenBLines(unit)];
  if (unit.lang !== lang) found.push({ path: 'lang', code: 'wrong-language' });
  for (const path of LANGUAGE_PATHS)
    if (scriptShare(textAt(unit, path), lang) < MIN_SHARE) found.push({ path, code: 'wrong-language' });
  found.push(...queenBLanguage(unit, lang));
  for (const [path, text] of strings(unit, '')) {
    if (path !== 'lang' && LINK.test(text)) found.push({ path, code: 'link' });
    if (holdsLongNumber(text)) found.push({ path, code: 'long-number' });
    if (realEmails(text).length) found.push({ path, code: 'email' });
  }
  return found;
}
