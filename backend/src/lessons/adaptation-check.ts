/**
 * Whether the model's answer may replace the text of the lesson. The rules compare each new text with its source, so a
 * changed answer, a lost line or an added phone number never reaches a class. A pure function.
 */
import { asciiDigits, type LessonSection } from '@beesafe/shared';
import { z } from 'zod';
import { ADAPTATION_LIMITS, type AdaptationLimits } from './adaptation-config.ts';
import type { LessonLang } from './base-lesson.ts';

export type AdaptationRule =
  | 'shape'
  | 'missing'
  | 'repeated'
  | 'unknown'
  | 'blank'
  | 'length'
  | 'link'
  | 'email'
  | 'digits'
  | 'numbered-lines'
  | 'answers'
  | 'script';

export interface AdaptationProblem {
  /** `null` when the problem is of the whole answer */
  sectionId: string | null;
  rule: AdaptationRule;
  /** What to fix, for the model */
  message: string;
}

export type AdaptationCheck =
  | { texts: ReadonlyMap<string, string>; problems?: undefined }
  | { problems: AdaptationProblem[]; texts?: undefined };

type SourceSection = Pick<LessonSection, 'id' | 'text'>;
type Ratios = Pick<
  AdaptationLimits,
  'minLengthRatio' | 'maxLengthRatio' | 'maxLengthRatioWithRequest' | 'minScriptRatio'
>;

export interface AdaptationCheckOptions {
  /** The teacher asked for a change: a text may then be longer, and lines that state no answer may be arranged anew */
  hasRequest: boolean;
  ratios?: Ratios;
}

const answerSchema = z.strictObject({
  sections: z.array(z.strictObject({ id: z.string(), text: z.string() })),
});

const LINK = /(?:https?:\/\/|www\.)\S+|\b[a-z0-9-]+\.(?:com|net|org|io|co|il|me|ly|gg|tv|info|app)\b/giu;
const EMAIL = /[\p{L}\p{N}._%+-]+@[\p{L}\p{N}-]+(?:\.[\p{L}\p{N}-]+)+/gu;
const DIGITS = /\d{3,}/g;
const ANSWER = /תשובה: ([^.\n]+)\./g;
const LETTER = /\p{L}/gu;
const SCRIPTS: Record<LessonLang, RegExp> = {
  he: /\p{Script=Hebrew}/gu,
  ar: /\p{Script=Arabic}/gu,
};

const matches = (text: string, pattern: RegExp): string[] => text.match(pattern) ?? [];

/** Whether `text` holds something of `pattern` that its source does not */
function adds(source: string, text: string, pattern: RegExp): boolean {
  const known = new Set(matches(source, pattern));
  return matches(text, pattern).some((found) => !known.has(found));
}

const lineNumbers = (text: string): string[] =>
  text.split('\n').flatMap((line) => /^\d+\./.exec(line)?.[0] ?? []);

const answersOf = (text: string): string[] => [...text.matchAll(ANSWER)].map((match) => match[1] ?? '');

const isSame = (a: readonly string[], b: readonly string[]): boolean =>
  a.length === b.length && a.every((value, i) => value === b[i]);

/** Digits with only spaces, hyphens, dots, parentheses or + between them, as a phone number is written */
const SEPARATED_DIGITS = /\d(?:[\s\p{Pd}.()+]*\d)*/gu;

/** A number that could name a person: 5 digits in a row, or 7 with separators between them */
function holdsLongNumber(text: string): boolean {
  const digits = asciiDigits(text);
  return (
    /\d{5,}/.test(digits) ||
    matches(digits, SEPARATED_DIGITS).some((run) => run.replace(/\D/g, '').length >= 7)
  );
}

/** Whether a teacher's request holds what must not be sent: an email, a link, or a number that could name a person */
export const holdsForbiddenDetail = (request: string): boolean =>
  matches(request, LINK).length > 0 || matches(request, EMAIL).length > 0 || holdsLongNumber(request);

function scriptRatio(text: string, lang: LessonLang): number {
  const letters = matches(text, LETTER).length;
  return letters === 0 ? 0 : matches(text, SCRIPTS[lang]).length / letters;
}

function textProblems(
  source: string,
  text: string,
  lang: LessonLang,
  { hasRequest, ratios = ADAPTATION_LIMITS }: AdaptationCheckOptions,
): [AdaptationRule, string][] {
  if (text.trim() === '') return [['blank', 'the text is blank']];
  const problems: [AdaptationRule, string][] = [];
  const ratio = text.trim().length / source.trim().length;
  const maxRatio = hasRequest ? ratios.maxLengthRatioWithRequest : ratios.maxLengthRatio;
  const answers = answersOf(source);
  if (ratio < ratios.minLengthRatio) problems.push(['length', 'the text is too short for its source']);
  if (ratio > maxRatio) problems.push(['length', 'the text is too long for its source']);
  if (adds(source, text, LINK)) problems.push(['link', 'the text adds a link']);
  if (adds(source, text, EMAIL)) problems.push(['email', 'the text adds an email address']);
  /* A number in Arabic digits counts like any other */
  if (adds(asciiDigits(source), asciiDigits(text), DIGITS))
    problems.push(['digits', 'the text adds a number that is not in the source']);
  const keepsLines = !hasRequest || answers.length > 0;
  if (keepsLines && !isSame(lineNumbers(source), lineNumbers(text)))
    problems.push(['numbered-lines', 'the numbered lines are not the same as in the source']);
  if (!isSame(answers, answersOf(text)))
    problems.push(['answers', 'the answer words are not exactly the same as in the source']);
  if (scriptRatio(text, lang) < ratios.minScriptRatio)
    problems.push(['script', 'the text is not in the given language']);
  return problems;
}

/** The new text of each section of `sourceSections`, or everything that is wrong with the answer */
export function checkAdaptation(
  sourceSections: readonly SourceSection[],
  parsed: unknown,
  lang: LessonLang,
  options: AdaptationCheckOptions,
): AdaptationCheck {
  const answer = answerSchema.safeParse(parsed);
  if (!answer.success)
    return {
      problems: [
        {
          sectionId: null,
          rule: 'shape',
          message: 'the answer must be {"sections":[{"id":"...","text":"..."}]}, with no other keys',
        },
      ],
    };

  const { sections } = answer.data;
  const sourceIds = new Set(sourceSections.map(({ id }) => id));
  const problems: AdaptationProblem[] = [...new Set(sections.map(({ id }) => id))]
    .filter((id) => !sourceIds.has(id))
    .map((id) => ({ sectionId: id, rule: 'unknown', message: 'there is no section with this id' }));
  const texts = new Map<string, string>();
  for (const { id, text: source } of sourceSections) {
    const [found, ...others] = sections.filter((section) => section.id === id);
    if (!found) {
      problems.push({ sectionId: id, rule: 'missing', message: 'the section is missing' });
      continue;
    }
    if (others.length > 0)
      problems.push({ sectionId: id, rule: 'repeated', message: 'the section is there more than once' });
    for (const [rule, message] of textProblems(source, found.text, lang, options))
      problems.push({ sectionId: id, rule, message });
    texts.set(id, found.text);
  }
  return problems.length > 0 ? { problems } : { texts };
}
