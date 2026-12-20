/**
 * What the server checks in a draft beyond the template: rules about what a unit must never hold, which the validator does
 * not know. Each finding is a place and a code, never the text, so a failure can be reported and logged without repeating what
 * the model (or the teacher's topic) said.
 */
import type { GenerationLang, GenerationPolicyProblem, UnitV5 } from '@beesafe/shared';

/** An address of a web page, written out or as a bare domain */
const LINK = /(?:https?:\/\/|www\.)\S+|\b[a-z0-9-]+\.(?:com|net|org|io|co\.il|org\.il)\b/i;
/** A run of digits that could be a phone or an ID: nine or more, with spaces or dashes allowed between */
const LONG_NUMBER = /\d[\d\s-]{7,}\d/g;
const MAX_DIGITS = 8;

const SCRIPTS: Record<GenerationLang, RegExp> = { he: /\p{Script=Hebrew}/gu, ar: /\p{Script=Arabic}/gu };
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

/** Whether a text the teacher wrote holds an address or a long number: it would reach the provider, and comes back in the story */
export const holdsPersonalDetail = (text: string): boolean =>
  LINK.test(text) ||
  (text.match(LONG_NUMBER) ?? []).some((run) => run.replace(/\D/g, '').length > MAX_DIGITS);

export function policyProblems(unit: UnitV5, lang: GenerationLang): GenerationPolicyProblem[] {
  const found: GenerationPolicyProblem[] = [];
  if (unit.lang !== lang) found.push({ path: 'lang', code: 'wrong-language' });
  for (const path of LANGUAGE_PATHS)
    if (scriptShare(textAt(unit, path), lang) < MIN_SHARE) found.push({ path, code: 'wrong-language' });
  for (const [path, text] of strings(unit, '')) {
    if (path !== 'lang' && LINK.test(text)) found.push({ path, code: 'link' });
    if ((text.match(LONG_NUMBER) ?? []).some((run) => run.replace(/\D/g, '').length > MAX_DIGITS))
      found.push({ path, code: 'long-number' });
  }
  return found;
}
