/**
 * Localized authoring examples used to check the unit contract. Hebrew and Arabic come from the ready-made content;
 * the English translation is kept in examples/. These documents stay outside the generation prompt.
 */
import { readFileSync } from 'node:fs';
import {
  GENERATION_LANGS,
  parseUnitV5,
  translationProblemsV5,
  type GenerationLang,
  type UnitV5,
} from '@beesafe/shared';

export const EXAMPLE_UNIT_ID = 'stranger';

/** Translations of the example for languages the ready-made content does not have */
export const EXAMPLE_FILES: Partial<Record<GenerationLang, URL>> = {
  en: new URL('./examples/stranger.en.json', import.meta.url),
};

/** The example file of `lang` as a unit, or why it cannot be used. Never throws: a missing or broken file is a problem */
export function readExampleFile(
  lang: GenerationLang,
  original: UnitV5 | undefined,
  file: URL | undefined = EXAMPLE_FILES[lang],
): { unit: UnitV5 } | { problem: string } {
  if (!file) return { problem: 'no file' };
  let raw: unknown;
  try {
    raw = JSON.parse(readFileSync(file, 'utf8'));
  } catch (error) {
    return { problem: error instanceof SyntaxError ? 'not valid JSON' : 'unreadable' };
  }
  const parsed = parseUnitV5(raw);
  if (!parsed.ok) return { problem: `not a valid unit (${parsed.problems[0]?.path ?? ''})` };
  if (!original) return { problem: 'no original to compare with' };
  const changed = translationProblemsV5(original, raw);
  if (changed.length) return { problem: `not a faithful translation (${changed[0]?.path ?? ''})` };
  return { unit: parsed.unit };
}

/** The example of every generation language, from the ready-made units (originals and translations) and the files here */
export function exampleUnits(
  ready: readonly UnitV5[],
  warn: (message: string) => void = () => undefined,
  files: Partial<Record<GenerationLang, URL>> = EXAMPLE_FILES,
): Record<GenerationLang, UnitV5 | undefined> {
  const inContent = (lang: GenerationLang) =>
    ready.find((unit) => unit.id === EXAMPLE_UNIT_ID && unit.lang === lang);
  const original = ready.find((unit) => unit.id === EXAMPLE_UNIT_ID && unit.lang === 'he');
  const out = {} as Record<GenerationLang, UnitV5 | undefined>;
  for (const lang of GENERATION_LANGS) {
    out[lang] = inContent(lang);
    if (out[lang] || !files[lang]) continue;
    const read = readExampleFile(lang, original, files[lang]);
    if ('unit' in read) out[lang] = read.unit;
    else warn(`The ${lang} authoring example was skipped: ${read.problem}`);
  }
  return out;
}
