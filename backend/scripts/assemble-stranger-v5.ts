/**
 * Step 9a of docs/phone-catalog.md: Noa's unit ("stranger") as one whole version 5 document per language.
 *
 * Today her metadata (and a copy of her stage 4) is in `units.json` as a short version 4 unit marked `rich`, and her four
 * stages are in four files beside it: `phone-cases/`, `bee-kingdoms/`, `time-machines/` and `swarms/`. This puts them in
 * one `v5-units/stranger.json` in the same shape as `bully`, `share` and `feed`. Nothing is rewritten: each stage is
 * copied exactly as its file has it, so its IDs, pictures, scripted conversations, QueenB lines and texts are unchanged.
 *
 * The side files stay where they are until the cutover (they are what production reads now).
 *
 *   node backend/scripts/assemble-stranger-v5.ts
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { format, resolveConfig } from 'prettier';
import type { BeeKingdom, PhoneCase, Swarm, TimeMachine, UnitV5 } from '@beesafe/shared';

const CONTENT = new URL('../legacy/data/', import.meta.url);

export const STRANGER_ID = 'stranger';
export const LANGUAGES = ['he', 'ar'] as const;
export type Language = (typeof LANGUAGES)[number];

/** Where the whole document is written, relative to the content folder */
export const strangerV5Path = (lang: Language): string => `${lang}/v5-units/${STRANGER_ID}.json`;

const readJson = (path: string): unknown => JSON.parse(readFileSync(new URL(path, CONTENT), 'utf8'));

/** The version 4 record of the unit, as `units.json` has it: metadata, and `s4` repeated beside the Swarm */
interface ShortUnit {
  id: string;
  n: number;
  lang: string;
  rich?: boolean;
  demo?: boolean;
  title: string;
  summary: string;
  skills?: string[];
  s4?: unknown;
}

/** The pieces a language's document is made of */
export function strangerParts(lang: Language): {
  short: ShortUnit;
  s1: PhoneCase;
  s2: BeeKingdom;
  s3: TimeMachine;
  s4: Swarm;
} {
  const short = (readJson(`${lang}/units.json`) as ShortUnit[]).find(({ id }) => id === STRANGER_ID);
  if (!short) throw new Error(`${lang}/units.json has no unit "${STRANGER_ID}"`);
  return {
    short,
    s1: readJson(`${lang}/phone-cases/${STRANGER_ID}.json`) as PhoneCase,
    s2: readJson(`${lang}/bee-kingdoms/${STRANGER_ID}.json`) as BeeKingdom,
    s3: readJson(`${lang}/time-machines/${STRANGER_ID}.json`) as TimeMachine,
    s4: readJson(`${lang}/swarms/${STRANGER_ID}.json`) as Swarm,
  };
}

/**
 * The whole version 5 unit. The keys come in the order the three other units have them. `rich` is dropped (version 5 has
 * no such field), `demo` is kept only where the version 4 record has it
 */
export function assembleStranger(lang: Language): UnitV5 {
  const { short, s1, s2, s3, s4 } = strangerParts(lang);
  return {
    templateVersion: 5,
    id: short.id,
    lang: short.lang,
    n: short.n,
    ...(short.demo !== undefined && { demo: short.demo }),
    title: short.title,
    summary: short.summary,
    ...(short.skills && { skills: short.skills }),
    s1,
    s2,
    s3,
    s4,
  };
}

/** The text a file holds: JSON, two spaces, a final newline */
export const fileText = (value: unknown): string => `${JSON.stringify(value, null, 2)}\n`;

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  for (const lang of LANGUAGES) {
    const target = new URL(strangerV5Path(lang), new URL('../content/', import.meta.url));
    const config = (await resolveConfig(fileURLToPath(target))) ?? {};
    writeFileSync(target, await format(fileText(assembleStranger(lang)), { ...config, parser: 'json' }));
    console.log(`Wrote ${strangerV5Path(lang)}`);
  }
}
